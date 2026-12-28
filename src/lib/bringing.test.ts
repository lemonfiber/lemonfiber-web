import { describe, expect, it } from "vitest";
import {
  behindLines,
  broughtLines,
  ownGuardLines,
  stoppedLines,
  strayLines,
} from "./bringing";
import * as m from "../paraglide/messages.js";

const moving = { plugin: "sonarr", service: "sonarr" };
const updating = { ...moving, from: "1.2.0" };
const why = "Its proof did not hold.";

describe("what an update brought each part to", () => {
  it("says a plugin that was only updated went from its version, and took nothing's place", () => {
    expect(
      broughtLines([
        { ...updating, taken: true },
        { ...updating, taken: false, why },
      ]),
    ).toStrictEqual([
      m.bring_updated(updating),
      m.bring_not_updated(updating),
      why,
    ]);
  });

  it("says a part that moved runs in the place of the stack's own service", () => {
    expect(
      broughtLines([
        { ...moving, from: null, taken: true, why: null },
        { ...moving, taken: false },
      ]),
    ).toStrictEqual([m.bring_moved(moving), m.bring_not_moved(moving)]);
  });

  it("says nothing where it brought none", () => {
    expect(broughtLines(undefined)).toStrictEqual([]);
  });
});

describe("what became of lemonfiber's own guards", () => {
  const guards = [
    { ...moving, taken: true, why: null },
    { ...updating, taken: true },
  ];
  const offered = guards.map((guard) => ({ ...guard, taken: false }));

  it("says why one would stay, rather than that it would move", () => {
    expect(
      ownGuardLines({
        guards: [{ ...updating, taken: false, why }],
        rehearsed: true,
      }),
    ).toStrictEqual([m.bring_would_stay({ plugin: "sonarr" }), why]);
  });

  it("says what would, before anything is done", () => {
    expect(ownGuardLines({ guards: offered, rehearsed: true })).toStrictEqual([
      m.bring_would_move(moving),
      m.bring_would_update(updating),
    ]);
    expect(ownGuardLines({ rehearsed: true })).toStrictEqual([]);
  });

  it("reads an act nobody agreed to yet as one that did nothing", () => {
    expect(
      ownGuardLines({ guards, rehearsed: false, confirmed: false }),
    ).toStrictEqual(ownGuardLines({ guards, rehearsed: true }));
  });

  it("says what did, once it is", () => {
    expect(ownGuardLines({ guards, rehearsed: false })).toStrictEqual([
      m.bring_moved(moving),
      m.bring_updated(updating),
    ]);
  });
});

describe("what a start names beside the services", () => {
  it("names every part behind this build", () => {
    expect(
      behindLines([updating, { plugin: "plex", service: "plex" }]),
    ).toStrictEqual([m.bring_behind({ names: "sonarr, plex" })]);
    expect(behindLines(undefined)).toStrictEqual([]);
  });

  it("names each container left over with what removes it, and each service outside its fence", () => {
    const remove = "docker rm -f lemonfiber-old-1";
    expect(
      strayLines({
        left_over: [
          { service: "old", remove, cut_off: true },
          { service: "older", remove },
        ],
        outside_fence: ["sonarr", "radarr"],
        unwatched: "Live TV stops in a browser.",
      }),
    ).toStrictEqual([
      m.bring_left_over({ service: "old", command: remove }),
      m.bring_cut_off({ service: "old" }),
      m.bring_left_over({ service: "older", command: remove }),
      m.bring_outside_fence({ names: "sonarr, radarr" }),
      "Live TV stops in a browser.",
    ]);
    expect(strayLines({ unwatched: null, passing: null })).toStrictEqual([]);
  });

  it("says why nothing plays in a browser, once", () => {
    const passing = "the pass service has no image to run";
    expect(strayLines({ passing })).toStrictEqual([
      m.bring_unpassed({ why: passing }),
    ]);
    const unwatched = `Live TV stops in a browser: ${passing}.`;
    expect(strayLines({ passing, unwatched })).toStrictEqual([unwatched]);
  });
});

describe("what an update left stopped", () => {
  it("names what did not run before, and what it could not bring back with why", () => {
    const down = { service: "seerr", because: "it waits for a key." };
    expect(
      stoppedLines({ left_stopped: ["sonarr"], stayed_down: [down] }),
    ).toStrictEqual([
      m.bring_left_stopped({ names: "sonarr" }),
      m.bring_stayed_down(down),
    ]);
    expect(stoppedLines({})).toStrictEqual([]);
  });
});
