import { describe, expect, it } from "vitest";
import {
  claimAt,
  declinable,
  declineAt,
  joinable,
  joinAt,
  linkAt,
  linkUntil,
  noJoin,
  offered,
  typedCode,
  unjoinable,
  withCode,
} from "../api/invitations";
import { whenOf } from "./instant";
import { passedOn } from "./passing";
import * as m from "../paraglide/messages.js";

const signIn = {
  head: m.pass_address(),
  text: claimAt,
  scanned: m.pass_address_code(),
  lines: [m.pass_address_said({ name: "Sam" })],
};
const until = m.pass_link_until({ when: whenOf(linkUntil) });

describe("what there is to pass on", () => {
  it("is the app's link, the personal link and where to sign in, each as the stack gave it", () => {
    expect(passedOn(joinable)).toStrictEqual([
      {
        head: m.pass_app(),
        text: joinAt,
        scanned: m.pass_app_code(),
        lines: [m.pass_app_said()],
      },
      {
        head: m.pass_link(),
        text: linkAt,
        scanned: m.pass_link_code(),
        lines: [m.pass_link_said(), until, m.pass_encrypted()],
      },
      signIn,
    ]);
  });

  it("is the stack's reason where there is no app link, and says a page that is not encrypted", () => {
    const [app, link] = passedOn(unjoinable);
    expect(app).toStrictEqual({ head: m.pass_app(), lines: [noJoin] });
    expect(link?.lines).toContain(m.pass_in_the_clear());
  });

  it("says as not known what the stack leaves out of a link", () => {
    const [link] = passedOn({ ...offered, link: linkAt });
    expect(link?.lines).toStrictEqual([
      m.pass_link_said(),
      m.pass_link_until_unknown(),
      m.pass_encryption_unknown(),
    ]);
  });

  it("is where the offer is declined only where no personal link does it", () => {
    const declining = {
      head: m.pass_decline(),
      text: declineAt,
      scanned: m.pass_decline_code(),
      lines: [m.pass_decline_said()],
    };
    expect(passedOn(declinable)).toStrictEqual([signIn, declining]);
    expect(passedOn({ ...joinable, decline: declineAt })).toStrictEqual(
      passedOn(joinable),
    );
  });

  it("holds a one-time code as letters to type, with nothing to scan", () => {
    expect(passedOn(withCode)[2]).toStrictEqual({
      head: m.pass_code(),
      text: typedCode,
      lines: [m.pass_code_said()],
    });
  });

  it("is where to sign in alone where there is no link, with the stack's caution", () => {
    expect(passedOn(offered)).toStrictEqual([signIn]);
    const caution = "That address is a number.";
    expect(passedOn({ ...offered, caution })).toStrictEqual([
      { ...signIn, lines: [...signIn.lines, caution] },
    ]);
  });
});
