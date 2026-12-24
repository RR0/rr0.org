import mermaid from "https://cdn.jsdelivr.net/npm/mermaid@10.9.0/+esm"

/**
 * Draws the Mermaid diagrams of a page with colors that suit its light or dark mode,
 * and draws them again when that mode changes.
 */
class Diagrams {
  /**
   * @param {HTMLElement[]} elements The elements that contain a diagram source.
   * @param {MediaQueryList} darkMode
   */
  constructor(elements, darkMode) {
    this.darkMode = darkMode
    // Mermaid replaces the source by the drawing, so keep it to be able to draw again.
    this.sources = new Map(elements.map(element => [element, element.innerHTML]))
  }

  async draw() {
    // The dark theme puts the labels of links on a light grey: use the background of its boxes instead.
    const theme = this.darkMode.matches
      ? {theme: "dark", themeVariables: {edgeLabelBackground: "#1f2020"}}
      : {theme: "default", themeVariables: {}}
    mermaid.initialize({startOnLoad: false, securityLevel: "loose", ...theme})
    for (const [element, source] of this.sources) {
      element.innerHTML = source
      element.removeAttribute("data-processed")
    }
    await mermaid.run({nodes: Array.from(this.sources.keys())})
  }

  start() {
    this.darkMode.addEventListener("change", () => this.draw())
    if (document.readyState === "complete") {
      return this.draw()
    }
    // Labels are measured, so wait for the styles.
    window.addEventListener("load", () => this.draw(), {once: true})
  }
}

new Diagrams(Array.from(document.querySelectorAll(".mermaid")), window.matchMedia("(prefers-color-scheme: dark)")).start()
