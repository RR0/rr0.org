import { Compartment, EditorState } from "@codemirror/state"
import { EditorView, keymap, lineNumbers } from "@codemirror/view"
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands"
import { defaultHighlightStyle, LanguageDescription, syntaxHighlighting } from "@codemirror/language"
import { languages } from "@codemirror/language-data"
import { oneDark } from "@codemirror/theme-one-dark"
import "./code.css"

function languageFor(code) {
  const pre = code.parentElement
  const language = code.dataset.language || pre.dataset.language ||
    [...code.classList, ...pre.classList].find(name => /^(language|lang)-/.test(name))?.replace(/^(language|lang)-/, "")
  return language ? LanguageDescription.matchLanguageName(languages, language, false) : undefined
}

/** Enhance only block code. The source stays in the page as a fallback. */
export async function presentCode(root = document) {
  const darkMode = window.matchMedia("(prefers-color-scheme: dark)")
  return Promise.all(Array.from(root.querySelectorAll("pre > code"), async code => {
    const pre = code.parentElement
    if (pre.dataset.codePresented) return
    pre.dataset.codePresented = "true"

    const language = languageFor(code)
    let support
    try {
      support = await language?.load()
    } catch (error) {
      // Code remains usable even if a language chunk cannot be loaded.
      console.warn("Coloration du code indisponible", error)
    }
    const editable = (code.dataset.editable ?? pre.dataset.editable) === "true"
    const theme = new Compartment()
    const container = document.createElement("div")
    container.className = "code-block"
    const toolbar = container.appendChild(document.createElement("div"))
    toolbar.className = "code-toolbar"
    const label = toolbar.appendChild(document.createElement("span"))
    label.textContent = (language?.name || "Code") + (editable ? " · modifiable" : "")
    const copy = toolbar.appendChild(document.createElement("button"))
    copy.type = "button"
    copy.textContent = "Copier"
    copy.setAttribute("aria-label", "Copier le code")
    const status = toolbar.appendChild(document.createElement("span"))
    status.className = "code-status"
    status.setAttribute("role", "status")
    const editor = container.appendChild(document.createElement("div"))
    editor.className = "code-editor"
    const view = new EditorView({
      parent: editor,
      state: EditorState.create({
        doc: code.textContent,
        extensions: [
          lineNumbers(),
          EditorState.tabSize.of(2),
          syntaxHighlighting(defaultHighlightStyle, {fallback: true}),
          support || [],
          EditorState.readOnly.of(!editable),
          EditorView.editable.of(editable),
          EditorView.contentAttributes.of({
            tabindex: "0",
            "aria-label": code.getAttribute("aria-label") || (editable ? "Code modifiable" : "Code en lecture seule")
          }),
          keymap.of(defaultKeymap),
          editable ? [history(), keymap.of(historyKeymap)] : [],
          theme.of(darkMode.matches ? oneDark : [])
        ]
      })
    })
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(view.state.doc.toString())
        status.textContent = "Copié"
      } catch {
        status.textContent = "Copie indisponible : sélectionnez le code pour le copier."
      }
    })
    darkMode.addEventListener("change", event => {
      view.dispatch({effects: theme.reconfigure(event.matches ? oneDark : [])})
    })
    pre.before(container)
    container.append(pre)
    pre.hidden = true
    return view
  }))
}

if (typeof document !== "undefined" && document.querySelector("pre > code")) void presentCode()
