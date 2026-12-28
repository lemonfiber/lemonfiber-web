import { beforeEach, describe, expect, it, vi } from "vitest";
import type * as Redeeming from "../api/redeeming";
import type { Redeemed } from "../api/redeeming";
import type { Work } from "../lib/work";
import { errands, keptOf, UNANSWERED } from "./errands";

const { acting, redeeming } = vi.hoisted(() => ({
  acting: vi.fn(),
  redeeming: vi.fn(),
}));

vi.mock("../api/acting", () => ({ acting }));
vi.mock("../api/redeeming", async (whole) => ({
  ...(await whole<typeof Redeeming>()),
  redeeming,
}));

const silent: Redeemed = { at: "unanswered", said: "Nothing answered." };
const running: Redeemed = { at: "running" };
const stopped: Redeemed = { at: "stopped", said: "Another act holds it." };

/** One credential changed and followed, over what each asking comes back with. */
function followed(answers: readonly Redeemed[]): Promise<Work> {
  let records: readonly Work[] = [];
  acting.mockResolvedValue({ at: "started", job: "7d2a" });
  answers.forEach((one) => redeeming.mockResolvedValueOnce(one));
  return new Promise((settled) => {
    void errands({
      reaching: () => ({
        at: "http://127.0.0.1:4319",
        token: "",
        sending: vi.fn(),
        fetching: vi.fn(),
      }),
      pausing: () => () => Promise.resolve(),
      onrefused: vi.fn(),
      here: () => true,
      records: () => records,
      keep: (work) => {
        records = work;
      },
      busy: vi.fn(),
      settled,
    })("config-set", false, { key: "SONARR_API_KEY", confirm: true });
  });
}

describe("following work to what it came to", () => {
  beforeEach(() => {
    redeeming.mockReset();
  });

  it("goes on through askings nothing answered, however many in all", async () => {
    const short = Array.from({ length: UNANSWERED - 1 }, () => silent);
    const record = await followed([...short, running, ...short, stopped]);
    expect(record.at).toBe("stopped");
    expect(redeeming).toHaveBeenCalledTimes(2 * UNANSWERED);
  });

  it("says it lost track once that many in a row went unanswered", async () => {
    const record = await followed(
      Array.from({ length: UNANSWERED }, () => silent),
    );
    expect(record.at).toBe("adrift");
    expect(redeeming).toHaveBeenCalledTimes(UNANSWERED);
  });

  it("says so at once where what answered cannot be read", async () => {
    const record = await followed([
      running,
      { at: "adrift", said: "Not lemonfiber." },
    ]);
    expect(record).toMatchObject({ at: "adrift", said: "Not lemonfiber." });
    expect(redeeming).toHaveBeenCalledTimes(2);
  });
});

describe("what a record keeps of what was sent", () => {
  it("is everything but the values given for a recipe's inputs", () => {
    expect(
      keptOf("plugin-run", {
        plugin: "subtitle-fetch",
        recipe: "refresh",
        offer: "plugin-run:3c4d",
        inputs: ["account=household"],
      }),
    ).toStrictEqual({
      plugin: "subtitle-fetch",
      recipe: "refresh",
      offer: "plugin-run:3c4d",
    });
  });

  it("is everything but the operator password given with a yes", () => {
    expect(
      keptOf("plugin-install", {
        offer: "c2d3b1eb",
        password: "correct horse battery",
      }),
    ).toStrictEqual({ offer: "c2d3b1eb" });
  });

  it("is all of it where no input was given", () => {
    const given = { plugin: "subtitle-fetch" };
    expect(keptOf("plugin-install", given)).toBe(given);
  });

  it("is the secret entered, without the value it was entered with", () => {
    expect(
      keptOf("settings-secret", {
        secret: "gluetun:wireguard-key",
        value: "an-example-key",
      }),
    ).toStrictEqual({ secret: "gluetun:wireguard-key" });
  });

  it("is the value a setting is changed to, which is no secret", () => {
    const given = { key: "LEMONFIBER_DOMAIN", value: "media.example.com" };
    expect(keptOf("config-set", given)).toBe(given);
  });
});
