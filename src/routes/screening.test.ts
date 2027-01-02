import type { ByKind, Sending } from "@lemonfiber/sdk-ts";
import { describe, expect, it, vi } from "vitest";
import { enveloped, refusedAs, replying } from "../api/bodies";
import { serverSilentToMembers } from "../api/obstacles";
import { PASS } from "../lib/played";
import { fetching } from "./Member.testing";
import { clock, kept } from "./playing.testing";
import { Screening } from "./screening.svelte";
import * as m from "../paraglide/messages.js";
import { askingToTell } from "../lib/untold";

/** Built rather than written, so no scanner reads it as a real address. */
const from = (pass: string): string =>
  [
    "https:",
    "",
    "watch.house.example",
    `Videos/f01/master.m3u8?${PASS}=${pass}`,
  ].join("/");

/** The moment the suite's clock stands at, in milliseconds. */
const NOW = 1_800_000_000_000;

/** Kit's pass, as lemonfiber answered it. */
const PASSED = "a-pass-for-kit";

/** Where Arrival plays from for Kit, lapsing in five minutes. */
const playing: ByKind["play"]["data"] = {
  id: "f01",
  member: "Kit",
  rehearsed: false,
  stream_from: from(PASSED),
  lapses: NOW / 1000 + 300,
  unlocated: null,
};

/** One reply, or a request that never arrives. */
type Said = { status: number; body: string } | "nothing";

const ok = (data: ByKind["play"]["data"]): Said => ({
  status: 200,
  body: enveloped("play", data),
});

/** A screening for Kit, answered in turn by `replies`. */
function screening(...replies: Said[]): {
  screening: Screening;
  sent: Record<string, unknown>[];
  paths: string[];
  turned: ReturnType<typeof vi.fn>;
  time: ReturnType<typeof clock>;
} {
  const sent: Record<string, unknown>[] = [];
  const paths: string[] = [];
  const sending: Sending = vi.fn((url: string, init: { body?: string }) => {
    paths.push(new URL(url).pathname);
    sent.push(JSON.parse(init.body ?? "{}") as Record<string, unknown>);
    const said = replies.shift() ?? "nothing";
    return said === "nothing"
      ? Promise.reject(new Error("the connection closed"))
      : Promise.resolve(replying(said.status, said.body));
  });
  const turned = vi.fn();
  const time = clock(NOW);
  const made = new Screening(
    () => ({
      reaching: { at: "http://127.0.0.1:7777", token: "t", sending, fetching },
      member: "kit",
    }),
    turned,
    kept(),
    time,
  );
  return { screening: made, sent, paths, turned, time };
}

/** Every pending answer handed on. */
const settled = (): Promise<void> =>
  new Promise((settle) => setTimeout(settle, 0));

describe("playing one title in this browser", () => {
  it("asks to play it on this browser's device, and plays from where lemonfiber answered", async () => {
    const { screening: one, sent, paths } = screening(ok(playing));
    const asked = one.play("f01", "Arrival");
    expect(one.screen).toEqual({ at: "asking", id: "f01", name: "Arrival" });
    await asked;

    expect(paths).toEqual(["/api/actions/play"]);
    expect(sent).toEqual([{ id: "f01", device: "kits-browser-1" }]);
    expect(one.screen).toEqual({
      at: "playing",
      id: "f01",
      name: "Arrival",
      source: from(PASSED),
    });
  });

  it("asks for a new pass before the one it holds lapses, handing it back, and plays on", async () => {
    const { screening: one, sent, time } = screening(ok(playing), ok(playing));
    await one.play("f01", "Arrival");
    const before = one.screen;
    expect(time.set).toEqual([150_000]);

    time.fire();
    await settled();

    expect(sent[1]).toEqual({ id: "f01", pass: PASSED });
    expect(one.screen).toBe(before);
    expect(time.set).toHaveLength(2);
  });

  it("asks for no pass where lemonfiber said nothing of when it lapses", async () => {
    const { screening: one, time } = screening(
      ok({ ...playing, lapses: null }),
    );
    await one.play("f01", "Arrival");
    expect(one.screen?.at).toBe("playing");
    expect(time.set).toEqual([]);
  });

  it("says what lemonfiber said is in the way where it plays nowhere, and queues nothing", async () => {
    const { screening: one, time } = screening(
      ok({
        ...playing,
        stream_from: null,
        lapses: null,
        unlocated: serverSilentToMembers,
      }),
    );
    await one.play("f01", "Arrival");
    expect(one.screen).toEqual({
      at: "declined",
      id: "f01",
      name: "Arrival",
      said: serverSilentToMembers.said,
    });
    expect(time.set).toEqual([]);
  });

  it("says it plays nowhere where lemonfiber placed it nowhere and said nothing, or gave no pass", async () => {
    const { screening: one } = screening(
      ok({ ...playing, stream_from: null }),
      ok({
        ...playing,
        stream_from: ["https:", "", "watch.house.example", "x"].join("/"),
      }),
    );
    await one.play("f01", "Arrival");
    expect(one.screen).toMatchObject({ said: m.member_play_unlocated() });
    await one.play("f01", "Arrival");
    expect(one.screen).toMatchObject({ said: m.member_play_unlocated() });
  });

  it("says lemonfiber's refusal in its words, and that it could not ask where nothing answered", async () => {
    const said = "That title is not on this shelf.";
    const { screening: one } = screening(
      { status: 400, body: refusedAs("NOT_ON_THEIR_SHELF", said) },
      "nothing",
    );
    await one.play("f01", "Arrival");
    expect(one.screen).toMatchObject({ at: "declined", said });
    await one.play("f01", "Arrival");
    expect(one.screen).toMatchObject({
      at: "declined",
      said: askingToTell(m.member_play_unasked()),
    });
  });

  it("puts the player away and signs out a session lemonfiber no longer admits", async () => {
    const { screening: one, turned } = screening({ status: 401, body: "" });
    await one.play("f01", "Arrival");
    expect(one.screen).toBeUndefined();
    expect(turned).toHaveBeenCalledOnce();
  });

  it("stops playing where a new pass is not given, and asks for none after", async () => {
    const { screening: one, time } = screening(
      ok(playing),
      ok({
        ...playing,
        stream_from: null,
        lapses: null,
        unlocated: serverSilentToMembers,
      }),
    );
    await one.play("f01", "Arrival");
    time.fire();
    await settled();
    expect(one.screen).toMatchObject({
      at: "declined",
      said: serverSilentToMembers.said,
    });
    expect(time.set).toHaveLength(1);
  });

  it("asks for no pass once put away, and draws nothing from an answer that comes after", async () => {
    let answer: (said: ReturnType<typeof replying>) => void = () => undefined;
    const sending: Sending = vi.fn(
      () =>
        new Promise<ReturnType<typeof replying>>((settle) => {
          answer = settle;
        }),
    );
    const time = clock(NOW);
    const one = new Screening(
      () => ({
        reaching: {
          at: "http://127.0.0.1:7777",
          token: "t",
          sending,
          fetching,
        },
        member: "kit",
      }),
      vi.fn(),
      kept(),
      time,
    );
    const asked = one.play("f01", "Arrival");
    one.close();
    answer(replying(200, enveloped("play", playing)));
    await asked;
    expect(one.screen).toBeUndefined();
    expect(time.set).toEqual([]);
  });

  it("drops a renewal answered after it was put away", async () => {
    const { screening: one, time, sent } = screening(ok(playing), ok(playing));
    await one.play("f01", "Arrival");
    time.fire();
    one.close();
    await settled();
    expect(sent).toHaveLength(2);
    expect(one.screen).toBeUndefined();
    expect(time.set).toHaveLength(1);
  });

  it("says it stopped for good where the stream stopped, asking for no more passes", async () => {
    const { screening: one, time, sent } = screening(ok(playing));
    one.stopped("gone");
    expect(one.screen).toBeUndefined();
    await one.play("f01", "Arrival");
    one.stopped(m.member_play_unreached());
    expect(one.screen).toEqual({
      at: "declined",
      id: "f01",
      name: "Arrival",
      said: m.member_play_unreached(),
    });
    time.fire();
    expect(sent).toHaveLength(1);
  });

  it("draws nothing from a pass asked for before the stream stopped", async () => {
    const { screening: one, time, sent } = screening(ok(playing), ok(playing));
    await one.play("f01", "Arrival");
    time.fire();
    one.stopped(m.member_play_stopped());
    await settled();
    expect(sent).toHaveLength(2);
    expect(one.screen).toMatchObject({
      at: "declined",
      said: m.member_play_stopped(),
    });
    expect(time.set).toHaveLength(1);
  });

  it("asks again only for what plays nowhere", async () => {
    const { screening: one, paths } = screening(
      ok({ ...playing, stream_from: null }),
      ok(playing),
    );
    await one.retry();
    expect(paths).toEqual([]);
    await one.play("f01", "Arrival");
    await one.retry();
    expect(paths).toHaveLength(2);
    expect(one.screen?.at).toBe("playing");
    await one.retry();
    expect(paths).toHaveLength(2);
  });

  it("asks for the next pass on this browser's own clock, and for none once put away", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
    try {
      vi.setSystemTime(NOW);
      const replies: Said[] = [ok(playing), ok(playing)];
      const sending: Sending = vi.fn(() => {
        const said = replies.shift();
        return said === undefined || said === "nothing"
          ? Promise.reject(new Error("the connection closed"))
          : Promise.resolve(replying(said.status, said.body));
      });
      const one = new Screening(
        () => ({
          reaching: {
            at: "http://127.0.0.1:7777",
            token: "t",
            sending,
            fetching,
          },
          member: "kit",
        }),
        vi.fn(),
      );
      await one.play("f01", "Arrival");
      await vi.advanceTimersByTimeAsync(149_000);
      expect(sending).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(1_000);
      expect(sending).toHaveBeenCalledTimes(2);

      one.close();
      await vi.advanceTimersByTimeAsync(600_000);
      expect(sending).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("how far through a title the member is", () => {
  it("is handed to lemonfiber for the title it is on, even once the player is put away", async () => {
    const {
      screening: one,
      sent,
      paths,
    } = screening(ok(playing), {
      status: 200,
      body: enveloped("watched", {
        id: "f01",
        position: 754,
        ended: false,
        rehearsed: false,
      }),
    });
    await one.play("f01", "Arrival");
    one.close();

    await one.watched("f01", { position: 754, ended: false });

    expect(paths.at(-1)).toBe("/api/actions/watched");
    expect(sent.at(-1)).toEqual({ id: "f01", position: 754, ended: false });
    expect(one.screen).toBeUndefined();
  });

  it("leaves the page as it was where it could not be kept", async () => {
    const { screening: one, turned } = screening(ok(playing), {
      status: 409,
      body: "Nothing is playing that this could be about.",
    });
    await one.play("f01", "Arrival");

    await one.watched("f01", { position: 6960, ended: true });

    expect(one.screen?.at).toBe("playing");
    expect(turned).not.toHaveBeenCalled();
  });
});
