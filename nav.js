/*
 * The build sets the base URL to the directory of the page: from any other page than its index, a "#section" link would
 * then leave to that index. Basing on the page itself resolves relative links the same way and keeps anchors in the page.
 */
{
  const base = document.querySelector("base[href]")
  if (base && location.pathname.startsWith(base.getAttribute("href"))) {
    base.href = location.pathname + location.search
  }
}

const setTemporaryViewTransitionNames = async ($el, name, vtPromise) => {
  $el.style.viewTransitionName = name // Set view-transition-name values on the clicked link
  await vtPromise
  $el.style.viewTransitionName = ""   // Clean up after the page got replaced
}
// Old page logic
window.addEventListener("pageswap", async (e) => {
  if (e.viewTransition) {
    setTemporaryViewTransitionNames(document.activeElement, "title", e.viewTransition.finished)
  }
})
// New page logic
window.addEventListener("pagereveal", async (e) => {
  if (e.viewTransition) {
    setTemporaryViewTransitionNames(document.querySelector(`#main-header h1`), "title", e.viewTransition.ready)
  }
})

/**
 * Keyboard use of the navigation menus (outline, tags): from the title of a menu the down and up arrows reach its first
 * and last choices, then go from one to the next; Home and End reach the ends, Escape comes back to the title.
 * Listens from the document because this script runs before the menus exist, and looks through the composed path because
 * the tags menu lives in the shadow tree of its component.
 */
class MenuKeys {

  static MENUS = [
    {title: "#out-top", list: ".outline", choices: ".outline a[href]"},
    {title: "#toggle", list: "#list", choices: "#list button"}
  ]

  /** Set on a list closed by Escape, until its title is left or pointed at (see nav.css and TagsComponent.mjs). */
  static DISMISSED = "data-dismissed"

  static start() {
    document.addEventListener("keydown", event => MenuKeys.keydown(event))
    for (const type of ["focusout", "pointerover"]) {
      document.addEventListener(type, event => {
        const menu = MenuKeys.menuOf(event)
        if (menu?.index === -1) {
          menu.list.removeAttribute(MenuKeys.DISMISSED)
        }
      })
    }
  }

  /** The menu an event comes from, with the index of the choice concerned (-1 for the title), if any. */
  static menuOf(event) {
    const target = event.composedPath()[0]
    if (!(target instanceof Element) || !target.closest("#main-nav, #toggle, #list")) {
      return undefined
    }
    const root = target.getRootNode()
    for (const menu of MenuKeys.MENUS) {
      const title = root.querySelector(menu.title)
      const list = root.querySelector(menu.list)
      const choices = Array.from(root.querySelectorAll(menu.choices))
      const index = choices.indexOf(target.closest(menu.choices))
      if (title && list && (index >= 0 || title.contains(target))) {
        return {title, list, choices, index}
      }
    }
    return undefined
  }

  static keydown(event) {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
      return
    }
    const menu = MenuKeys.menuOf(event)
    if (!menu) {
      return
    }
    const {title, list, choices, index} = menu
    const last = choices.length - 1
    let next
    switch (event.key) {
      case "ArrowDown":
        next = index < last ? index + 1 : 0
        break
      case "ArrowUp":
        next = index > 0 ? index - 1 : last
        break
      case "Home":
        next = index >= 0 ? 0 : undefined  // From the title, the key keeps scrolling the page.
        break
      case "End":
        next = index >= 0 ? last : undefined
        break
      case "Escape":
        title.focus()
        list.setAttribute(MenuKeys.DISMISSED, "")
        return
    }
    if (choices[next]) {
      event.preventDefault()
      list.removeAttribute(MenuKeys.DISMISSED)
      choices[next].focus()
    }
  }
}
MenuKeys.start()

// Offline use: registers the worker once the page has loaded, so that it never competes with the page itself.
// On a first visit this page was made without a worker, so none of what it loaded went through one: hand it the
// list (and again a few seconds later, for what the page loads on its own) so the page just read can be reread offline.
if ("serviceWorker" in navigator) {
  addEventListener("load", () => {
    const uncontrolled = !navigator.serviceWorker.controller
    navigator.serviceWorker.register("/sw.js").then(() => navigator.serviceWorker.ready).then(registration => {
      if (!uncontrolled || !registration.active) {
        return
      }
      const hand = () => registration.active.postMessage({
        keep: performance.getEntriesByType("resource").map(entry => entry.name).filter(name => name.startsWith(location.origin + "/")),
        page: location.href
      })
      hand()
      setTimeout(hand, 8000)
    }).catch(() => {})
  })
}

// Installed as an app, the site has no browser bar, hence no sign that a clicked link is loading, and on a phone
// (iOS above all) no back and forward buttons either: provide them. In a browser tab, the browser does it, so nothing
// is added there; nor are the buttons where the app window has its own (display-mode: minimal-ui), except on iOS
// (navigator.standalone), whose home-screen apps show no button at all, whatever display mode they report.
const appMode = mode => matchMedia(`(display-mode: ${mode})`).matches
if (appMode("standalone") || appMode("fullscreen") || appMode("minimal-ui") || navigator.standalone) {
  const bar = document.createElement("div")
  bar.className = "loading-bar"
  bar.setAttribute("aria-hidden", "true")
  let giveUp
  const hide = () => {
    clearTimeout(giveUp)
    bar.remove()
    sessionStorage.removeItem("rr0-loading")
  }
  const show = () => {
    document.documentElement.append(bar)
    // The next page completes the bar: a page that comes quickly still shows that it came.
    sessionStorage.setItem("rr0-loading", String(Date.now()))
    giveUp = setTimeout(hide, 20000)  // A navigation the browser dropped (a download, a 204) never unloads the page.
  }
  if ("navigation" in window) {
    navigation.addEventListener("navigate", event => {
      if (!event.destination.sameDocument && !event.downloadRequest && event.navigationType !== "reload") {
        show()
      }
    })
  } else {
    addEventListener("click", event => {
      const link = event.target.closest?.("a[href]")
      const url = link && new URL(link.href, location.href)
      if (url && !event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey
        && !event.altKey && !link.target && !link.hasAttribute("download") && url.protocol.startsWith("http")
        && !(url.pathname === location.pathname && url.search === location.search && url.hash)) {
        show()
      }
    })
  }
  // Back from the back/forward cache, the page comes as it was left: with its bar.
  addEventListener("pageshow", event => event.persisted && hide())

  const leftAt = Number(sessionStorage.getItem("rr0-loading"))
  if (leftAt && Date.now() - leftAt < 20000) {
    sessionStorage.removeItem("rr0-loading")
    const arriving = document.createElement("div")
    arriving.className = "loading-bar arriving"
    arriving.setAttribute("aria-hidden", "true")
    document.documentElement.append(arriving)
    // Completed once the page has been drawn with it: done before the first frame, there would be nothing to see.
    addEventListener("load", () => requestAnimationFrame(() => requestAnimationFrame(() => {
      arriving.classList.add("done")
      setTimeout(() => arriving.remove(), 1500)
    })))
  }

  if (!appMode("minimal-ui") || navigator.standalone) {
    addEventListener("DOMContentLoaded", () => {
      const list = document.querySelector("#main-nav > ul")
      if (!list) {
        return
      }
      const item = document.createElement("li")
      item.className = "history"
      const button = (label, symbol, go) => {
        const element = document.createElement("button")
        element.type = "button"
        element.title = label
        element.setAttribute("aria-label", label)
        element.textContent = symbol
        element.addEventListener("click", go)
        return element
      }
      const back = button("Page précédente", "‹", () => history.back())
      const forward = button("Page suivante", "›", () => history.forward())
      item.append(back, forward)
      list.prepend(item)
      // Where the browser says whether there is somewhere to go, a button that would do nothing is shown disabled.
      if ("navigation" in window && "canGoBack" in navigation) {
        const update = () => {
          back.disabled = !navigation.canGoBack
          forward.disabled = !navigation.canGoForward
        }
        update()
        navigation.addEventListener("currententrychange", update)
        // A page restored by going back comes as it was left, when there was nowhere forward to go.
        addEventListener("pageshow", update)
      }
    })
  }
}

/*
 * Table captions and headers stick to the top of the page (see table.css), which only a script can tell the heights of: a
 * caption of several lines, below which the header must stick, and the last row, before which both must leave. A caption
 * that would hide too much of the screen doesn't stick.
 */
{
  const maxScreenShare = 0.2
  const measure = table => {
    const {caption, tHead, rows, style} = table
    let captionHeight = 0
    if (caption) {
      const height = caption.offsetHeight
      const sticks = height <= window.innerHeight * maxScreenShare
      caption.classList.toggle("too-high", !sticks)
      captionHeight = sticks ? height : 0
    }
    const lastRow = rows[rows.length - 1]
    const heights = {
      "--caption-height": `${captionHeight}px`,
      "--sticky-height": `${captionHeight + (tHead?.offsetHeight ?? 0)}px`,
      "--last-row-height": `${lastRow && lastRow.parentElement !== tHead ? lastRow.offsetHeight : 0}px`
    }
    if (Object.entries(heights).every(([name, height]) => style.getPropertyValue(name) === height)) {
      return
    }
    // An animation keeps the range it was created with: it must be created again for each new heights.
    table.classList.remove("measured")
    void table.offsetHeight
    Object.entries(heights).forEach(([name, height]) => style.setProperty(name, height))
    table.classList.add("measured")
  }
  const resized = new ResizeObserver(entries => entries.forEach(({target}) => measure(target)))
  const observeTables = () => document.querySelectorAll("table:has(> caption, > thead)").forEach(table => resized.observe(table))
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", observeTables)
  } else {
    observeTables()
  }
}
