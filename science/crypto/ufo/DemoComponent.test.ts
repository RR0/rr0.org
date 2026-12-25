// @vitest-environment jsdom
import { beforeAll, beforeEach, describe, expect, test } from "vitest"

const DEMOS = "https://ufoathome.org/demo-data"

describe("rr0-demo", () => {

  let DemoComponent: any
  const played: string[] = []

  beforeAll(async () => {
    customElements.define("rr0-sighting", class extends HTMLElement {
      url = ""

      async loadFromSrc(url: string) {
        this.url = url
      }

      play() {
        played.push(this.url)
      }
    })
    DemoComponent = (await import("./DemoComponent.mjs" as string)).DemoComponent
    DemoComponent.loadPlayer = async () => undefined
  })

  beforeEach(() => {
    played.length = 0
    document.body.innerHTML = ["halos", "storm"].map(name =>
      `<rr0-demo src="${DEMOS}/${name}.json"><a href="https://ufoathome.org/play/?file=${name}">Rejouer ${name}</a></rr0-demo>`).join("")
  })

  const demos = () => [...document.querySelectorAll("rr0-demo")] as any[]
  const players = () => demos().filter(demo => demo.shadowRoot.querySelector("rr0-sighting"))
  const click = async (demo: any) => {
    demo.shadowRoot.querySelector("a").dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }))
    await new Promise(resolve => setTimeout(resolve))
  }

  test("shows a picture and opens no player by itself", () => {
    const [halos] = demos()
    expect(players()).toHaveLength(0)
    expect(halos.shadowRoot.querySelector("img").src).toBe(`${DEMOS}/share/halos.jpg`)
    expect(halos.shadowRoot.querySelector("a").href).toBe("https://ufoathome.org/play/?file=halos")
  })

  test("plays on a click, one player at a time", async () => {
    const [halos, storm] = demos()
    await click(halos)
    expect(players()).toEqual([halos])
    expect(halos.shadowRoot.querySelector("a").hidden).toBe(true)
    await click(storm)
    expect(players()).toEqual([storm])
    expect(halos.shadowRoot.querySelector("a").hidden).toBe(false)
    expect(played).toEqual([`${DEMOS}/halos.json`, `${DEMOS}/storm.json`])
  })

  test("leaves a click asking for a new tab to the browser", async () => {
    const [halos] = demos()
    const event = new MouseEvent("click", { bubbles: true, cancelable: true, metaKey: true })
    halos.shadowRoot.querySelector("a").addEventListener("click", (e: Event) => {
      expect(e.defaultPrevented).toBe(false)
      e.preventDefault()
    })
    halos.shadowRoot.querySelector("a").dispatchEvent(event)
    expect(players()).toHaveLength(0)
  })
})
