import { HtmlSsgContext, StringContextHandler } from "ssg-api"

/**
 * The author whose pages are published by RR0 itself.
 */
const rr0Author = "Jérôme Beau"

/**
 * What the footer displays as copyright: the page's `copyright` meta (publication, publisher…) if any, else its
 * author(s), so that RR0 never claims the text of someone else. RR0 is only the default of its own pages.
 */
export const rr0DefaultCopyright: StringContextHandler = (context: HtmlSsgContext): string | undefined => {
  const { copyright, author } = context.file.meta
  if (copyright) {
    return copyright
  }
  const authors = author || []
  return authors.length > 0 && !authors.includes(rr0Author) ? authors.join(" & ") : `<a href="/GFDL.html">RR0</a>`
}
