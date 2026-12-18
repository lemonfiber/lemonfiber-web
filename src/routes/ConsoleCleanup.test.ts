import { render, screen, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import type { Fetching } from "@lemonfiber/sdk-ts";
import { describe, expect, it, vi } from "vitest";
import Console from "./Console.svelte";
import {
  enveloped,
  fresh,
  here,
  key,
  stack,
  times,
  type Asked,
  type Says,
} from "./served";
import { awaiting, drawn } from "../api/cleanups";
import { bytes } from "../lib/figures";
import * as m from "../paraglide/messages.js";

/** Where the disk screen reads cleanup. */
const cleanup = "/api/cleanup";

/** The stream is never opened in these, so nothing needs to answer it. */
const silent: Fetching = () =>
  Promise.resolve({ ok: false, status: 500, body: null });

/** The disk screen, against a stack whose cleanup answers as told. */
function cleaning(
  asked: Asked,
  acting: Partial<Record<string, readonly Says[]>>,
): void {
  globalThis.history.replaceState(undefined, "", "/storage");
  const sending = stack(
    {
      acting,
      becoming: [],
      reading: {
        [cleanup]: { status: 200, body: enveloped("cleanup", awaiting) },
      },
    },
    asked,
  );
  render(Console, {
    reaching: { at: here, token: key, sending, fetching: silent },
    onrefused: vi.fn(),
    pausing: () => Promise.resolve(),
  });
}

const yes = m.action_cleanup_apply({ size: bytes(drawn.reclaims) });

describe("applying a cleanup plan, from the disk screen", () => {
  it("sends the id of the plan read with the yes", async () => {
    const sent = fresh();
    cleaning(sent, {
      "cleanup-apply": [{ status: 200, body: enveloped("cleanup", awaiting) }],
    });

    await userEvent.click(await screen.findByRole("button", { name: yes }));

    expect(sent.posted).toStrictEqual([
      {
        at: "/api/actions/cleanup-apply",
        body: JSON.stringify({ id: drawn.id }),
      },
    ]);
  });

  // A plan that no longer matches the library is refused, in lemonfiber's own
  // sentence, and the plan as it now stands is read again rather than applied.
  it("reads the plan again once a yes is refused because it changed", async () => {
    const sent = fresh();
    const moved = "The plan no longer matches what the library holds.";
    cleaning(sent, { "cleanup-apply": [{ status: 409, body: moved }] });

    await userEvent.click(await screen.findByRole("button", { name: yes }));

    const asked = screen.getByRole("status", { name: m.cleanup_asked() });
    expect(await within(asked).findByText(moved)).toBeInTheDocument();
    await vi.waitFor(() => {
      expect(times(sent, cleanup)).toBe(2);
    });
  });
});
