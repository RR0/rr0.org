import { rr0DefaultCopyright } from "./RR0DefaultCopyright.js"
import { rr0TestUtil } from "./test/RR0TestUtil.js"
import { SsiEchoVarReplaceCommand } from "ssg-api"
import { describe, expect, test } from "vitest"

describe("CopyrightReplaceCommand", () => {

  test("default copyright with no handler", async () => {
    const command = new SsiEchoVarReplaceCommand("copyright", [])
    const context = rr0TestUtil.newHtmlContext("time/1/9/5/4/index.html",
      `This is published by <!--#echo var="copyright" -->!`)
    context.file.meta.copyright = undefined
    await command.execute(context)
    expect(context.file.meta.copyright).toBeUndefined()
    expect(context.file.contents).toBe(`<html><head></head><body>This is published by <!--#echo var="copyright" -->!</body></html>`)
  })

  test("default copyright with handler", async () => {
    const command = new SsiEchoVarReplaceCommand("copyright", [rr0DefaultCopyright])
    const context = rr0TestUtil.newHtmlContext("time/1/9/5/4/index.html",
      `This is published by <!--#echo var="copyright" -->!`)
    context.file.meta.copyright = undefined
    await command.execute(context)
    expect(context.file.meta.copyright).toBeUndefined()
    expect(context.file.contents).toBe(`<html><head></head><body>This is published by <a href="/GFDL.html">RR0</a>!</body></html>`)
  })

  test("copyright with default handler", async () => {
    const command = new SsiEchoVarReplaceCommand("copyright", [rr0DefaultCopyright])
    const context = rr0TestUtil.newHtmlContext("time/1/9/5/4/10/index.html",
      `This is published by <!--#echo var="copyright" -->!`)
    context.file.meta.copyright = "Some editor"
    await command.execute(context)
    expect(context.file.meta.copyright).toBe("Some editor")
    expect(context.file.contents).toBe("<html><head></head><body>This is published by Some editor!</body></html>")
  })

  test("author holds the copyright when no publisher is known", async () => {
    const command = new SsiEchoVarReplaceCommand("copyright", [rr0DefaultCopyright])
    const context = rr0TestUtil.newHtmlContext("time/1/9/5/4/index.html",
      `This is published by <!--#echo var="copyright" -->!`)
    context.file.meta.copyright = undefined
    context.file.meta.author = ["Wendy Connors", "Michael Hall"]
    await command.execute(context)
    expect(context.file.contents).toBe(`<html><head></head><body>This is published by Wendy Connors &amp; Michael Hall!</body></html>`)
  })

  test("RR0 holds the copyright of its own author", async () => {
    const command = new SsiEchoVarReplaceCommand("copyright", [rr0DefaultCopyright])
    const context = rr0TestUtil.newHtmlContext("time/1/9/5/4/index.html",
      `This is published by <!--#echo var="copyright" -->!`)
    context.file.meta.copyright = undefined
    context.file.meta.author = ["Jérôme Beau"]
    await command.execute(context)
    expect(context.file.contents).toBe(`<html><head></head><body>This is published by <a href="/GFDL.html">RR0</a>!</body></html>`)
  })
})
