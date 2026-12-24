import { build } from "esbuild"

/** Bundle locally, including separate, lazily loaded language parsers. Never clears out/. */
export async function buildCodePresentation(outDir = "out") {
  await build({
    entryPoints: ["code/code.js"],
    outdir: `${outDir}/code`,
    bundle: true,
    splitting: true,
    format: "esm",
    target: "es2022",
    minify: true,
    legalComments: "linked",
    chunkNames: "chunks/[name]-[hash]"
  })
}
