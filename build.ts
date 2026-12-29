import { FileContents } from "@javarome/fileutil"
import { existsSync, readdirSync, renameSync, statSync, writeFileSync } from "node:fs"
import path from "node:path"
import { glob } from "glob"
import {
  BaseReplaceCommand,
  CLI,
  CMSGenerator,
  DescriptionReplaceCommand,
  IndexedReplacerFactory,
  PlaceReplacerFactory,
  RR0CaseMapping,
  RR0Mapping,
  UnitReplaceCommand,
  WitnessReplacerFactory
} from "@rr0/cms"
import {
  AngularExpressionReplaceCommand,
  ClassDomReplaceCommand,
  DomReplaceCommand,
  SsiEchoVarReplaceCommand,
  SsiIfReplaceCommand,
  SsiLastModifiedReplaceCommand,
  SsiSetVarReplaceCommand,
  StringEchoVarReplaceCommand
} from "ssg-api"
import { getRR0Options } from "./RR0Options"
import { rr0DefaultCopyright } from "./RR0DefaultCopyright"
import { type RR0DataType, RR0EventFactory, TypedDataFactory } from "@rr0/data"
import { DataCounts, DataCountsReplaceCommand } from "./DataCounts"
import { UpdatesSection } from "./UpdatesSection"
import { ChronologyCounts, ChronologyCountsReplaceCommand } from "./ChronologyCounts"
import { CodePresentationFactory } from "./CodePresentationFactory"
import { buildCodePresentation } from "./code/build"
import { ChromeDiagramRenderer } from "./DiagramRenderer"
import { DiagramReplacerFactory } from "./DiagramReplacerFactory"
import { TableHeadReplacerFactory } from "./TableHeadReplacerFactory"

interface CMSGeneratorArgs {
  /**
   * Configuration file
   */
  config?: string

  /**
   * If the search index must be regenerated or not.
   * For ex: "pages,sources"
   */
  reindex?: string[]

  /**
   * Comma-separated list of file patterns to parse as contents.
   */
  contents?: string[]

  /**
   * Comma-separated list of file patterns to copy to out dir.
   */
  copies?: string[]

  /**
   * Comma-separated list of file patterns to books to generate TOCs for.
   */
  books?: string

  /**
   * Force re-generation even if file has not changed.
   */
  force?: string

  /**
   * "false" to leave the home page's "Mises à jour" section as it is (not regenerated). Default: regenerated.
   */
  updates?: string
}

console.time("ssg")
let args = new CLI().getArgs<CMSGeneratorArgs>()
const configFile = args.config
if (configFile) {
  args = JSON.parse(FileContents.read(configFile).contents)
}
const normalizeListArg = (value: string | string[] | undefined): string[] | undefined =>
  value === undefined ? undefined : Array.isArray(value) ? value : [value]
args.contents = normalizeListArg(args.contents)
args.copies = normalizeListArg(args.copies)
args.reindex = normalizeListArg(args.reindex)
const cliContents = args.contents
console.debug("contents", cliContents)

const mandatoryRoots = ["index.html", "people/*.html", "science/crypto/ufo/enquete/dossier/*.html"]
const siteContentRoots = [
    "croyance/**/*.html",
    "index.html", "404.html", "googlebe03dcf00678bb7c.html", "Contact.html", "Copyright.html", "preambule.html", "FAQ.html", "Referencement.html",
    "time/**/*.html",
    "book/**/*.html",
    "droit/**/*.html",
    "org/**/*.html",
    "people/**/*.html",
    "place/**/*.html",
    "politique/**/*.html",
    "science/**/*.html",
    "tech/**/*.html",
    // Not udb/: that page has its own build (npm run build in udb/), which this one would overwrite.
    "js/**/*.html"
  ]
const contentRoots = (cliContents ? cliContents : siteContentRoots).concat(mandatoryRoots)
const copiesArg = args.copies
const copies = copiesArg ? copiesArg : [
  // Netlify reads _headers from the DEPLOYED directory, never from the clone — which is the whole
  // reason it is here rather than in netlify.toml. See the file's own header.
  "_headers",
  // The worker is served from the root so that its scope is the whole site; offline.html is what it
  // answers for a page never opened, copied as is (it is not a templated page).
  "sw.js", "offline.html",
  "favicon.ico", "manifest.json", "opensearch.xml", "apple-touch-icon.png", "apple-touch-icon_400x400.png", "screenshot1.jpg",
  "rr0.css", "map.css", "diagram.css", "print.css", "figure.css", "section.css", "table.css", "nav.css", "math.css",
  // Images must be copied independently of their HTML processing: ImageCommand only
  // registers images whose dimensions it computes itself, so images with explicit
  // dimensions would otherwise be absent from the generated site.
  "**/*.png", "**/*.jpg", "**/*.JPG", "**/*.jpeg", "**/*.JPEG", "**/*.gif", "**/*.webp", "!out/**/*",
  "**/*.cmmn", "**/*.bpmn",
  "tech/info/soft/reseau/protocole/index.js", "tech/info/soft/reseau/protocole/ports.json", "tech/info/soft/reseau/protocole/index.css",
  "politique/mouvement/ecologie/energie/thermique/nucleaire/fission/centrales.js", "politique/mouvement/ecologie/energie/thermique/nucleaire/fission/centrales.json",
  "tech/info/soft/data/doc/index.js", "tech/info/soft/data/doc/index.json", "tech/info/soft/data/doc/index.css",
  "people/index.js", "people/index.css", "people/witness/index.css",
  "search/SearchComponent.mjs", "search/InputSearchComponent.mjs", "search/index.json", "search/search.css",
  "source/index.css", "note/index.css",
  "link.css", "quote.css",
  // EVERY stylesheet, not just the site-wide ones listed above. A page may carry its own —
  // Jessup's Varo edition needs varo.css to tell its three annotators apart by colour, which is
  // the whole point of that transcription — and those never reached out/ at all, so varo.css has
  // been answering 404 on the live site and every one of those pages has been showing its
  // annotations in plain black.
  "**/*.css",
  "footer.css", "images/facebook.svg", "images/instagram.svg", "images/medium.svg", "images/youtube.svg", "images/X_logo.svg", "images/github.svg", "images/email.svg", "images/tiktok.svg", "images/bluesky.svg",
  "time/DualRangeComponent.mjs",
  "index/index.js", "lang/form.js", "lang/form.css", "lang/speech.js", "lang/speech.css",
  "croyance/divin/theisme/mono/livre/islam/coran/index.js",
  "time/1/9/7/7/Poher_Matrice/app/dist/**/*.*",
  "science/crypto/ufo/*.mjs", "science/crypto/ufo/*.js", "science/crypto/ufo/*.bin", "science/crypto/ufo/*.ogg", "science/crypto/ufo/*.wav", "science/crypto/ufo/enquete/dossier/**/sighting.json",
  "science/crypto/ufo/enquete/dossier/**/observer-*.json", "science/crypto/ufo/enquete/dossier/**/interpretation-*.json","science/crypto/ufo/enquete/dossier/**/case.json",
  // The annexes a recording keeps its frozen relief, imagery and map in, named relative to it.
  "science/crypto/ufo/enquete/dossier/**/*.zip", "science/crypto/ufo/enquete/dossier/**/*.decor.json",
  // The lighter surveys a recording is replayed with, and the annexes of a recording published under a demo's own name.
  "science/crypto/ufo/enquete/dossier/**/playback.*.json", "science/crypto/ufo/enquete/dossier/**/sky-test-*.json",
  // The interview files <rr0-interview> reads, beside the page that shows them.
  "**/interview*.json",
  "nav.js", "UpdatesBadge.mjs", "tag/**/*.mjs"
]
const outDir = "out"
const filesToCopy = async (patterns: string[]): Promise<string[]> => {
  const sourceFiles = await glob(patterns, {ignore: ["node_modules/**", "out/**"]})
  if (args.force === "true") {
    return sourceFiles
  }
  return sourceFiles.filter(sourceFile => {
    const outputFile = path.join(outDir, sourceFile)
    const outputDir = path.dirname(outputFile)
    const outputName = path.basename(outputFile)
    if (existsSync(outputDir)) {
      const outputNameWithDifferentCase = readdirSync(outputDir)
        .find(name => name !== outputName && name.toLowerCase() === outputName.toLowerCase())
      if (outputNameWithDifferentCase) {
        const incorrectlyCasedFile = path.join(outputDir, outputNameWithDifferentCase)
        const temporaryFile = `${outputFile}.case-fix`
        renameSync(incorrectlyCasedFile, temporaryFile)
        renameSync(temporaryFile, outputFile)
      }
    }
    return !existsSync(outputFile) || statSync(sourceFile).mtimeMs > statSync(outputFile).mtimeMs
  })
}
const googleMapsApiKey = process.env.GOOGLE_MAPS_API_KEY
if (!googleMapsApiKey) {
  throw Error("GOOGLE_MAPS_API_KEY is required")
}
const timeFormat: Intl.DateTimeFormatOptions = {
  year: "numeric",
  month: "long",
  day: "numeric",
  weekday: "long",
  hour: "2-digit",
  minute: "2-digit"
}

const directoryPages = [
  "people/index.html", "people/witness/index.html", "people/militaires.html", "people/scientifiques.html", "people/astronomes.html", "people/politicians.html", "people/dirigeants.html", "people/pilotes.html", "people/contactes.html", "people/ufologues.html", "tech/info/Personnes.html", "people/Contributeurs.html"
]
getRR0Options().then(async ({mail, dataOptions, siteBaseUrl, sourceRegistryFileName, directoryOptions}) => {
  await buildCodePresentation(outDir)
  // The home page's header menu: the pages changed on the last days.
  const updatesFragment = "updates.html"
  if (args.updates === "false") {
    console.log("UpdatesSection: skipped (--updates false), home page updates left as they were")
    if (!existsSync(updatesFragment)) {
      writeFileSync(updatesFragment, "")  // The home page includes it.
    }
  } else {
    await new UpdatesSection({
      fragmentFile: updatesFragment, includers: ["index.html"], outDir,
      contentRoots: siteContentRoots, excluded: ["time/1/9/7/7/Poher_Matrice/app/dist"],
      netlifySiteId: "89e010f5-aeca-4ea8-ba90-828553499998", netlifyToken: process.env.NETLIFY_PAT
    }).write()
  }
  const changedCopies = await filesToCopy(copies)
  const mappings: RR0CaseMapping<any>[] = [
    new RR0Mapping({read: ["fetch"], write: ["backup"]})
  ]
  const pageReplacers = [new BaseReplaceCommand("/"),
    new SsiEchoVarReplaceCommand("copyright", [rr0DefaultCopyright]),
    new ChronologyCountsReplaceCommand(ChronologyCounts.read()),
    new DataCountsReplaceCommand(DataCounts.read()),
    new StringEchoVarReplaceCommand(),
    new AngularExpressionReplaceCommand(),
    new SsiIfReplaceCommand(),
    new SsiSetVarReplaceCommand("title", (_match: string, ...args: any[]) => `<title>${args[0]}</title>`),
    new SsiSetVarReplaceCommand("url",
      (_match: string, ...args: any[]) => `<meta name="url" content="${args[0]}"/>`),
    new SsiLastModifiedReplaceCommand(timeFormat),
    new DescriptionReplaceCommand("UFO data for french-reading people", "abstract")
  ]
  const diagramRenderer = new ChromeDiagramRenderer()
  const contentsReplacers = [
    new DomReplaceCommand("code", new CodePresentationFactory()),
    new DomReplaceCommand("pre.mermaid", new DiagramReplacerFactory(diagramRenderer)),
    new DomReplaceCommand("table", new TableHeadReplacerFactory()),
    new ClassDomReplaceCommand(new PlaceReplacerFactory(), "place"),
    new ClassDomReplaceCommand(new WitnessReplacerFactory(), "temoin", "temoin1", "temoin2", "temoin3"),
    new ClassDomReplaceCommand(new IndexedReplacerFactory(), "indexed"),
    new UnitReplaceCommand()
  ]
  const generator = new CMSGenerator({
    contentRoots,
    copies: changedCopies,
    outDir,
    locale: "fr",
    googleMapsApiKey,
    mail,
    dataOptions,
    siteBaseUrl, timeFormat, directoryPages,
    // Netlify's plain format rather than netlify.toml, and written into the PUBLISHED directory.
    // netlify.toml is read from the clone before any build runs, so it would have to be committed —
    // a generated file, tracked, inviting the hand-edit that overwrites itself. This is build output
    // like everything else. The preamble holds what .htaccess cannot say; _headers is a copy.
    netlify: {format: "redirects", outputPath: "out/_redirects", preambleFile: "_redirects.head"},
    ufoCaseDirectoryFile: "science/crypto/ufo/enquete/dossier/index.html",
    ufoCasesExclusions: ["science/crypto/ufo/enquete/dossier/canular"], sourceRegistryFileName,
    directoryExcluded: ["people/Astronomers_fichiers", "people/witness", "people/author", "time/1/9/7/7/Poher_Matrice/app/dist"],
    directoryOptions,
    mappings: mappings,
    contentReplacers: [...pageReplacers, ...contentsReplacers]
  })
  // The index.json of an org/ directory states what it is about, which is not always an organization (see DataCounts).
  const dataFactories = generator.dataService.factories
  for (const type of ["place", "product", "project", "directory"]) {
    dataFactories.push(new TypedDataFactory(new RR0EventFactory(), type as RR0DataType, ["index"]))
  }
  try {
    await generator.generate(args)
  } finally {
    await diagramRenderer.close()
  }
})
