import { globSync } from "glob"
import { RegexReplaceCommand } from "ssg-api"

/**
 * What time/ holds: the pages of the chronology itself (a millennium, century, year, month or day), and the
 * documents (articles, books, reports, interviews…) filed under the date they were published.
 */
export class ChronologyCounts {
  /**
   * The directory of a date: "time/1/9/5/4/10", but also "time/-0/5" (a century BC) or "time/-10000".
   */
  protected static readonly DATE_DIR = /^time\/(-\d{5}|-?\d(\/\d){0,3}(\/\d\d?){0,2})(?=\/)/

  readonly pages: number

  readonly documents: number

  /**
   * @param files The HTML files under time/.
   */
  constructor(files: string[]) {
    const pages = new Set<string>()
    const documents = new Set<string>()
    for (const file of files) {
      const dateDir = ChronologyCounts.DATE_DIR.exec(file)?.[0]
      if (!dateDir) {
        continue  // Pages about time itself (calendars, waves…)
      }
      const [name, ...inside] = file.substring(dateDir.length + 1).split("/")
      if (inside.length > 0) {
        documents.add(`${dateDir}/${name}`)  // Whatever its number of chapters and translations
      } else if (name === "index.html") {
        pages.add(file)
      } else if (!name.startsWith("index")) {
        documents.add(`${dateDir}/${name.replace(/(_fr)?\.html$/, "")}`)
      }
    }
    this.pages = pages.size
    this.documents = documents.size
  }

  static read(): ChronologyCounts {
    // "…_files" are the resources of web pages saved as they were.
    return new ChronologyCounts(globSync("time/**/*.html", {ignore: "**/*_{files,fichiers}/**", posix: true}))
  }
}

/**
 * Replaces ${chronologyPagesCount} and ${documentsCount}.
 */
export class ChronologyCountsReplaceCommand extends RegexReplaceCommand {

  constructor(protected counts: ChronologyCounts) {
    super(/\$\{(chronologyPagesCount|documentsCount)}/g)
  }

  protected async createReplacer() {
    return {
      replace: (_match: string, name: string): string =>
        String(name === "documentsCount" ? this.counts.documents : this.counts.pages)
    }
  }
}
