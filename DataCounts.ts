import { readFileSync } from "fs"
import { globSync } from "glob"
import { RegexReplaceCommand } from "ssg-api"

/**
 * How many organizations and people have a page of their own, from the JSON files that describe them.
 *
 * Not every directory under org/ is an organization: what it is about (a product, a project, a place, an article, a mere
 * list of pages…) is stated by the "type" of its index.json.
 */
export class DataCounts {

  constructor(readonly organizations: number, readonly people: number) {
  }

  /**
   * @param cwd The root directory of the site's sources.
   */
  static read(cwd = "."): DataCounts {
    const organizations = globSync("org/**/index.json", {cwd, absolute: true})
      .filter(file => JSON.parse(readFileSync(file, "utf-8")).type === "org")
    // Not the people.json of cases, which are elsewhere.
    const people = globSync("people/?/*/people.json", {cwd})
    return new DataCounts(organizations.length, people.length)
  }
}

/**
 * Replaces ${organizationsCount} and ${peopleCount}.
 */
export class DataCountsReplaceCommand extends RegexReplaceCommand {

  constructor(protected counts: DataCounts) {
    super(/\$\{(organizationsCount|peopleCount)}/g)
  }

  protected async createReplacer() {
    return {
      replace: (_match: string, name: string): string =>
        String(name === "peopleCount" ? this.counts.people : this.counts.organizations)
    }
  }
}
