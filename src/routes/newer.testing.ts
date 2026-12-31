/**
 * The console drawn from the contract's own example answers, with one word of a
 * closed set at a time replaced by one this console was not built with.
 */
import { cleanup, render } from "@testing-library/svelte";
import {
  READS,
  type ByKind,
  type Kind,
  type ReadName,
  type Sending,
} from "@lemonfiber/sdk-ts";
import { EXAMPLES, NEWER } from "@lemonfiber/sdk-ts/examples";
import { tick } from "svelte";
import type { Newer } from "../newer.testing";
import Console from "./Console.svelte";
import { framed, saying, settle } from "./Console.testing";
import { here, key } from "./served";
import * as m from "../paraglide/messages.js";

/** One page, as it was drawn. */
export interface Drawn {
  /** Everything it said. */
  readonly text: string;
  /** Every kind it asked for that the contract gives an example of. */
  readonly kinds: readonly string[];
}

/** What every credential's standing reads as where no word for it is known. */
export function everyStandingNewer(): Newer {
  const able = EXAMPLES["capabilities"]?.answer
    .data as ByKind["capabilities"]["data"];
  const capabilities = Object.keys(able.capabilities).map((path) => [
    path,
    NEWER,
  ]);
  return {
    kind: "capabilities",
    data: { ...able, capabilities: Object.fromEntries(capabilities) },
  };
}

/** The kind the read served at `path` answers with, of those the contract gives an example of. */
function kindAt(path: string): string | undefined {
  const names = Object.keys(READS) as readonly ReadName[];
  const name = names.find((one) => READS[one].path === path);
  return name === undefined
    ? undefined
    : READS[name].kinds.find((kind) => kind !== "job" && kind in EXAMPLES);
}

/** The page at `place`, drawn from the examples with `newer` in place of one. */
export async function drawnAt(place: string, newer?: Newer): Promise<Drawn> {
  globalThis.history.replaceState(undefined, "", place);
  const kinds = new Set<string>(["dashboard"]);
  const dataOf = (kind: string): unknown =>
    newer?.kind === kind ? newer.data : EXAMPLES[kind]?.answer.data;
  const sending: Sending = (url) => {
    const kind = kindAt(new URL(url).pathname);
    if (kind !== undefined) kinds.add(kind);
    const answer = kind === undefined ? undefined : EXAMPLES[kind]?.answer;
    const said =
      answer === undefined || kind === undefined
        ? ""
        : JSON.stringify({ ...answer, data: dataOf(kind) });
    return Promise.resolve({
      ok: said !== "",
      status: said === "" ? 404 : 200,
      text: () => Promise.resolve(said),
    });
  };
  const { container } = render(Console, {
    reaching: {
      at: here,
      token: key,
      sending,
      fetching: saying([
        framed(
          "dashboard" satisfies Kind,
          dataOf("dashboard") as ByKind["dashboard"]["data"],
        ),
      ]),
    },
    onrefused: () => undefined,
    pausing: () => new Promise(() => undefined),
  });
  for (let turn = 0; turn < 6; turn += 1) await settle();
  for (const button of container.querySelectorAll("button")) {
    if (button.textContent.includes(m.action_show_all({ count: "" }).trim())) {
      button.click();
    }
  }
  await tick();
  const text = container.textContent.replaceAll(/\s+/g, " ");
  cleanup();
  return { text, kinds: [...kinds] };
}
