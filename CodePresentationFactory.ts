import { CodeReplacerFactory, HtmlRR0Context } from "@rr0/cms"
import { DomReplacer, ReplacerFactory } from "ssg-api"

/** Keeps the CMS's legacy code escaping, retaining the metadata used by CodeMirror. */
export class CodePresentationFactory implements ReplacerFactory<DomReplacer> {
  private readonly legacy = new CodeReplacerFactory()

  async create(context: HtmlRR0Context): Promise<DomReplacer> {
    const legacy = await this.legacy.create(context)
    return {
      replace: async (original: HTMLElement): Promise<HTMLElement> => {
        // Inline code is ordinary text, sometimes with intentional emphasis.
        if (original.parentElement?.tagName !== "PRE") return original

        const output = await legacy.replace(original)
        for (const attribute of Array.from(original.attributes)) {
          output.setAttribute(attribute.name, attribute.value)
        }
        const document = context.file.document
        if (!document.querySelector('script[src="/code/code.js"]')) {
          const script = document.createElement("script")
          script.type = "module"
          script.src = "/code/code.js"
          document.head.append(script)
        }
        if (!document.querySelector('link[href="/code/code.css"]')) {
          const style = document.createElement("link")
          style.rel = "stylesheet"
          style.href = "/code/code.css"
          document.head.append(style)
        }
        return output
      }
    }
  }
}
