import { HtmlRR0Context } from "@rr0/cms"
import { DomReplacer, ReplacerFactory } from "ssg-api"
import { DiagramRenderer } from "./DiagramRenderer"

/** Replaces the Mermaid sources of a page by their drawings, so that readers don't have to load Mermaid. */
export class DiagramReplacerFactory implements ReplacerFactory<DomReplacer> {

  constructor(private readonly renderer: DiagramRenderer) {
  }

  async create(context: HtmlRR0Context): Promise<DomReplacer> {
    let count = 0
    return {
      replace: async (original: HTMLElement): Promise<HTMLElement> => {
        if (!original.querySelector("svg")) {
          const id = `diagram-${++count}`
          try {
            original.innerHTML = await this.renderer.render(original.innerHTML, id)
          } catch (e) {
            throw Error(`${context.file.name}: ${(e as Error).message}`)
          }
        }
        return original
      }
    }
  }
}
