import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "fs"
import { globSync } from "glob"
import { tmpdir } from "os"
import path from "path"
import { afterEach, beforeEach, describe, expect, test } from "vitest"
import { DataCounts } from "./DataCounts"

describe("DataCounts", () => {
  let root: string

  beforeEach(() => {
    root = mkdtempSync(path.join(tmpdir(), "DataCounts-"))
  })

  afterEach(() => {
    rmSync(root, {recursive: true})
  })

  function write(file: string, json: object) {
    const filePath = path.join(root, file)
    mkdirSync(path.dirname(filePath), {recursive: true})
    writeFileSync(filePath, JSON.stringify(json))
  }

  test("only counts organizations under org/", () => {
    write("org/us/index.json", {type: "org", kind: "country"})
    write("org/us/nasa/index.json", {type: "org"})
    write("org/us/nasa/projet/apollo/index.json", {type: "project"})
    write("org/us/asso/index.json", {type: "directory"})
    expect(DataCounts.read(root).organizations).toBe(2)
  })

  test("only counts the people of people/", () => {
    write("people/a/AllenCarl/people.json", {})
    write("science/crypto/ufo/enquete/dossier/Arnold/people.json", {})
    expect(DataCounts.read(root).people).toBe(1)
  })

  test("every page of an organization or people states its type", () => {
    const pageDirs = globSync(["org/**/index.html", "people/?/*/index.html"], {posix: true}).map(page => path.dirname(page))
    const dataDirs = new Set(globSync(["org/**/{index,api}.json", "people/?/*/people.json"], {posix: true}).map(file => path.dirname(file)))
    expect(pageDirs.filter(dir => !dataDirs.has(dir))).toEqual([])
  })
})
