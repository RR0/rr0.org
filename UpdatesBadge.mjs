/**
 * Shows on the "Mises à jour" button of the home page how many updated pages the reader has not seen yet, until the
 * panel is opened. What was seen is kept in the browser as the number of pages of each day: a day only gets more pages.
 */
export class UpdatesBadge {

  static KEY = "rr0-updates-seen"

  constructor(panel, badge, storage) {
    this.panel = panel
    this.badge = badge
    this.storage = storage
  }

  /** The number of updated pages of each day listed, including those the list only counts. */
  days() {
    return Object.fromEntries(Array.from(this.panel.querySelectorAll("li[data-day]"),
      item => [item.dataset.day, Number(item.dataset.count)]))
  }

  seen() {
    try {
      return JSON.parse(this.storage.getItem(UpdatesBadge.KEY)) ?? {}
    } catch {
      return {}  // Storage refused or unreadable: nothing is known as seen.
    }
  }

  unseen() {
    const seen = this.seen()
    return Object.entries(this.days()).reduce((sum, [day, count]) => sum + Math.max(0, count - (seen[day] ?? 0)), 0)
  }

  show(count) {
    this.badge.hidden = count === 0
    this.badge.textContent = count.toLocaleString("fr")
    this.badge.title = `${count.toLocaleString("fr")} ${count > 1 ? "pages mises à jour non vues" : "page mise à jour non vue"}`
  }

  markSeen() {
    try {
      this.storage.setItem(UpdatesBadge.KEY, JSON.stringify(this.days()))  // Days no longer listed are forgotten.
    } catch {
      // Not kept: the badge comes back on the next visit.
    }
    this.show(0)
  }

  start() {
    this.show(this.unseen())
    this.panel.addEventListener("toggle", event => {
      if (event.newState === "open") {
        this.markSeen()
      }
    })
    // Seen in another tab
    addEventListener("storage", event => {
      if (event.key === UpdatesBadge.KEY) {
        this.show(this.unseen())
      }
    })
  }
}

const panel = globalThis.document?.getElementById("updates")
if (panel) {
  let storage
  try {
    storage = localStorage
  } catch {
    // Refused by the browser's settings
  }
  new UpdatesBadge(panel, document.querySelector(".updates .badge"), storage).start()
}
