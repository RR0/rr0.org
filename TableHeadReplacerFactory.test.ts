import { describe, expect, test } from "vitest"
import { DomReplaceCommand } from "ssg-api"
import { TableHeadReplacerFactory } from "./TableHeadReplacerFactory"
import { rr0TestUtil } from "./test/RR0TestUtil"

describe("TableHeadReplacerFactory", () => {
  const styles = '<link rel="stylesheet" href="/rr0.css">'

  async function render(table: string, head = styles): Promise<Document> {
    const context = rr0TestUtil.newHtmlContext("tech/index.html",
      `<html><head>${head}</head><body>${table}</body></html>`)
    await new DomReplaceCommand("table", new TableHeadReplacerFactory()).execute(context)
    return context.file.document
  }

  const rowCounts = (table: HTMLTableElement) => [table.tHead?.rows.length ?? 0, table.tBodies[0]?.rows.length ?? 0]
  const data = "<tr><td>1</td><td>2</td></tr>"

  test("moves the header row", async () => {
    const table = (await render(`<table><caption>C</caption><tr><th>A</th><th>B</th></tr>${data}</table>`)).querySelector("table")
    expect(rowCounts(table)).toEqual([1, 1])
    expect(table.tHead.textContent).toBe("AB")
    expect(Array.from(table.children).map(child => child.tagName)).toEqual(["CAPTION", "THEAD", "TBODY"])
  })

  test("moves several header rows, in order", async () => {
    const table = (await render(
      `<table><tr><th rowspan="2">A</th><th>B</th></tr><tr><th>C</th></tr>${data}<tr><th>D</th><th>E</th></tr></table>`)).querySelector("table")
    expect(rowCounts(table)).toEqual([2, 2])
    expect(table.tHead.textContent).toBe("ABC")
  })

  test("moves header rows after an empty corner", async () => {
    const table = (await render(`<table><tr><td colspan="2" rowspan="2"></td><th>A</th><th>B</th></tr>
      <tr><th>C</th><th>D</th></tr><tr><th>E</th><th>F</th><td>1</td><td>2</td></tr></table>`)).querySelector("table")
    expect(rowCounts(table)).toEqual([2, 1])
  })

  test("keeps tables without a header row", async () => {
    for (const rows of [data, "<tr><th>A</th><td>1</td></tr>", "<tr><td></td><th>A</th></tr>" + data,
      "<tr><td>1</td><th>A</th><th>B</th></tr>" + data, "<tr><th>A</th></tr><tr><th>B</th></tr>", ""]) {
      expect((await render(`<table>${rows}</table>`)).querySelector("thead")).toBeNull()
    }
  })

  test("keeps an existing head", async () => {
    const table = (await render(
      `<table><thead><tr><th>A</th></tr></thead><tbody><tr><th>B</th></tr>${data}</tbody></table>`)).querySelector("table")
    expect(rowCounts(table)).toEqual([1, 2])
  })

  test("keeps a header that spans over data", async () => {
    const table = await render(`<table><tr><th rowspan="2">A</th><th>B</th></tr><tr><td>1</td></tr></table>`)
    expect(table.querySelector("thead")).toBeNull()
  })

  test("handles nested tables separately", async () => {
    const document = await render(
      `<table id="out"><tr><td><table id="in"><tr><th>A</th></tr><tr><td>1</td></tr></table></td></tr></table>`)
    expect(document.querySelector<HTMLTableElement>("#out").tHead).toBeNull()
    expect(document.querySelector<HTMLTableElement>("#in").tHead).not.toBeNull()
  })

  test("keeps archived pages, which have their own styles", async () => {
    expect((await render(`<table><tr><th>A</th></tr>${data}</table>`, "")).querySelector("thead")).toBeNull()
  })
})
