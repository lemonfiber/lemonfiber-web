import { describe, expect, it } from "vitest";
import {
  describedWants,
  givingLine,
  heldLines,
  stillHeldLines,
  waitingLines,
  waitingWords,
  type Waiting,
} from "./waiting";

const guard: Waiting = {
  service: "gluetun",
  wants: [
    {
      kind: "setting",
      setting: "gluetun:vpn-type",
      choices: ["wireguard", "openvpn"],
    },
    { kind: "secret", secret: "gluetun:wireguard-key" },
  ],
};

const through: Waiting = {
  service: "qbittorrent",
  wants: [{ kind: "service", service: "gluetun" }],
};

const beside: Waiting = {
  service: "tdarr-node",
  wants: [{ kind: "beside", service: "tdarr" }],
};

/**
 * A service held back by a lemonfiber whose vocabulary is wider than this
 * build's: the wire version stays one number while kinds of thing waited for are
 * added under it. There is no way to write one but to say so.
 */
const wider = {
  service: "tdarr-node",
  wants: [
    { kind: "device", device: "/dev/dri" },
    { kind: "secret", secret: "tdarr:api-key" },
  ],
} as unknown as Waiting;

describe("a service held back until the operator gives what it needs", () => {
  it("names each thing it waits for the way status says it, with the choices and no value", () => {
    expect(waitingWords(guard)).toBe(
      "gluetun waits for the setting gluetun:vpn-type, one of wireguard, openvpn; the secret gluetun:wireguard-key",
    );
    expect(waitingWords(through)).toBe(
      "qbittorrent waits for gluetun, which it runs through",
    );
    expect(waitingWords(beside)).toBe(
      "tdarr-node waits for tdarr, which it runs beside",
    );
  });

  it("says a kind of thing waited for this build has no word for as such, beside the rest", () => {
    expect(waitingWords(wider)).toBe(
      "tdarr-node waits for something this page has no word for; the secret tdarr:api-key",
    );
    expect(givingLine([wider])).toBeUndefined();
  });

  it("names a setting with no choices declared, and one whose choices are all ruled out", () => {
    expect(
      waitingWords({
        service: "gluetun",
        wants: [
          { kind: "setting", setting: "gluetun:countries" },
          { kind: "setting", setting: "gluetun:provider", choices: null },
          { kind: "setting", setting: "gluetun:server", choices: [] },
        ],
      }),
    ).toBe(
      "gluetun waits for the setting gluetun:countries; the setting gluetun:provider; the setting gluetun:server, which has no choice until the settings it depends on change",
    );
  });

  it("says where in the console a setting is given, only where one is waited for", () => {
    expect(waitingLines([guard, through])).toStrictEqual([
      waitingWords(guard),
      waitingWords(through),
      "Give a setting under Service settings, on the Settings screen.",
    ]);
    expect(waitingLines([through])).toStrictEqual([waitingWords(through)]);
    expect(waitingLines([])).toStrictEqual([]);
  });

  it("gives a record the heading status says it under, and nothing where nothing waits", () => {
    expect(heldLines([through])).toStrictEqual([
      "Held back until you give what they need to start",
      waitingWords(through),
    ]);
    expect(heldLines([])).toStrictEqual([]);
    expect(givingLine([through])).toBeUndefined();
  });

  it("leaves where a setting is given out of what the settings view says is still held back", () => {
    expect(stillHeldLines([guard, through])).toStrictEqual([
      "Held back until you give what they need to start",
      waitingWords(guard),
      waitingWords(through),
    ]);
    expect(stillHeldLines([])).toStrictEqual([]);
  });
});

describe("what each setting a service waits for is for", () => {
  it("is given for each setting that says it, and for nothing else it waits for", () => {
    const described: Waiting = {
      service: "gluetun",
      wants: [
        {
          kind: "setting",
          setting: "gluetun:vpn-type",
          description: "Which tunnel.",
        },
        { kind: "setting", setting: "gluetun:countries" },
        { kind: "secret", secret: "gluetun:wireguard-key" },
        { kind: "service", service: "door" },
      ],
    };
    expect(describedWants(described)).toStrictEqual([
      { name: "gluetun:vpn-type", description: "Which tunnel." },
    ]);
    expect(describedWants(through)).toStrictEqual([]);
  });
});
