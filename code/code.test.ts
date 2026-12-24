// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"
import { EditorState } from "@codemirror/state"
import { EditorView } from "@codemirror/view"
import { presentCode } from "./code.js"

describe("code presentation", () => {
  const views: EditorView[] = []
  let darkListener: (event: {matches: boolean}) => void
  const writeText = vi.fn().mockResolvedValue(undefined)

  beforeEach(() => {
    vi.stubGlobal("matchMedia", vi.fn(() => ({
      matches: false,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: (_name: string, listener: typeof darkListener) => { darkListener = listener }
    })))
    Object.defineProperty(navigator, "clipboard", {configurable: true, value: {writeText}})
    writeText.mockClear()
  })

  afterEach(() => {
    views.splice(0).forEach(view => view.destroy())
    document.body.replaceChildren()
    vi.unstubAllGlobals()
  })

  async function render(html: string) {
    document.body.innerHTML = html
    const result = await presentCode()
    views.push(...result.filter(Boolean))
    return views[views.length - 1]
  }

  test("is read-only by default and copies the decoded source", async () => {
    const view = await render('<p><code>inline</code></p><pre><code class="language-html">&lt;p&gt;A &amp; B&lt;/p&gt;</code></pre>')
    expect(view.state.facet(EditorState.readOnly)).toBe(true)
    expect(view.state.facet(EditorView.editable)).toBe(false)
    expect(view.contentDOM.getAttribute("contenteditable")).toBe("false")
    expect(view.contentDOM.tabIndex).toBe(0)
    expect(view.state.doc.toString()).toBe("<p>A & B</p>")
    expect(document.querySelector(".code-toolbar").textContent).toContain("HTML")
    expect(document.querySelector("pre").hidden).toBe(true)
    expect(document.querySelector("p > code").textContent).toBe("inline")
    document.querySelector<HTMLButtonElement>("button").click()
    await vi.waitFor(() => expect(writeText).toHaveBeenCalledWith("<p>A & B</p>"))
    expect(document.querySelector('[role="status"]').textContent).toBe("Copié")
    darkListener({matches: true})
    expect(view.state.facet(EditorView.darkTheme)).toBe(true)
    expect((await presentCode()).filter(Boolean)).toHaveLength(0)
  })

  test("allows explicit editing and copies the current document", async () => {
    const view = await render('<pre data-editable="true"><code class="language-js">const value = 1</code></pre>')
    expect(view.state.facet(EditorState.readOnly)).toBe(false)
    expect(view.state.facet(EditorView.editable)).toBe(true)
    view.dispatch({changes: {from: 14, to: 15, insert: "2"}})
    document.querySelector<HTMLButtonElement>("button").click()
    await vi.waitFor(() => expect(writeText).toHaveBeenCalledWith("const value = 2"))
  })

  test("presents unknown languages as plain text and reports clipboard failure", async () => {
    const view = await render('<pre><code class="language-unknown" data-editable="false">  A &lt; B\n    C</code></pre>')
    expect(view.state.doc.toString()).toBe("  A < B\n    C")
    expect(view.state.readOnly).toBe(true)
    writeText.mockRejectedValueOnce(new Error("unavailable"))
    document.querySelector<HTMLButtonElement>("button").click()
    await vi.waitFor(() => expect(document.querySelector('[role="status"]').textContent).toContain("Copie indisponible"))
  })
})
