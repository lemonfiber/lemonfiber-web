import { describe, expect, it } from "vitest";
import { whenOf } from "./instant";
import { getsIn } from "./wayin";
import type { Member } from "./wire";
import * as m from "../paraglide/messages.js";

const now = 1_798_400_000;
const before = now - 3600;
const after = now + 3600;

/** Somebody in the house who runs none of it. */
const plain: Member = {
  name: "Kit",
  claimed: true,
  standing: "active",
  last_seen: null,
  access: {
    administrator: false,
    age_limit: null,
    disabled: false,
    every_library: true,
    libraries: [],
    rated: null,
    restriction: "unrestricted",
    unrated: "let-through",
  },
  asking: null,
  requests: [],
  to_hand_over: [],
};

const kit = (over: Partial<Member>): Member => ({ ...plain, ...over });

describe("how one person gets in", () => {
  it("is said in the stack's words, with when and where they chose their password", () => {
    const said = "With a password of their own.";
    for (const [by, word] of [
      ["page", m.getsin_chosen_page],
      ["app", m.getsin_chosen_app],
      ["media-server", m.getsin_chosen_media],
      ["elsewhere", m.getsin_chosen_other],
    ] as const) {
      const chosen = { at: before, by } as NonNullable<Member["chosen"]>;
      expect(
        getsIn(kit({ way_in: "password", way_said: said, chosen }), now),
      ).toStrictEqual({
        state: "known",
        lead: said,
        lines: [word({ when: whenOf(before) })],
        renews: false,
      });
    }
  });

  it("says an open invitation, since when and until when, and offers no new one", () => {
    expect(
      getsIn(
        kit({
          way_in: "invited",
          way_said: "Invited, and nobody got in yet.",
          invited_at: before,
          link_until: after,
        }),
        now,
      ),
    ).toStrictEqual({
      state: "known",
      lead: "Invited, and nobody got in yet.",
      lines: [
        m.getsin_invited({ when: whenOf(before) }),
        m.getsin_link_until({ when: whenOf(after) }),
      ],
      renews: false,
    });
  });

  it("says that a link ran out, and offers a new way in", () => {
    const way = getsIn(kit({ way_in: "invited", link_until: before }), now);
    expect(way.state).toBe("part");
    expect(way.lines).toStrictEqual([
      m.getsin_link_ran_out({ when: whenOf(before) }),
    ]);
    expect(way.renews).toBe(true);
  });

  it("says somebody is on a one-time code, since when, and offers a new way in", () => {
    const way = getsIn(
      kit({
        way_in: "code",
        way_said: "With a one-time code, without a password of their own.",
        code_used: before,
        link_until: after,
      }),
      now,
    );
    expect(way.state).toBe("part");
    expect(way.lines).toStrictEqual([
      m.getsin_link_until({ when: whenOf(after) }),
      m.getsin_code_used({ when: whenOf(before) }),
    ]);
    expect(way.renews).toBe(true);
  });

  it("puts an account that opens on its name alone first in line to be put right", () => {
    const way = getsIn(
      kit({
        way_in: "open",
        way_said: "Without a password: anybody who knows the name gets in.",
      }),
      now,
    );
    expect(way.state).toBe("stopped");
    expect(way.renews).toBe(true);
  });

  it("offers no new way in to whoever runs the household, who is refused one", () => {
    const access = { ...plain.access, administrator: true };
    expect(getsIn(kit({ way_in: "open", access }), now).renews).toBe(false);
  });

  it("says a lock and until when, and one that stays off in the stack's words alone", () => {
    const lock = { at: before, until: after, said: "Too many passwords." };
    const held = kit({
      way_in: "password",
      locked: { ...lock, standing: "held" },
    });
    expect(getsIn(held, now)).toMatchObject({
      state: "part",
      lines: [
        lock.said,
        m.getsin_locked_at({ when: whenOf(before) }),
        m.getsin_locked_until({ when: whenOf(after) }),
      ],
    });
    for (const standing of ["left-off", "not-told"] as const) {
      expect(
        getsIn(kit({ way_in: "password", locked: { ...lock, standing } }), now)
          .lines,
      ).toStrictEqual([
        lock.said,
        m.getsin_locked_at({ when: whenOf(before) }),
      ]);
    }
  });

  it("is said as not known where the stack does not know it, and never as fine", () => {
    for (const way_in of ["not-known", "later", null, undefined]) {
      const member = kit({ way_in: way_in as NonNullable<Member["way_in"]> });
      expect(getsIn(member, now)).toStrictEqual({
        state: "unknown",
        lead: m.getsin_unknown(),
        lines: [],
        renews: false,
      });
    }
  });

  it("says when the account was last tried, and nothing of one held here", () => {
    const { lines } = getsIn(
      kit({ way_in: "password", way_said: "By password.", tried_at: before }),
      now,
    );
    expect(lines).toStrictEqual([m.getsin_tried({ when: whenOf(before) })]);
  });

  it("says where an account of their own is held, that it was not accepted, and what taking them out does to it", () => {
    const taken = [
      ["deleted", m.getsin_taken_deleted()],
      ["kept", m.getsin_taken_kept()],
      ["not-known", m.getsin_taken_unknown()],
      ["frozen", m.getsin_taken_other()],
    ] as const;
    for (const [taken_out, says] of taken) {
      const member = kit({
        own_account: "media.example.com",
        accepted: false,
        taken_out: taken_out as "kept",
      });
      expect(getsIn(member, now).lines).toStrictEqual([
        m.getsin_own_account({ host: "media.example.com" }),
        m.getsin_own_unaccepted(),
        says,
      ]);
    }
    expect(
      getsIn(kit({ own_account: "media.example.com", accepted: true }), now)
        .lines,
    ).toStrictEqual([m.getsin_own_account({ host: "media.example.com" })]);
  });
});
