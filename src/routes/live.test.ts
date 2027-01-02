import type { ByKind, Sending } from "@lemonfiber/sdk-ts";
import { describe, expect, it, vi } from "vitest";
import { enveloped, refusedAs, replying } from "../api/bodies";
import { kitsNews, kitsNewsRenewed, ON_AIR } from "../api/channels";
import { serverSilentToMembers } from "../api/obstacles";
import { Live } from "./live.svelte";
import { fetching } from "./Member.testing";
import { clock, kept } from "./playing.testing";
import * as m from "../paraglide/messages.js";
import { askingToTell } from "../lib/untold";

/** One reply, or a request that never arrives. */
type Said = { status: number; body: string } | "nothing";

const ok = (data: ByKind["tuned"]["data"]): Said => ({
  status: 200,
  body: enveloped("tuned", data),
});

/** A stop answered as lemonfiber answers one. */
const stopped = ok({ ...kitsNewsRenewed, lapses: null });

/** Live TV for Kit, answered in turn by `replies`. */
function watching(...replies: Said[]): {
  live: Live;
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
  const time = clock(ON_AIR * 1000);
  const live = new Live(
    () => ({
      reaching: { at: "http://127.0.0.1:7777", token: "t", sending, fetching },
      member: "kit",
    }),
    turned,
    kept(),
    time,
  );
  return { live, sent, paths, turned, time };
}

/** Every pending answer handed on. */
const settled = (): Promise<void> =>
  new Promise((settle) => setTimeout(settle, 0));

describe("watching one live TV channel in this browser", () => {
  it("opens it on this browser's device, and plays the transcoded playlist as lemonfiber answered it", async () => {
    const { live, sent, paths } = watching(ok(kitsNews));
    const asked = live.watch("c1", "News");
    expect(live.screen).toEqual({ at: "asking", id: "c1", name: "News" });
    await asked;

    expect(paths).toEqual(["/api/actions/tune"]);
    expect(sent).toEqual([{ id: "c1", device: "kits-browser-1" }]);
    expect(live.screen).toEqual({
      at: "playing",
      id: "c1",
      name: "News",
      source: kitsNews.transcoded,
    });
  });

  it("renews its pass by the live stream before it lapses, and plays on where it was first answered", async () => {
    const { live, sent, time } = watching(
      ok(kitsNews),
      ok(kitsNewsRenewed),
      ok(kitsNewsRenewed),
    );
    await live.watch("c1", "News");
    const before = live.screen;
    expect(time.set).toEqual([150_000]);

    time.fire();
    await settled();
    expect(sent[1]).toEqual({ stream: "live-c1-kit" });
    expect(live.screen).toBe(before);
    expect(time.set).toHaveLength(2);

    time.fire();
    await settled();
    expect(sent[2]).toEqual({ stream: "live-c1-kit" });
    expect(time.set).toHaveLength(3);
  });

  it("asks for no renewal where lemonfiber said nothing of when the pass lapses", async () => {
    const { live, time } = watching(ok({ ...kitsNews, lapses: null }));
    await live.watch("c1", "News");
    expect(live.screen?.at).toBe("playing");
    expect(time.set).toEqual([]);
  });

  it("tells lemonfiber it stopped when the member leaves the channel, and renews nothing after", async () => {
    const { live, sent, time } = watching(ok(kitsNews), stopped);
    await live.watch("c1", "News");
    live.close();
    await settled();

    expect(sent[1]).toEqual({ stream: "live-c1-kit", stop: true });
    expect(live.screen).toBeUndefined();
    time.fire();
    expect(sent).toHaveLength(2);
  });

  it("closes the channel it leaves when the member opens another", async () => {
    const { live, sent } = watching(ok(kitsNews), stopped, ok(kitsNews));
    await live.watch("c1", "News");
    await live.watch("c2", "Nature");

    expect(sent[1]).toEqual({ stream: "live-c1-kit", stop: true });
    expect(sent[2]).toMatchObject({ id: "c2" });
    expect(live.screen).toMatchObject({ at: "playing", name: "Nature" });
  });

  it("says why in the household's words where lemonfiber plays it nowhere, and renews nothing", async () => {
    const { live, time } = watching(
      ok({
        ...kitsNews,
        stream: null,
        transcoded: null,
        lapses: null,
        unlocated: serverSilentToMembers,
      }),
    );
    await live.watch("c1", "News");
    expect(live.screen).toEqual({
      at: "declined",
      id: "c1",
      name: "News",
      said: serverSilentToMembers.said,
    });
    expect(time.set).toEqual([]);
  });

  it("plays nothing where no transcoded playlist was answered, and closes the live stream it was given", async () => {
    const { live, sent } = watching(
      ok({ ...kitsNews, transcoded: null }),
      stopped,
      ok({ ...kitsNews, stream: null }),
    );
    await live.watch("c1", "News");
    expect(live.screen).toMatchObject({ said: m.member_live_unlocated() });
    expect(sent[1]).toEqual({ stream: "live-c1-kit", stop: true });

    await live.watch("c1", "News");
    expect(live.screen).toMatchObject({ said: m.member_live_unlocated() });
    expect(sent).toHaveLength(3);
  });

  it("says lemonfiber's refusal in its words, and that it could not ask where nothing answered", async () => {
    const said = "That channel is not one you may watch.";
    const { live } = watching(
      { status: 400, body: refusedAs("NOT_ON_THEIR_SHELF", said) },
      "nothing",
    );
    await live.watch("c1", "News");
    expect(live.screen).toMatchObject({ at: "declined", said });
    await live.watch("c1", "News");
    expect(live.screen).toMatchObject({
      at: "declined",
      said: askingToTell(m.member_live_unasked()),
    });
  });

  it("puts the player away and signs out a session lemonfiber no longer admits", async () => {
    const { live, turned } = watching({ status: 401, body: "" });
    await live.watch("c1", "News");
    expect(live.screen).toBeUndefined();
    expect(turned).toHaveBeenCalledOnce();
  });

  it("says why and plays nothing more where the pass is not renewed, telling lemonfiber it stopped", async () => {
    const { live, sent, time } = watching(
      ok(kitsNews),
      ok({
        ...kitsNewsRenewed,
        lapses: null,
        unlocated: serverSilentToMembers,
      }),
      stopped,
    );
    await live.watch("c1", "News");
    time.fire();
    await settled();

    expect(live.screen).toEqual({
      at: "declined",
      id: "c1",
      name: "News",
      said: serverSilentToMembers.said,
    });
    expect(sent[2]).toEqual({ stream: "live-c1-kit", stop: true });
    expect(time.set).toHaveLength(1);
  });

  it("plays nothing more where renewing went unanswered", async () => {
    const { live, time } = watching(ok(kitsNews), "nothing", stopped);
    await live.watch("c1", "News");
    time.fire();
    await settled();
    expect(live.screen).toMatchObject({
      at: "declined",
      said: askingToTell(m.member_live_unasked()),
    });
  });

  it("signs out where renewing is refused the session, and tells lemonfiber nothing more", async () => {
    const { live, sent, time, turned } = watching(ok(kitsNews), {
      status: 401,
      body: "",
    });
    await live.watch("c1", "News");
    time.fire();
    await settled();
    expect(live.screen).toBeUndefined();
    expect(turned).toHaveBeenCalledOnce();
    live.close();
    expect(sent).toHaveLength(2);
  });

  it("passes on a refusal of the session where telling lemonfiber it stopped is refused", async () => {
    const { live, turned } = watching(ok(kitsNews), { status: 401, body: "" });
    await live.watch("c1", "News");
    live.close();
    await settled();
    expect(turned).toHaveBeenCalledOnce();
  });

  it("closes a channel opened after the member left it, and draws nothing from it", async () => {
    let answer: (said: ReturnType<typeof replying>) => void = () => undefined;
    const bodies: Record<string, unknown>[] = [];
    const sending: Sending = vi.fn((_url: string, init: { body?: string }) => {
      bodies.push(JSON.parse(init.body ?? "{}") as Record<string, unknown>);
      return bodies.length === 1
        ? new Promise<ReturnType<typeof replying>>((settle) => {
            answer = settle;
          })
        : Promise.resolve(replying(200, enveloped("tuned", kitsNewsRenewed)));
    });
    const time = clock(ON_AIR * 1000);
    const live = new Live(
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
    const asked = live.watch("c1", "News");
    live.close();
    answer(replying(200, enveloped("tuned", kitsNews)));
    await asked;
    await settled();

    expect(live.screen).toBeUndefined();
    expect(bodies[1]).toEqual({ stream: "live-c1-kit", stop: true });
    expect(time.set).toEqual([]);
  });

  it("closes nothing more where the channel opened after it was left gave no live stream, or the session was refused", async () => {
    let answer: (said: ReturnType<typeof replying>) => void = () => undefined;
    const sending: Sending = vi.fn(
      () =>
        new Promise<ReturnType<typeof replying>>((settle) => {
          answer = settle;
        }),
    );
    const turned = vi.fn();
    const live = new Live(
      () => ({
        reaching: {
          at: "http://127.0.0.1:7777",
          token: "t",
          sending,
          fetching,
        },
        member: "kit",
      }),
      turned,
      kept(),
      clock(ON_AIR * 1000),
    );
    const first = live.watch("c1", "News");
    live.close();
    answer(replying(200, enveloped("tuned", { ...kitsNews, stream: null })));
    await first;
    expect(sending).toHaveBeenCalledTimes(1);

    const declined = live.watch("c1", "News");
    live.close();
    answer(replying(400, refusedAs("NOT_ON_THEIR_SHELF", "Not yours.")));
    await declined;
    expect(sending).toHaveBeenCalledTimes(2);

    const second = live.watch("c1", "News");
    live.close();
    answer(replying(401, ""));
    await second;
    expect(sending).toHaveBeenCalledTimes(3);
    expect(turned).toHaveBeenCalledOnce();
  });

  it("drops a renewal answered after the member left the channel", async () => {
    const { live, time, sent } = watching(
      ok(kitsNews),
      ok(kitsNewsRenewed),
      stopped,
    );
    await live.watch("c1", "News");
    time.fire();
    live.close();
    await settled();
    expect(sent).toHaveLength(3);
    expect(live.screen).toBeUndefined();
    expect(time.set).toHaveLength(1);
  });

  it("says it stopped for good where the stream stopped, closing it and renewing nothing", async () => {
    const { live, time, sent } = watching(ok(kitsNews), stopped);
    live.stopped("gone");
    expect(live.screen).toBeUndefined();
    await live.watch("c1", "News");
    live.stopped(m.member_play_unreached());
    expect(live.screen).toEqual({
      at: "declined",
      id: "c1",
      name: "News",
      said: m.member_play_unreached(),
    });
    time.fire();
    await settled();
    expect(sent).toHaveLength(2);
    expect(sent[1]).toEqual({ stream: "live-c1-kit", stop: true });
  });

  it("opens again only what plays nowhere", async () => {
    const { live, paths } = watching(
      ok({ ...kitsNews, stream: null, transcoded: null }),
      ok(kitsNews),
    );
    await live.retry();
    expect(paths).toEqual([]);
    await live.watch("c1", "News");
    await live.retry();
    expect(paths).toHaveLength(2);
    expect(live.screen?.at).toBe("playing");
    await live.retry();
    expect(paths).toHaveLength(2);
  });

  it("renews on this browser's own clock, and not once the member left", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
    try {
      vi.setSystemTime(ON_AIR * 1000);
      const replies: Said[] = [ok(kitsNews), ok(kitsNewsRenewed), stopped];
      const sending: Sending = vi.fn(() => {
        const said = replies.shift();
        return said === undefined || said === "nothing"
          ? Promise.reject(new Error("the connection closed"))
          : Promise.resolve(replying(said.status, said.body));
      });
      const live = new Live(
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
      await live.watch("c1", "News");
      await vi.advanceTimersByTimeAsync(149_000);
      expect(sending).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(1_000);
      expect(sending).toHaveBeenCalledTimes(2);

      live.close();
      await vi.advanceTimersByTimeAsync(600_000);
      expect(sending).toHaveBeenCalledTimes(3);
    } finally {
      vi.useRealTimers();
    }
  });
});
