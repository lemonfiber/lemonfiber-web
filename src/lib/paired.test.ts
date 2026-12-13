import { describe, expect, it } from "vitest";
import { linesOf } from "./came";
import { whenOf } from "./instant";
import { certificateLines, pairingLines } from "./paired";
import {
  browsers,
  consequence,
  effsForm,
  material,
  reachAt,
  reading,
  replaced,
  replacing,
  zeroesForm,
} from "../api/pairings";
import * as m from "../paraglide/messages.js";

describe("what making pairing material came to", () => {
  it("says where the phone reaches, until when, and what would undo it", () => {
    expect(pairingLines(material)).toStrictEqual([
      m.came_pairing_address({ address: reachAt }),
      m.came_pairing_until({ until: whenOf(material.until) }),
      replacing,
    ]);
  });

  it("passes lemonfiber's caution about the address on as it is", () => {
    const caution = "This address changes when the router hands out another.";
    expect(pairingLines({ ...material, caution })).toContain(caution);
  });

  it("is what a record of it carries", () => {
    expect(linesOf({ kind: "pairing", report: material })).toStrictEqual(
      pairingLines(material),
    );
  });
});

describe("what replacing the certificate phones pin would come to", () => {
  it("says the certificate now, what it means, and each phone paired again", () => {
    expect(certificateLines(reading)).toStrictEqual([
      m.came_certificate_presented({ compare: zeroesForm }),
      consequence,
      m.came_certificate_keys({ names: "kitchen-phone" }),
      m.came_certificate_endpoints({ names: "kitchen-phone" }),
      browsers,
    ]);
  });

  it("says it was replaced, and the new certificate to compare", () => {
    expect(certificateLines(replaced).slice(0, 2)).toStrictEqual([
      m.came_certificate_replaced(),
      m.came_certificate_new({ compare: effsForm }),
    ]);
  });

  it("says where nothing was registered, or could be read", () => {
    expect(
      certificateLines({ ...reading, device_keys: [], push_endpoints: [] }),
    ).toEqual(
      expect.arrayContaining([
        m.came_certificate_keys_none(),
        m.came_certificate_endpoints_none(),
      ]),
    );
    const unread = [
      m.came_certificate_unread(),
      m.came_certificate_keys_unread(),
      m.came_certificate_endpoints_unread(),
    ];
    expect(
      certificateLines({
        browsers,
        consequence,
        rehearsed: false,
        replaced: false,
      }),
    ).toEqual(expect.arrayContaining(unread));
    expect(
      certificateLines({
        ...reading,
        compare: null,
        device_keys: null,
        push_endpoints: null,
      }),
    ).toEqual(expect.arrayContaining(unread));
  });

  it("passes on why no material could be made, as lemonfiber said it", () => {
    const unpaired = "No address on the household network serves it encrypted.";
    expect(certificateLines({ ...replaced, unpaired })).toContain(unpaired);
  });

  it("is what a record of it carries", () => {
    expect(linesOf({ kind: "certificate", report: reading })).toStrictEqual(
      certificateLines(reading),
    );
  });
});
