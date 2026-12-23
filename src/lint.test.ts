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
 * Every finding of the two wire rules on this code, by rule, written to a file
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

const header = `import type { GrantOwner } from "@lemonfiber/sdk-ts/contract";\n`;

describe("the lint rules that keep a word the stack sends from going blank", () => {
  it("refuse a switch with no default, and a table looked up by such a word that cannot miss", async () => {
    const findings = await wireFindings(`${header}
export function whose(owner: GrantOwner): string {
  switch (owner) {
    case "operator":
      return "yours";
    case "service":
      return "a service's";
  }
}

const WORDS: Readonly<Record<GrantOwner, string>> = {
  operator: "yours",
  service: "a service's",
};

export const wordOf = (owner: GrantOwner): string => WORDS[owner];
`);
    expect(findings).toStrictEqual([
      "wire/lookup-may-miss",
      "wire/switch-has-default",
    ]);
  }, 120_000);

  it("take a switch with a default, and a table that can miss", async () => {
    const findings = await wireFindings(`${header}
export function whose(owner: GrantOwner): string {
  switch (owner) {
    case "operator":
      return "yours";
    case "service":
      return "a service's";
    default:
      return "someone";
  }
}

const WORDS: Readonly<Partial<Record<GrantOwner, string>>> = {
  operator: "yours",
  service: "a service's",
};

export const wordOf = (owner: GrantOwner): string => WORDS[owner] ?? "someone";
`);
    expect(findings).toStrictEqual([]);
  }, 120_000);
});
