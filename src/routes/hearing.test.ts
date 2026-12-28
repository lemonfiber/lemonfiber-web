import type { Sending } from "@lemonfiber/sdk-ts";
import { describe, expect, it, vi } from "vitest";
import { enveloped, replying } from "../api/bodies";
import { Hearing } from "./hearing.svelte";
import { kitsChannels, kitsGuide } from "../api/channels";
import { kitsDoor, kitsKinds, kitsTelling } from "../api/hearings";
import { fetching, here, session } from "./Member.testing";
import { kitsId, yours } from "./mine";

/** A transport whose every answer waits until it is let go. */
function held(): { sending: Sending; answer: (body: string) => void } {
  const waiting: ((body: string) => void)[] = [];
  const sending: Sending = vi.fn(
    () =>
      new Promise<ReturnType<typeof replying>>((resolve) => {
        waiting.push((body) => {
          resolve(replying(200, body));
        });
      }),
  );
  return {
    sending,
    answer: (body) => {
      waiting.shift()?.(body);
    },
  };
}

function hearing(sending: Sending): { of: Hearing; turned: () => void } {
  const turned = vi.fn();
  const of = new Hearing(
    () => ({
      reaching: { at: here, token: session, sending, fetching },
      member: kitsId,
    }),
    turned,
    undefined,
  );
  return { of, turned };
}

/** What the session can use, where nothing was said of it. */
const unsaid = Promise.resolve(undefined);

const settle = (): Promise<void> => new Promise((done) => setTimeout(done));

describe("what a member's rooms read beside what they asked for", () => {
  it("drops an answer for a room since left", async () => {
    const { sending, answer } = held();
    const { of } = hearing(sending);
    of.arrive({ room: "find" }, unsaid);
    of.arrive({ room: "held" }, unsaid);
    answer(enveloped("askable-kinds", kitsKinds));
    await settle();
    expect(of.kinds).toBeUndefined();
    expect(of.choices).toBeUndefined();
  });

  it("drops what a choice came to once the member has gone elsewhere", async () => {
    const { sending, answer } = held();
    const { of } = hearing(sending);
    of.arrive({ room: "asked" }, unsaid);
    answer(enveloped("notify-mine", kitsTelling));
    await settle();
    void of.tick("phones");
    expect(of.choosing).toBe("sending");
    void of.tick("family-chat");
    expect(sending).toHaveBeenCalledTimes(2);
    of.arrive({ room: "held" }, unsaid);
    answer(enveloped("notify-mine", kitsTelling));
    await settle();
    expect(of.choosing).toBeUndefined();
  });

  it("opens the guide only where a channel is listed, and drops one put away before it is answered", async () => {
    const { sending, answer } = held();
    const { of } = hearing(sending);
    of.arrive({ room: "held" }, unsaid);
    of.openGuide();
    expect(of.guide).toBeUndefined();
    answer(enveloped("front-door", kitsDoor));
    answer(enveloped("channels", kitsChannels));
    await settle();
    expect(of.listed).toEqual(kitsChannels.channels);
    expect(sending).toHaveBeenCalledTimes(2);

    of.openGuide();
    expect(of.guide).toBe("asking");
    of.closeGuide();
    answer(enveloped("guide", kitsGuide));
    await settle();
    expect(of.guide).toBeUndefined();

    of.openGuide();
    answer(enveloped("guide", kitsGuide));
    await settle();
    expect(of.guide).toEqual({ at: "answered", value: kitsGuide });
    expect(sending).toHaveBeenCalledTimes(4);
  });

  it("chooses nothing before the ways are read", async () => {
    const { sending } = held();
    const { of } = hearing(sending);
    of.arrive({ away: "logs" }, unsaid);
    await of.tick("phones");
    expect(sending).not.toHaveBeenCalled();
  });

  it("marks nothing away from the list of what they asked for", () => {
    const { sending } = held();
    const { of } = hearing(sending);
    of.arrive({ room: "find" }, unsaid);
    of.saw(yours);
    of.saw(yours);
    expect(of.fresh).toEqual([]);
  });
});
