import { readFile } from "fs/promises"
import { glob } from "glob"
import { expect, test } from "vitest"

test("no page includes a part of the template twice", async () => {
  const files = await glob("**/*.html", {ignore: ["out/**", "**/node_modules/**"]})
  const duplicates: string[] = []
  const batch = 200
  for (let i = 0; i < files.length; i += batch) {
    await Promise.all(files.slice(i, i + batch).map(async file => {
      const contents = await readFile(file, "latin1")
      const parts = Array.from(contents.matchAll(/#include virtual="\/?(header-start|header-end|footer)\.html"/g), match => match[1])
      if (new Set(parts).size !== parts.length) {
        duplicates.push(`${file}: ${parts.join(", ")}`)
      }
    }))
  }
  expect(files.length).toBeGreaterThan(1000)
  expect(duplicates).toEqual([])
}, 60000)
