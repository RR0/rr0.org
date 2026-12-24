# AGENTS.md

This file provides guidance to Codex (Codex.ai/code) when working with code in this repository.

## Project Overview

RR0 is both a **software project** (TypeScript/JS packages published on npm) and a **documentary project** (HTML content
pages): together they form a French-language encyclopaedic website on topics of interest — fringe subjects (ufology,
paranormal) and scientific ones (physics, astrophysics, philosophy of science). The editorial stance is strictly
objective and factual; no opinion is expressed without verifiable sourcing.

The repository contains both **content** (HTML pages as semantic data) and **build tooling** (TypeScript) backed by a
custom Static Site Generator (SSG).

### Typical update workflow

1. Edit one or more HTML content pages.
2. Regenerate the site: `npm run build`
3. Publish: `npm run deploy`

Content authors focus only on semantic content. All navigation, layout, links, and index pages are produced
automatically during `npm run build`.

## Commands

```bash
# Install dependencies
npm install

# Build the site (outputs to out/)
GOOGLE_MAPS_API_KEY=<key> npm run build

# Build and rebuild search/source indexes
GOOGLE_MAPS_API_KEY=<key> npm run build -- --reindex search,sources

# Run all tests
npm test

# Run a single test (edit test-one in package.json first)
npm run test-one

# Deploy to Netlify
npm run deploy
```

**Règle d’or du build** — ne jamais exécuter `npm run rebuild` et ne jamais supprimer `out/`. Toujours utiliser
`npm run build`, y compris pour forcer ou cibler une régénération.

Pour les builds nécessitant davantage de pile Node, charger le fichier `.env` situé à la racine de ce dépôt. Ne jamais
afficher ni recopier ses valeurs dans les sorties ou les fichiers suivis.

`GOOGLE_MAPS_API_KEY` is required to run `build`. Build args can also be passed via `--config build.json`.

## Architecture

### Data-centric design

HTML pages **are** the data. They contain semantic markup only — no presentation logic. The SSG reads those pages,
replaces semantic tags with fully rendered HTML, and writes the result to `out/`.

Display is driven by parsing semantic tags/classes/attributes, and rendering is **contextual**: a `<time>` tag inherits
the surrounding date context set by previous tags on the same page.

### SSG pipeline (`build.ts` → `@rr0/cms` → `ssg-api`)

Steps executed in order:

1. **Include step** — inlines headers/footers (SSI-style)
2. **Directory steps** — generates index pages for UFO cases and people
3. **Content step** — runs replacers over every content page
4. **Books directory** — generates book TOCs
5. **Search index rebuild** — writes `search/index.json`
6. **Sources index rebuild** — writes `source/index.json`
7. **Copy step** — copies CSS, JS, assets to `out/`

### Content replacers

During the content step, special tags are transformed:

- **`<time datetime="...">` / `<time>`** — renders full human-readable dates (day of week, locale) with links to time
  pages. Supports ISO 8601 intervals (`1952-07-01/03`, `1947/2026`) and durations (`P1D`, `P15M`). Sets a contextual
  date so subsequent relative `<time>` tags resolve correctly. **All date ranges in text must use `<time>` with `/`
  separator** — never write `1947-2026` as plain text.
- **`<span class="place">City (Country)</span>`** — adds a click-to-map link via Google Maps Geocoding API.
- **`<span class="people">First Last</span>`** — links to the person's bio page under `/people/`. Auto-renders
  subsequent mentions of the same last name.
- **`<a class="source" href="https://...">label</a>`** — external source citation.
- **`<a class="source" href="/internal/page.html"></a>`** — internal source (empty link body; rendered automatically
  from the target page metadata).
- **`<pre><code class="language-js">…</code></pre>`** — CodeMirror blocks, read-only by default, with syntax
  highlighting and copying. Escape HTML in examples. `data-editable="true"` on `<code>` or `<pre>` enables local
  editing. Inline `<code>` stays inline. The build adds local editor assets only to pages containing blocks.
- **`<span class="temoin*">`** — witness rendering.
- **`<span class="indexed">`** — indexed item rendering.
- Units — SI unit expressions.

### Content authoring conventions

These rules apply when writing or editing any HTML content page:

**Chronological order** — arrange factual developments from oldest to newest throughout RR0 texts. Date a later
statement, publication or retrospective claim by when it was made, and place it accordingly, even when it refers to an
earlier event.

Directory-specific authoring rules live in nested `AGENTS.md` files and apply in addition to this file. In particular,
biographies under `people/` follow [`people/AGENTS.md`](people/AGENTS.md). Add further nested instruction files when a
content domain develops conventions that do not apply to the rest of the repository.

**Abbreviations and acronyms** — always use `<abbr>`:

```html
<abbr title="Federal Bureau of Investigation">FBI</abbr>
```

Prefer the abbreviated form over the full name in running text. If a dedicated page exists for the organisation or
concept, link the abbreviation to it:

```html
<a href="/org/us/ic/fbi"><abbr title="Federal Bureau of Investigation">FBI</abbr></a>
```

**Never write the expansion in the surrounding text when `<abbr title="...">` is already present** — the `title`
attribute is the expansion. Writing both is redundant and forbidden:

```html
<!-- WRONG -->
<abbr title="Federal Bureau of Investigation">FBI</abbr> (Federal Bureau of Investigation)
<!-- CORRECT -->
<abbr title="Federal Bureau of Investigation">FBI</abbr>
```

**Foreign-language terms** — any word, phrase, or passage that is not French must be wrapped in `<i lang="...">`:

```html
<i lang="en">close encounter</i>
```

**Ordinal abbreviations** — write French ordinal abbreviations as plain text, never with HTML superscript markup. Prefer
the concise forms used by RR0, notably `2de` rather than `2nde`:

```html
<!-- WRONG -->
2<sup>nde</sup> Guerre mondiale
<!-- CORRECT -->
2de Guerre mondiale
```

**Hyperlinks** — if a term, concept, person, place, or organisation mentioned in the text has a dedicated RR0 page, it
must always be linked. Before leaving one of these entities as plain text, search the repository for a matching page; do
not assume that none exists. Use the semantic people markup described below for people and regular internal links for
places, organisations and concepts.

**Fields of study** — always treat a discipline or field of study (for example physics, astronomy, psychology or
philosophy) as a linkable entity. Search for and link its RR0 page at each meaningful occurrence, including qualified
forms such as theoretical physics or quantum physics. Do not substitute a merely adjacent topic when no dedicated page
exists; leave the term unlinked until an appropriate page is created.

**Mutual references** — whenever adding an internal link that expresses a factual relationship between two RR0 entities,
make the relationship discoverable from both pages. Add a concise, sourced reciprocal reference on the target page when
it does not already contain one. The reciprocal mention must follow the same semantic-linking rules; for example, an
organisation page that mentions a biographical relationship uses `<span class="people">` to refer back to the person. A
reciprocal reference must fit the target page's scope naturally and record a substantive relationship. Do not insert an
isolated person into a broad overview or general classification merely to create a backlink. Prefer a more specific page
where the person's contribution was significant; if none exists, omit the reciprocal addition and, when it would fill a
real documentary gap, propose creating the appropriate page. A backlink is also unnecessary when the target already
documents the relationship or when the original link is merely navigational or classificatory rather than factual.

**Place references** — wrap geographical place names in `<span class="place">...</span>`, including
countries, cities and regions. Preserve an existing internal link inside the span when one exists. Use an
unambiguous place name for geocoding; source titles and quotations retain their original wording.

**People references** — always reference a person with `<span class="people">First Last</span>` rather than a manual
link to their biography. The people replacer resolves the biography directory automatically. When the visible text does
not match the canonical name used by the directory, provide that name in `title`:

```html
<span class="people" title="Robert Oppenheimer">Oppenheimer</span>
```

For a compound surname with a particle, attach the particle to the surname token in `title` so the people replacer
resolves the correct directory. Keep normal spacing in the visible text:

```html
<span class="people" title="Louis DeBroglie">Louis de Broglie</span>
```

**Sources** — every claim must be supported by a source. Use `<a class="source">` for citations (see replacers above).

**Immutable original documents** — articles and documents often exist in both their original language and a French
translation, e.g.:

- `article/index.html` — original (immutable)
- `article/index_fr.html` — French translation

Never modify the original to reflect new information. If a clarification or update is necessary, add a note using
`<span class="note">content</span>`, which is the only acceptable augmentation of immutable documents.

### Directory structure for content

| Path                                             | Content                                                         |
|:-------------------------------------------------|:----------------------------------------------------------------|
| `time/[d1]/[d2]/[d3]/[d4]/[MM]/[DD]/index.html`  | Chronological facts (year digits split per directory level)     |
| `people/[A-Z]/[LastNameFirstName]/index.html`    | Biographies indexed by last name initial                        |
| `science/crypto/ufo/enquete/dossier/[CaseName]/` | UFO case studies                                                |
| `org/`                                           | Organizations (countries, companies, agencies)                  |
| `place/`                                         | Geographical places                                             |
| `croyance/`                                      | Religion, belief systems, conspiracy theories                   |
| `tech/`                                          | Technology topics                                               |
| `source/`                                        | Source citation styles; `index.json` caches source metadata     |
| `search/`                                        | Search component; `index.json` is the generated full-text index |

### Key packages

- **`@rr0/cms`** — CMS-layer: `CMSGenerator`, all replacer factories, `RR0Context`, `HtmlRR0Context`, time/org/people
  services
- **`@rr0/data`** — Data factories: `PeopleFactory`, `CaseFactory`, `EventDataFactory`, `AllDataService`
- **`ssg-api`** — Core SSG framework providing `SsgContext`, `FileContents`, SSI replace commands
- **`vitest`** — Test runner (`npm test`); `*.test.ts` files import `describe`/`test`/`expect` from `vitest`
- **`tsx`** — Runs TypeScript files directly (build, import scripts)

### Testing

Test utility `test/RR0TestUtil.ts` (an extension of `CMSTestUtil` from `@rr0/cms/test`, rooted at the repository) provides `rr0TestUtil.newHtmlContext(filePath, htmlString)` to create a full
`HtmlRR0Context` for unit tests. Test files sit next to the code they test (`*.test.ts` / `*.test.js`).

To run a specific test, update the `test-one` script path in `package.json`, then run `npm run test-one`.

### Build configuration

`build.json` at root sets default CLI args (currently `reindex: ["search", "sources"]`). Can be overridden per-run via
CLI flags:

```bash
npm run build -- --contents "time/**/*.html" --force true
```

### Deployment

Site is hosted on Netlify, and its configuration is BUILD OUTPUT, not a tracked file. `out/_redirects` is generated from `.htaccess` (plus `_redirects.head`, which holds what Apache cannot say: the ufoathome.org redirects, with their status and force). `out/_headers` is a copy of `_headers` and carries the sitewide CORS rule. Netlify reads both from the DEPLOYED directory, so neither has to be committed — unlike `netlify.toml`, which it reads from the clone before any build runs, and which this site no longer has. The publish directory and build command live in the Netlify project settings.
Deploy with `npm run deploy` (calls `netlify deploy --prod --dir out`).
