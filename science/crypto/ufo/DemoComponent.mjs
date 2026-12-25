const style = `
/* Below the floating figures around it, which would leave it a sliver of the page */
:host {
  display: block;
  clear: both;
  max-width: 100%;
  overflow: hidden;
}
a {
  position: relative;
  display: block;
  background: black;
}
a[hidden] {
  display: none;
}
img {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 900 / 635;
  object-fit: cover;
}
.play {
  position: absolute;
  left: .7rem;
  bottom: .7rem;
  padding: .4em .8em;
  border-radius: .3em;
  background: rgba(0, 0, 0, .75);
  color: white;
}
a:hover .play, a:focus-visible .play {
  background: rgb(11, 117, 178);
}
`

/**
 * An UFO@home replay shown as a picture until the reader asks for it.
 *
 * A page can hold several of them, but only one player is open at a time: each one holds a 3D graphics context, and a browser which runs
 * short of them blocks 3D for the whole site.
 *
 * Its content is a link to the replay, which is all there is without script:
 * `<rr0-demo src="…/x.json"><a href="https://ufoathome.org/play/…">Rejouer…</a></rr0-demo>`.
 */
export class DemoComponent extends HTMLElement {
  static PLAYER_URL = "https://ufoathome.org/lib/rr0-sighting.mjs"

  /** The only demo whose player is open. */
  static current

  /** @type {(url: string) => Promise<unknown>} */
  static loadPlayer = url => import(url)

  connectedCallback() {
    if (this.shadowRoot) return
    const link = this.querySelector("a")
    const root = this.attachShadow({ mode: "open" })
    const styleElement = document.createElement("style")
    styleElement.textContent = style
    this.cover = document.createElement("a")
    this.cover.href = link.href
    const image = document.createElement("img")
    image.src = this.imageUrl
    image.alt = ""
    image.loading = "lazy"
    const label = document.createElement("span")
    label.className = "play"
    label.textContent = `▶ ${link.textContent.trim()}`
    this.cover.append(image, label)
    this.cover.addEventListener("click", event => {
      // A new tab or window is still the reader's to ask for.
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      void this.open()
    })
    root.append(styleElement, this.cover)
  }

  disconnectedCallback() {
    this.close()
  }

  /** The picture UFO@home publishes beside each demo, unless another is given. */
  get imageUrl() {
    return this.getAttribute("image") ?? this.getAttribute("src").replace(/([^/]+)\.json$/, "share/$1.jpg")
  }

  async open() {
    DemoComponent.current?.close()
    DemoComponent.current = this
    try {
      await DemoComponent.loadPlayer(DemoComponent.PLAYER_URL)
      if (DemoComponent.current !== this) return
      const player = this.player = document.createElement("rr0-sighting")
      this.cover.hidden = true
      this.shadowRoot.append(player)
      await player.loadFromSrc(this.getAttribute("src"))
      if (this.player === player) player.play()
    } catch (e) {
      console.error(e)
      this.close()
      location.assign(this.cover.href)
    }
  }

  /** Puts the picture back; removing the player gives its graphics context back to the browser. */
  close() {
    if (DemoComponent.current === this) DemoComponent.current = undefined
    this.player?.remove()
    this.player = undefined
    if (this.cover) this.cover.hidden = false
  }
}

customElements.define("rr0-demo", DemoComponent)
