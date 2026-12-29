import { describe, expect, it } from "vitest";

/** Every message in English, by key. */
const messages: Readonly<Record<string, string>> = Object.assign(
  {},
  ...Object.values(
    import.meta.glob<Record<string, string>>("../messages/en/*.json", {
      eager: true,
      import: "default",
    }),
  ),
);

/** Every source file a message is spoken from, by its path. */
const sources = Object.entries(
  import.meta.glob<string>(
    [
      "./{lib,routes,components}/**/*.{ts,svelte}",
      "!**/*.{test,stories,testing}.ts",
    ],
    { eager: true, import: "default", query: "?raw" },
  ),
);

/** Each place in a message that a command, a path or a program of the stack's stands in. */
const PLACES = [
  "at",
  "by_hand",
  "command",
  "file",
  "now",
  "parts",
  "path",
  "paths",
  "program",
  "rotate",
  "runs",
  "was",
];

/** Messages whose place of such a name holds something else: a port, a value or a word. */
const ELSE = new Set([
  "boot_port",
  "came_paused_moved",
  "came_paused_now",
  "left_command",
  "values_move",
  "values_move_cleared",
  "work_unanswered",
]);

/** The places of `key` that hold a command, a path or a program. */
const placesOf = (key: string): readonly string[] =>
  ELSE.has(key)
    ? []
    : PLACES.filter((place) => (messages[key] ?? "").includes(`{${place}}`));

/** What stands between the parenthesis opened before `from` and the one closing it. */
function argumentOf(source: string, from: number): string {
  let depth = 1;
  let at = from;
  while (depth > 0 && at < source.length) {
    if (source[at] === "(") depth += 1;
    if (source[at] === ")") depth -= 1;
    at += 1;
  }
  return source.slice(from, at - 1);
}

/** What sets a text apart letter for letter, directly or by what it calls. */
const APART = String.raw`(?:verbatim|typed|relocatedWords)\(`;

/** Whether `place` is set apart in what a call hands its message, or where that is made. */
function isApart(source: string, handed: string, place: string): boolean {
  const inPlace = new RegExp(String.raw`\b${place}:[^,}]*?${APART}`, "u");
  if (inPlace.test(handed) || handed.startsWith("relocatedWords(")) return true;
  const made = /^\{\s*\.\.\.(\w+)|^(\w+)$/u.exec(handed.trim());
  const name = made?.[1] ?? made?.[2] ?? place;
  const from = source.search(new RegExp(String.raw`\bconst ${name} =`, "u"));
  if (from < 0) return false;
  const upTo = source.slice(from, source.indexOf(";", from));
  return name === place
    ? new RegExp(APART, "u").test(upTo)
    : inPlace.test(upTo);
}

/** Every place of every message spoken in `source` that is not set apart. */
function loose(source: string): readonly string[] {
  return [...source.matchAll(/\bm\.(\w+)\(/gu)].flatMap((call) => {
    const key = call[1] ?? "";
    const handed = argumentOf(source, call.index + call[0].length);
    return placesOf(key)
      .filter((place) => !isApart(source, handed, place))
      .map((place) => `${key}: ${place}`);
  });
}

describe("a command, a path or a program in a sentence", () => {
  it("is set apart letter for letter everywhere one is spoken", () => {
    const found = sources.flatMap(([path, source]) =>
      loose(source).map((one) => `${path} ${one}`),
    );
    expect(found).toStrictEqual([]);
  });

  it("is looked for in every message that has a place for one", () => {
    const spoken = new Set(
      sources.flatMap(([, source]) =>
        [...source.matchAll(/\bm\.(\w+)\(/gu)].map(([, key]) => key ?? ""),
      ),
    );
    const looked = [...spoken].filter((key) => placesOf(key).length > 0);
    expect(looked.length).toBeGreaterThan(50);
    expect(loose("m.came_edited({ path: edit.path })")).toStrictEqual([
      "came_edited: path",
    ]);
  });
});
