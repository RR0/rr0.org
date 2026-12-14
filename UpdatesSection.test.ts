import { describe, expect, test } from "vitest"
import { UpdatesSection } from "./UpdatesSection.js"

class TestUpdatesSection extends UpdatesSection {
  constructor() {
    super({fragmentFile: "", contentRoots: [], excluded: [], outDir: "out", includers: []})
  }

  reference(file: string): string {
    return super.reference(file)
  }
}

describe("UpdatesSection", () => {

  test("an accented last name leads to its unaccented directory", () => {
    expect(new TestUpdatesSection().reference("people/g/GodelKurt/index.html"))
      .toBe(`<span class="people" title="Kurt Gödel">Kurt Friedrich Gödel</span>`)
  })

  test("a name with several first names gets the short name that leads to its directory", () => {
    expect(new TestUpdatesSection().reference("people/b/BohrNiels/index.html"))
      .toBe(`<span class="people" title="Niels Bohr">Niels Henrik David Bohr</span>`)
  })

  test("a last name of several words, not given, is found from the directory", () => {
    expect(new TestUpdatesSection().reference("people/v/VonNeumannJohn/index.html"))
      .toBe(`<span class="people" title="John vonNeumann">John von Neumann</span>`)
  })
})
