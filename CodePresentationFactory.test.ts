import { describe, expect, test } from "vitest"
import { DomReplaceCommand } from "ssg-api"
import { CodePresentationFactory } from "./CodePresentationFactory"
import { rr0TestUtil } from "./test/RR0TestUtil"

describe("CodePresentationFactory", () => {
  async function render(html: string) {
    const context = rr0TestUtil.newHtmlContext("tech/info/soft/data/doc/html/index.html", html)
    await new DomReplaceCommand("code", new CodePresentationFactory()).execute(context)
    return context.file.document
  }

  test("preserves inline code without loading an editor", async () => {
    const document = await render('<p><code id="inline"> <strong>const</strong> value = 2 &lt; 3 </code></p>')
    expect(document.querySelector("code").outerHTML)
      .toBe('<code id="inline"> <strong>const</strong> value = 2 &lt; 3 </code>')
    expect(document.querySelector('script[src="/code/code.js"]')).toBeNull()
  })

  test("keeps metadata and safe source, loading assets once for multiple blocks", async () => {
    const document = await render(`<pre><code id="example" class="language-html" data-editable="true" aria-label="Exemple HTML">
      &lt;p title="A &amp; B"&gt;Bonjour&lt;/p&gt;
    </code></pre><pre><code class="language-js">const value = 1</code></pre>`)
    const code = document.querySelector("code")
    expect(code.id).toBe("example")
    expect(code.className).toBe("language-html")
    expect(code.getAttribute("data-editable")).toBe("true")
    expect(code.getAttribute("aria-label")).toBe("Exemple HTML")
    expect(code.textContent.trim()).toBe('<p title="A & B">Bonjour</p>')
    expect(code.querySelector("p")).toBeNull()
    expect(document.querySelectorAll('script[src="/code/code.js"][type="module"]')).toHaveLength(1)
    expect(document.querySelectorAll('link[href="/code/code.css"][rel="stylesheet"]')).toHaveLength(1)
  })

  test("escapes legacy unescaped HTML examples", async () => {
    const document = await render('<pre><code class="language-html"><script>alert("example")</script></code></pre>')
    expect(document.querySelector("code").textContent).toBe('<script>alert("example")</script>')
    expect(document.querySelector("code script")).toBeNull()
  })
})
