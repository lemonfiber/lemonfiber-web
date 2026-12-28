/**
 * What the browser fetches before a person sees their first page, held to a
 * limit as the app is built.
 *
 * A first page is the entry with everything it imports, and one of the screens
 * the entry loads by itself: the console, or a household member's own. What a
 * screen loads later, as the video player does, is no part of it. Scripts and
 * styles are counted as they travel compressed.
 */
import { gzipSync } from "node:zlib";

/** The most a first page may weigh, compressed: 250 kB. */
const LIMIT = 250_000;

/** Every file fetched with the chunk `name`: itself, what it imports, and their styles. */
function fetched(bundle, name, seen = new Set()) {
  if (seen.has(name)) return seen;
  seen.add(name);
  const chunk = bundle[name];
  if (chunk?.type !== "chunk") return seen;
  for (const style of chunk.viteMetadata?.importedCss ?? []) seen.add(style);
  for (const next of chunk.imports) fetched(bundle, next, seen);
  return seen;
}

/** Each first page of `bundle` with what it weighs, by the screen it opens. */
export function firstPages(bundle, entry) {
  const always = fetched(bundle, entry.fileName);
  const screens = new Set(
    [...always].flatMap((name) => bundle[name]?.dynamicImports ?? []),
  );
  const weigh = (names) =>
    [...names].reduce((sum, name) => {
      const file = bundle[name];
      return sum + gzipSync(file?.code ?? file?.source ?? "").length;
    }, 0);
  return [
    { page: entry.fileName, weight: weigh(always) },
    ...[...screens].map((screen) => ({
      page: screen,
      weight: weigh(fetched(bundle, screen, new Set(always))),
    })),
  ];
}

/** The plugin that refuses to build an app whose first page is over the limit. */
export function weighed(limit = LIMIT) {
  return {
    name: "first-page-weight",
    apply: "build",
    generateBundle: {
      order: "post",
      handler(_options, bundle) {
        const entry = Object.values(bundle).find(
          (one) =>
            one.type === "chunk" &&
            one.isEntry &&
            one.facadeModuleId?.endsWith("/index.html"),
        );
        if (entry === undefined) return;
        const over = firstPages(bundle, entry).filter(
          ({ weight }) => weight > limit,
        );
        if (over.length === 0) return;
        const said = over.map(
          ({ page, weight }) => `${page} at ${String(weight)} bytes`,
        );
        this.error(
          `a first page weighs over ${String(limit)} bytes compressed: ${said.join(", ")}. Load what it does not draw at once with import().`,
        );
      },
    },
  };
}
