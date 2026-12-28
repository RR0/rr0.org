import { describe, expect, test } from "vitest"
import { ChronologyCounts } from "./ChronologyCounts.js"

describe("ChronologyCounts", () => {

  test("counts the pages of dates, BC ones included", () => {
    const counts = new ChronologyCounts([
      "time/-10000/index.html", "time/-0/5/index.html", "time/-0/5/9/3/index.html", "time/1/9/index.html",
      "time/1/9/5/4/index.html", "time/1/9/5/4/10/index.html", "time/1/9/5/4/10/12/index.html"
    ])
    expect(counts.pages).toBe(7)
    expect(counts.documents).toBe(0)
  })

  test("counts a document once, whatever its chapters and translations", () => {
    const counts = new ChronologyCounts([
      "time/1/9/6/8/CondonReport/index.html", "time/1/9/6/8/CondonReport/index_fr.html",
      "time/1/9/6/8/CondonReport/s4/c1/index.html", "time/1/8/9/9/11/9/APhantomTrain/index.html",
      "time/1/9/4/9/08/19/CrashDeathValley.html", "time/1/9/4/9/08/19/CrashDeathValley_fr.html"
    ])
    expect(counts.documents).toBe(3)
    expect(counts.pages).toBe(0)
  })

  test("ignores the translation of a date and the pages about time itself", () => {
    const counts = new ChronologyCounts(["time/index.html", "time/Vagues.html", "time/calendar/index.html", "time/1/9/4/7/index_fr.html"])
    expect(counts.pages).toBe(0)
    expect(counts.documents).toBe(0)
  })
})
