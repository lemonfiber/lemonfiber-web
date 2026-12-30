import { describe, expect, it } from "vitest";
import { wakesLines, type Wakes } from "./rhythm";
import { whenOf } from "./instant";
import * as m from "../paraglide/messages.js";

const LAST = 1_790_612_400;

/** A command that wakes every minute and finished a run. */
const onTime: Wakes = {
  every_s: 60,
  grace_s: 600,
  state: "on-time",
  last_completed: LAST,
};

describe("how a command this machine keeps running has been waking", () => {
  it("says it runs on time, and when it last finished a run", () => {
    expect(wakesLines(onTime)).toStrictEqual([
      m.wakes_on_time(),
      m.wakes_last({ when: whenOf(LAST) }),
    ]);
  });

  it("says it is late, that it never finished a run, and why its last came to nothing", () => {
    expect(
      wakesLines({
        ...onTime,
        state: "late",
        last_completed: null,
        missed: { at: LAST, why: "Docker did not answer." },
      }),
    ).toStrictEqual([
      m.wakes_late(),
      m.wakes_never(),
      m.wakes_missed({ when: whenOf(LAST), why: "Docker did not answer." }),
    ]);
  });

  it.each(["unknown", "elsewhere"])(
    "says it is not known, and never that it is on time, where the state is %s",
    (state) => {
      const lines = wakesLines({ ...onTime, state } as Wakes);
      expect(lines[0]).toBe(m.wakes_unknown());
      expect(lines).not.toContain(m.wakes_on_time());
      expect(
        wakesLines({ ...onTime, state, last_completed: null } as Wakes),
      ).toStrictEqual([m.wakes_unknown()]);
    },
  );
});
