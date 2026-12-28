import { JSDOM } from "jsdom"
import { describe, expect, test } from "vitest"
import { UpdatesBadge } from "./UpdatesBadge.mjs"

describe("UpdatesBadge", () => {
  const values = new Map<string, string>()
  const storage = {getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => values.set(key, value)}

  const badgeFor = (days: Record<string, number>) => {
    const items = Object.entries(days).map(([day, count]) => `<li data-day="${day}" data-count="${count}"></li>`).join("")
    const {document} = new JSDOM(`<span class="badge" hidden></span><ul>${items}</ul>`).window
    return new UpdatesBadge(document.querySelector("ul"), document.querySelector(".badge"), storage)
  }

  test("counts what was not seen yet", () => {
    values.clear()
    const first = badgeFor({"2026-12-27": 11, "2026-12-26": 1165})
    expect(first.unseen()).toBe(1176)
    first.markSeen()
    expect(first.badge.hidden).toBe(true)
    expect(first.unseen()).toBe(0)
    // A new day, and more pages on a day already seen
    const next = badgeFor({"2026-12-28": 10, "2026-12-27": 13})
    expect(next.unseen()).toBe(12)
    next.show(next.unseen())
    expect(next.badge.hidden).toBe(false)
    expect(next.badge.textContent).toBe("12")
  })

  test("unreadable storage means nothing seen", () => {
    values.set(UpdatesBadge.KEY, "{")
    expect(badgeFor({"2026-12-28": 10}).unseen()).toBe(10)
  })
})
