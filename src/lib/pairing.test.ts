import { describe, expect, it } from "vitest";
import {
  everyPairing,
  givenForPair,
  isPairing,
  pairing,
  standingMaterial,
  standingReading,
} from "./pairing";
import type { Work } from "./work";
import { material, reading, repaired, replaced } from "../api/pairings";

/** A record of pairing material asked for, answered with what it came to. */
const answered = (
  id: string,
  came: Extract<Work, { at: "done" }>["came"],
): Work => ({
  id,
  doing: "companion-pair",
  scoped: false,
  given: {},
  at: "done",
  job: undefined,
  came,
});

/** A record of replacing the certificate, given what was sent and what came of it. */
const replacing = (
  id: string,
  given: Work["given"],
  came: Extract<Work, { at: "done" }>["came"],
): Work => ({
  id,
  doing: "companion-certificate",
  scoped: false,
  given,
  at: "done",
  job: undefined,
  came,
});

describe("what the pairing panel asks for", () => {
  it("is the two requests it makes, and nothing else", () => {
    expect(everyPairing.every(isPairing)).toBe(true);
    expect(isPairing("companion-certificate")).toBe(true);
    expect(isPairing("invite")).toBe(false);
  });

  // The stack names the address, the certificate and itself.
  it("sends nothing for material or a reading, and asks nothing first", () => {
    expect(givenForPair({ doing: "companion-pair" })).toStrictEqual({});
    expect(givenForPair({ doing: "companion-certificate" })).toStrictEqual({});
    expect(pairing.question({ doing: "companion-pair" })).toBeUndefined();
  });

  it("sends the reading's name and the operator password with a yes", () => {
    expect(
      givenForPair({
        doing: "companion-certificate",
        offer: "c2d3b1eb",
        password: "correct horse battery",
      }),
    ).toStrictEqual({ offer: "c2d3b1eb", password: "correct horse battery" });
  });
});

describe("the material standing on the screen", () => {
  it("is the newest material made", () => {
    const older = answered("1", {
      kind: "pairing",
      report: { ...material, written: "older" },
    });
    expect(
      standingMaterial([
        answered("2", { kind: "pairing", report: material }),
        older,
      ]),
    ).toBe(material);
  });

  it("is nothing while the newest is under way, or came to no material", () => {
    const going: Work = {
      id: "3",
      doing: "companion-pair",
      scoped: false,
      given: {},
      at: "under-way",
      job: "5c63",
    };
    expect(standingMaterial([going])).toBeUndefined();
    expect(
      standingMaterial([answered("4", { kind: "unread" })]),
    ).toBeUndefined();
    expect(standingMaterial([])).toBeUndefined();
  });
});

describe("the material standing after the certificate is replaced", () => {
  it("is the material the replacement answered with", () => {
    expect(
      standingMaterial([
        replacing(
          "6",
          { offer: "c2d3b1eb" },
          {
            kind: "certificate",
            report: replaced,
          },
        ),
        answered("5", { kind: "pairing", report: material }),
      ]),
    ).toBe(repaired);
  });

  // Older material pins the certificate that was replaced.
  it("is none where the replacement answered none, or may still run", () => {
    const older = answered("5", { kind: "pairing", report: material });
    const unpaired = replacing(
      "6",
      { offer: "c2d3b1eb" },
      {
        kind: "certificate",
        report: {
          ...replaced,
          pairing: null,
          unpaired: "No address to reach.",
        },
      },
    );
    const going: Work = {
      id: "7",
      doing: "companion-certificate",
      scoped: false,
      given: { offer: "c2d3b1eb" },
      at: "under-way",
      job: "5c64",
    };
    const unread = replacing("8", { offer: "c2d3b1eb" }, { kind: "unread" });
    const notReplaced = replacing(
      "9",
      { offer: "c2d3b1eb" },
      {
        kind: "certificate",
        report: reading,
      },
    );
    for (const newest of [unpaired, going, unread, notReplaced]) {
      expect(standingMaterial([newest, older])).toBeUndefined();
    }
  });

  it("is the older material past a reading or a refused yes", () => {
    const older = answered("5", { kind: "pairing", report: material });
    const read = replacing("6", {}, { kind: "certificate", report: reading });
    const refused: Work = {
      id: "7",
      doing: "companion-certificate",
      scoped: false,
      given: { offer: "c2d3b1eb" },
      at: "declined",
      said: "The certificate changed since that reading.",
    };
    expect(standingMaterial([refused, read, older])).toBe(material);
  });
});

describe("the reading standing for a yes", () => {
  it("is the newest reading, by the name it gave itself", () => {
    expect(
      standingReading([
        replacing("6", {}, { kind: "certificate", report: reading }),
      ]),
    ).toStrictEqual({ id: "6", offer: "c2d3b1eb", report: reading });
  });

  it("is nothing once something newer was asked, or nothing was offered", () => {
    const read = replacing("6", {}, { kind: "certificate", report: reading });
    const done = replacing(
      "7",
      { offer: "c2d3b1eb" },
      {
        kind: "certificate",
        report: replaced,
      },
    );
    const unoffered = replacing(
      "8",
      {},
      {
        kind: "certificate",
        report: { ...reading, offer: null },
      },
    );
    expect(standingReading([done, read])).toBeUndefined();
    expect(
      standingReading([
        answered("9", { kind: "pairing", report: material }),
        read,
      ]),
    ).toBeUndefined();
    expect(standingReading([unoffered])).toBeUndefined();
    expect(standingReading([])).toBeUndefined();
  });
});
