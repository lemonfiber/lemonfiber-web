import { describe, expect, it } from "vitest";
import { againLines } from "./again";
import * as m from "../paraglide/messages.js";

const created = [
  { service: "gluetun", running: false },
  { service: "qbittorrent", running: true },
];

describe("the containers a start creates again", () => {
  it("are each named, with what still runs and is interrupted", () => {
    const services = "gluetun, qbittorrent";
    const interrupted = m.again_interrupted({ services: "qbittorrent" });
    expect(againLines(created, false)).toStrictEqual([
      m.again_did({ services }),
      interrupted,
    ]);
    expect(againLines(created, true)).toStrictEqual([
      m.again_would({ services }),
      interrupted,
    ]);
  });

  it("say nothing of an interruption where none still runs", () => {
    expect(againLines(created.slice(0, 1), false)).toStrictEqual([
      m.again_did({ services: "gluetun" }),
    ]);
  });

  it("add nothing where none is", () => {
    expect(againLines(undefined, false)).toStrictEqual([]);
    expect(againLines([], true)).toStrictEqual([]);
  });
});
