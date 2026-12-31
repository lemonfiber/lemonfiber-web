import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

/** Node's file writing, which the console's own types do not describe. */
interface Writing {
  readonly writeFile: (path: string, text: string) => Promise<void>;
  readonly rm: (path: string, options: { force: boolean }) => Promise<void>;
}

/** Where Node keeps it. */
const WRITING = "node:fs/promises";

/**
 * A file under `src`, which the lint config and the TypeScript project both
 * take in, by its path from the repository the suite runs in.
 */
const planted = "src/lib/planted-by-lint-test.ts";

/**
 * Every finding of the wire rules on this code, by rule, written to a file
 * under `src` for as long as it is linted.
 */
async function wireFindings(code: string): Promise<readonly string[]> {
  const { writeFile, rm } = (await import(
    /* @vite-ignore */ WRITING
  )) as Writing;
  await writeFile(planted, code);
  try {
    const [result] = await new ESLint().lintFiles([planted]);
    const messages = result?.messages ?? [];
    expect(messages.filter((one) => one.fatal === true)).toStrictEqual([]);
    return messages
      .flatMap((one) => (one.ruleId?.startsWith("wire/") ? [one.ruleId] : []))
      .sort();
  } finally {
    await rm(planted, { force: true });
  }
}

/**
 * A set the contract keeps closed: the tag picking a variant of an object union,
 * which the SDK does not widen with `Unlisted` and a newer stack can still
 * add a word to.
 */
const header = `import type { Wanted } from "@lemonfiber/sdk-ts/contract";\n`;

describe("the lint rules that keep a word the stack sends from going blank", () => {
  it("refuse a switch with no default, and a table looked up by such a word that cannot miss", async () => {
    const findings = await wireFindings(`${header}
export function what(wanted: Wanted): string {
  switch (wanted.kind) {
    case "setting":
      return "a setting";
    case "secret":
      return "a secret";
    case "service":
      return "a service";
    case "beside":
      return "a service beside";
  }
}

const WORDS: Readonly<Record<Wanted["kind"], string>> = {
  setting: "a setting",
  secret: "a secret",
  service: "a service",
  beside: "a service beside",
};

export const wordOf = (wanted: Wanted): string => WORDS[wanted.kind];
`);
    expect(findings).toStrictEqual([
      "wire/lookup-may-miss",
      "wire/switch-has-default",
    ]);
  }, 120_000);

  it("refuse a sentence chosen by asking about one word, and take one chosen by anything else", async () => {
    const said = (test: string): string => `${header}
import * as m from "../paraglide/messages.js";

export const said = (wanted: Wanted, ours: "a" | "b"): string =>
  ${test} ? m.state_known() : m.state_quiet();
`;
    for (const refused of [
      'wanted.kind === "secret"',
      '"secret" !== wanted.kind',
    ]) {
      expect(await wireFindings(said(refused))).toStrictEqual([
        "wire/choice-says-both",
      ]);
    }
    for (const taken of ['ours === "a"', "wanted.kind.length > 6"]) {
      expect(await wireFindings(said(taken))).toStrictEqual([]);
    }
  }, 240_000);

  it("take a switch with a default, and a table that can miss", async () => {
    const findings = await wireFindings(`${header}
export function what(wanted: Wanted): string {
  switch (wanted.kind) {
    case "setting":
      return "a setting";
    case "secret":
      return "a secret";
    case "service":
      return "a service";
    case "beside":
      return "a service beside";
    default:
      return "something";
  }
}

const WORDS: Readonly<Partial<Record<Wanted["kind"], string>>> = {
  setting: "a setting",
  secret: "a secret",
  service: "a service",
  beside: "a service beside",
};

export const wordOf = (wanted: Wanted): string =>
  WORDS[wanted.kind] ?? "something";
`);
    expect(findings).toStrictEqual([]);
  }, 120_000);
});
