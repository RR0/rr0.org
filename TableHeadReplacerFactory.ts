import { HtmlRR0Context } from "@rr0/cms"
import { DomReplacer, ReplacerFactory } from "ssg-api"

/**
 * Puts the header rows of a table in a <thead> if its author did not, so that they stay visible while scrolling
 * (see table.css).
 */
export class TableHeadReplacerFactory implements ReplacerFactory<DomReplacer> {
  /**
   * @param row A table row.
   * @return If the row contains header cells only, possibly after empty cells in the corner of the table.
   */
  protected static isHeader(row: HTMLTableRowElement): boolean {
    const cells = Array.from(row.cells)
    const start = cells.findIndex(cell => cell.tagName === "TH")
    const headers = cells.slice(start)
    return start >= 0 && headers.every(cell => cell.tagName === "TH")
      // A single header after an empty cell is more likely to be the header of a row.
      && (start === 0 || headers.length > 1 && cells.slice(0, start).every(TableHeadReplacerFactory.isEmpty))
  }

  protected static isEmpty(cell: HTMLTableCellElement): boolean {
    return cell.childElementCount === 0 && cell.textContent.trim() === ""
  }

  /**
   * @param table
   * @return The rows at the top of the table that are its header, if they can be separated from its data.
   */
  protected static headerRows(table: HTMLTableElement): HTMLTableRowElement[] {
    const rows = Array.from(table.tBodies[0]?.rows ?? [])
    const count = rows.findIndex(row => !TableHeadReplacerFactory.isHeader(row))
    if (count <= 0) { // No header, or nothing but headers
      return []
    }
    const headers = rows.slice(0, count)
    // A cell cannot span over both a header and a body: 0 means "until the end of the body".
    const overflows = headers.some((row, i) =>
      Array.from(row.cells).some(cell => cell.rowSpan === 0 || i + cell.rowSpan > count))
    return overflows ? [] : headers
  }

  async create(context: HtmlRR0Context): Promise<DomReplacer> {
    // Web pages archived as they were don't use the site's styles, and must not change.
    const styled = context.file.document.querySelector('link[rel="stylesheet"][href$="/rr0.css"]') !== null
    return {
      replace: async (table: HTMLTableElement): Promise<HTMLElement> => {
        if (styled && !table.tHead) {
          const headers = TableHeadReplacerFactory.headerRows(table)
          if (headers.length > 0) {
            table.createTHead().append(...headers)
          }
        }
        return table
      }
    }
  }
}
