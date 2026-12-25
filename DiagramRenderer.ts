import { readFile } from "fs/promises"
import { createRequire } from "module"
import { Builder, WebDriver } from "selenium-webdriver"
import { Options } from "selenium-webdriver/chrome.js"

export type DiagramTheme = "light" | "dark"

/** What draws a Mermaid source as SVG. */
export interface DiagramRenderer {
  /**
   * @param source The Mermaid source, as the HTML contained in the page's element.
   * @param id The identifier of the SVG to generate, unique in the page.
   */
  render(source: string, id: string): Promise<string>

  close(): Promise<void>
}

/**
 * Draws diagrams using a headless Chrome, as Mermaid needs a real browser to measure texts.
 * Chrome is only started if there is something to draw.
 */
export class ChromeDiagramRenderer implements DiagramRenderer {
  /** The height (in CSS pixels) from which the names at the top of a sequence diagram may be out of sight at its bottom. */
  static readonly pageHeight = 800

  /** The usual width (in CSS pixels) of a page's contents on a computer: wider diagrams are reduced to fit in it. */
  static readonly pageWidth = 1100

  private driver: Promise<WebDriver> | undefined
  /** Diagrams are drawn one after the other, since they share the same browser page. */
  private last: Promise<unknown> = Promise.resolve()

  /**
   * @param stylesheets The styles of the pages, that change the size of the labels.
   */
  constructor(private readonly stylesheets: string[] = ["rr0.css", "diagram.css"]) {
  }

  render(source: string, id: string): Promise<string> {
    const drawing = this.last.then(() => this.draw(source, id))
    this.last = drawing.catch(() => undefined)
    return drawing
  }

  async close(): Promise<void> {
    if (this.driver) {
      const driver = await this.driver
      this.driver = undefined
      await driver.quit()
    }
  }

  /**
   * Themes only change the styles of a drawing, so a single one can contain both.
   */
  static merge(light: string, dark: string): string {
    const style = /<style>([\s\S]*?)<\/style>/
    const darkStyle = style.exec(dark)?.[1]
    if (!darkStyle || light.replace(style, "") !== dark.replace(style, "")) {
      throw Error("The light and dark drawings of a diagram differ by more than their styles")
    }
    return light.replace(style, (_match, lightStyle) =>
      `<style>${lightStyle}@media (prefers-color-scheme: dark){${darkStyle}}</style>`)
  }

  private async draw(source: string, id: string): Promise<string> {
    let mirrorActors = false
    let light = await this.drawTheme(source, id, "light", mirrorActors)
    // Actors are repeated at the bottom only when their names at the top may be out of sight.
    if (light.height > ChromeDiagramRenderer.pageHeight) {
      mirrorActors = true
      light = await this.drawTheme(source, id, "light", mirrorActors)
    }
    const dark = await this.drawTheme(source, id, "dark", mirrorActors)
    return ChromeDiagramRenderer.merge(light.svg, dark.svg)
  }

  private async drawTheme(source: string, id: string, theme: DiagramTheme,
                          mirrorActors: boolean): Promise<{ svg: string, height: number }> {
    const config = {
      startOnLoad: false, securityLevel: "loose", sequence: {mirrorActors},
      // Texts are measured here but displayed elsewhere: use a font whose widths are the same on most systems.
      fontFamily: "Arial, Helvetica, sans-serif",
      // The dark theme puts the labels of links on a light grey: use the background of its boxes instead.
      ...(theme === "dark" ? {theme, themeVariables: {edgeLabelBackground: "#1f2020"}} : {theme: "default"})
    }
    const driver = await (this.driver ??= this.start())
    const result: { svg?: string, width?: number, height?: number, error?: string } = await driver.executeAsyncScript(`
      const [source, id, config, done] = arguments
      const element = document.createElement("pre")
      element.className = "mermaid"
      element.innerHTML = source
      document.body.replaceChildren(element)
      mermaid.initialize(config)
      mermaid.run({nodes: [element]}).then(() => {
        const svg = element.querySelector("svg")
        const {width, height} = svg.viewBox.baseVal
        // Mermaid numbers elements across drawings: remove the ids nothing refers to, to always get the same result.
        const html = svg.outerHTML
        for (const identified of svg.querySelectorAll("[id]")) {
          if (!new RegExp("#" + RegExp.escape(identified.id) + "(?![\\\\w-])").test(html)) {
            identified.removeAttribute("id")
          }
        }
        done({svg: svg.outerHTML.replaceAll(svg.id, id), width, height})
      }).catch(e => done({error: e.message ?? e.str ?? String(e)}))
    `, source, id, config)
    if (!result.svg) {
      throw Error(`Could not draw diagram "${source.trim().substring(0, 80)}": ${result.error}`)
    }
    const scale = Math.min(1, ChromeDiagramRenderer.pageWidth / result.width!)
    return {svg: result.svg, height: result.height! * scale}
  }

  private async start(): Promise<WebDriver> {
    const mermaidFile = createRequire(import.meta.url).resolve("mermaid/dist/mermaid.min.js")
    const [script, ...styles] = await Promise.all(
      [mermaidFile, ...this.stylesheets].map(file => readFile(file, "utf-8")))
    const driver = await new Builder().forBrowser("chrome")
      .setChromeOptions(new Options().addArguments("--headless=new", "--window-size=1200,1000")).build()
    await driver.manage().setTimeouts({script: 30000})
    await driver.get("data:text/html,<!DOCTYPE html><html><head></head><body></body></html>")
    await driver.executeScript(`
      const style = document.createElement("style")
      style.textContent = arguments[0]
      document.head.append(style)`, styles.join("\n"))
    await driver.executeScript(`${script}\nwindow.mermaid = globalThis.mermaid`)
    return driver
  }
}
