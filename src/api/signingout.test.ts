import type { Sending } from "@lemonfiber/sdk-ts";
import { describe, expect, it, vi } from "vitest";
import { enveloped } from "./bodies";
import { signedOut } from "./signingout";

const key = ["a", "session", "secret"].join("-");
const here = "http://127.0.0.1:7777";
const elsewhere = ["http:", "", "example.test"].join("/");

const answering = (body: string): Sending =>
  vi.fn(() =>
    Promise.resolve({
      ok: true,
      status: 200,
      text: () => Promise.resolve(body),
    }),
  );

const reaching = (sending: Sending, at = here) => ({
  at,
  token: key,
  sending,
  fetching: () => Promise.reject(new Error("nothing there")),
});

describe("signedOut", () => {
  it.each([true, false])(
    "asks to end the session it carries, and gives back whether one was (%s)",
    async (ended) => {
      const sending = answering(enveloped("signed-out", { ended }));

      const got = await signedOut(reaching(sending));

      expect(got).toEqual({ ok: true, value: { ended } });
      expect(sending).toHaveBeenCalledWith(
        `${here}/api/session`,
        expect.objectContaining({ method: "DELETE" }),
      );
    },
  );

  it("refuses an address that is not on this machine, and asks nothing", async () => {
    const sending = answering(enveloped("signed-out", { ended: true }));

    const got = await signedOut(reaching(sending, elsewhere));

    expect(got).toMatchObject({
      ok: false,
      problem: { kind: "configuration" },
    });
    expect(sending).not.toHaveBeenCalled();
  });

  it("says nothing answered where nothing does", async () => {
    const got = await signedOut(
      reaching(() => Promise.reject(new TypeError("Failed to fetch"))),
    );

    expect(got.ok).toBe(false);
  });
});
