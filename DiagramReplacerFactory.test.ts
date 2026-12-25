import { afterAll, describe, expect, test } from "vitest"
import { DomReplaceCommand } from "ssg-api"
import { DiagramReplacerFactory } from "./DiagramReplacerFactory"
import { ChromeDiagramRenderer, DiagramRenderer } from "./DiagramRenderer"
import { rr0TestUtil } from "./test/RR0TestUtil"

describe("DiagramReplacerFactory", () => {
  async function render(html: string, renderer: DiagramRenderer) {
    const context = rr0TestUtil.newHtmlContext("tech/advertising/index.html", html)
    await new DomReplaceCommand("pre.mermaid", new DiagramReplacerFactory(renderer)).execute(context)
    return context.file.document
  }

  test("draws each diagram once, with its own id", async () => {
    const drawn: string[] = []
    const renderer: DiagramRenderer = {
      render: async (source, id) => {
        drawn.push(source)
        return `<svg id="${id}"></svg>`
      },
      close: async () => undefined
    }
    const document = await render('<pre class="mermaid">A</pre><p>Texte</p><pre class="mermaid">B</pre><pre>C</pre>', renderer)
    expect(drawn).toEqual(["A", "B"])
    expect(Array.from(document.querySelectorAll("pre.mermaid svg")).map(svg => svg.id)).toEqual(["diagram-1", "diagram-2"])
    expect(document.querySelector("pre:not(.mermaid)").textContent).toBe("C")
  })

  test("names the page whose diagram is wrong", async () => {
    const renderer: DiagramRenderer = {render: () => Promise.reject(Error("Parse error")), close: async () => undefined}
    await expect(render('<pre class="mermaid">?</pre>', renderer)).rejects.toThrow("tech/advertising/index.html: Parse error")
  })
})

describe("ChromeDiagramRenderer", () => {
  const renderer = new ChromeDiagramRenderer()
  afterAll(() => renderer.close())

  const sequence = (messages: number) => "sequenceDiagram\n  actor N as Navigateur\n  participant S as SSP\n"
    + "  N-&gt;&gt;S: demande\n".repeat(messages)

  test("draws for both color schemes, without repeating the actors of a short diagram", async () => {
    const svg = await renderer.render(sequence(2), "diagram-1")
    expect(svg).toMatch(/^<svg [^>]*id="diagram-1"/)
    expect(svg).toContain("@media (prefers-color-scheme: dark){#diagram-1{")
    expect(svg.match(/Navigateur/g)).toHaveLength(1)
  }, 60000)

  test("repeats the actors at the bottom of a long diagram", async () => {
    expect((await renderer.render(sequence(30), "diagram-1")).match(/Navigateur/g)).toHaveLength(2)
  }, 60000)

  test("does not repeat the actors of a diagram whose width makes it reduced to less than a page", async () => {
    const wide = sequence(20) + `  Note over N,S: ${"large ".repeat(400)}\n`
    expect((await renderer.render(wide, "diagram-1")).match(/Navigateur/g)).toHaveLength(1)
  }, 60000)

  test("keeps the markup of labels", async () => {
    const svg = await renderer.render(
      "flowchart LR\n  A[\"<span class='diagram-actor'></span>Annonceur\"]:::external --&gt; B[DSP]", "diagram-1")
    expect(svg).toContain("diagram-actor")
  }, 60000)

  test("rejects a wrong source, then still draws", async () => {
    await expect(renderer.render("sequenceDiagram\n  N -", "diagram-1")).rejects.toThrow("Could not draw")
    expect(await renderer.render(sequence(1), "diagram-2")).toContain('id="diagram-2"')
  }, 60000)
})
