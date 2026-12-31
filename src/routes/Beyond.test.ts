import { render, screen } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import type { CreatedAgain } from "@lemonfiber/sdk-ts/contract";
import Settings from "./Settings.svelte";
import { board } from "./Dashboard.testing";
import { controls, restartOffered } from "./fixture";
import { switchOffered } from "./switches";
import { fillMade, fillOffer, filler } from "./fillings";
import { startUnanswered } from "./installs";
import { wiring } from "../api/wirings";
import { beyondBefore } from "../lib/beyond";
import { listed } from "../lib/listed";
import type { Freshness } from "../lib/freshness";
import type { Work } from "../lib/work";
import * as m from "../paraglide/messages.js";

const answered: Freshness = { kind: "answered", secondsAgo: 5 };

const created_again: readonly CreatedAgain[] = [
  { service: "sonarr", running: false },
  { service: "qbittorrent", running: true },
];

const narrowed =
  "lemonfiber no longer looks after the tv form. `lemonfiber up tv` keeps it.";

/** What a sentence with a command in it is drawn as, letter for letter. */
const keptWith = /lemonfiber no longer looks after the tv form\./u;

/** A record whose report says what the act costs beyond itself. */
const costing = (work: Work, over: object): Work =>
  work.at === "done" && "report" in work.came
    ? ({
        ...work,
        came: { ...work.came, report: { ...work.came.report, ...over } },
      } as Work)
    : work;

const running = (work: Work): void => {
  board({ controls: { ...controls, work: [work] } });
};

const choosing = (work: Work): void => {
  render(Settings, {
    quality: undefined,
    freshness: answered,
    wiring: { ok: true, value: wiring },
    filler: { ...filler, work: [work] },
  });
};

const restarted: Work = {
  ...restartOffered,
  given: { forms: ["tv"], offer: "restart:gluetun,sonarr" },
};

const BEFORE: readonly [string, (work: Work) => void, Work][] = [
  ["a start that installs parts", running, startUnanswered],
  ["a restart", running, restartOffered],
  ["a switch", running, switchOffered],
  ["a choice of filler", choosing, fillOffer],
];

const AFTER: readonly [string, (work: Work) => void, Work][] = [
  [
    "a start",
    running,
    costing(startUnanswered, { installing: [], command: ["docker"] }),
  ],
  ["a restart", running, costing(restarted, { rehearsed: false })],
  ["a switch", running, costing(switchOffered, { rehearsed: false })],
  ["a choice of filler", choosing, fillMade],
];

const both = listed(["sonarr", "qbittorrent"]);
const would = m.again_would({ services: both });
const did = m.again_did({ services: both });
const interrupted = m.again_interrupted({ services: "qbittorrent" });

describe("what an act costs beyond itself", () => {
  it.each(BEFORE)(
    "names what %s creates again, once and before the yes",
    (_, draw, work) => {
      draw(costing(work, { created_again }));
      expect(screen.getAllByText(would)).toHaveLength(1);
      expect(screen.getAllByText(interrupted)).toHaveLength(1);
      expect(screen.queryByText(did)).toBeNull();
    },
  );

  it.each(AFTER)("names what %s created again", (_, draw, work) => {
    draw(costing(work, { created_again }));
    expect(screen.getAllByText(did)).toHaveLength(1);
    expect(screen.getAllByText(interrupted)).toHaveLength(1);
    expect(screen.queryByText(would)).toBeNull();
  });

  it.each([...BEFORE, ...AFTER])(
    "adds nothing to %s that creates nothing again",
    (_, draw, work) => {
      draw(costing(work, { created_again: [] }));
      for (const said of [would, did, interrupted]) {
        expect(screen.queryByText(said)).toBeNull();
      }
    },
  );

  it("never says a service without a network did not answer", () => {
    expect(interrupted).not.toMatch(/answer|asked|cannot be told/u);
  });

  it("says what a start with fewer forms would stop looking after", () => {
    running(costing(startUnanswered, { narrowed }));
    expect(screen.getAllByText(keptWith)).toHaveLength(1);
  });

  it("says what a start with fewer forms stopped looking after", () => {
    running(
      costing(startUnanswered, {
        narrowed,
        installing: [],
        command: ["docker"],
      }),
    );
    expect(screen.getAllByText(keptWith)).toHaveLength(1);
  });

  it("is read off a start, a restart or a switch that came back, and off nothing else", () => {
    const came = costing(startUnanswered, { created_again });
    expect(beyondBefore([came], came.id)).toStrictEqual([would, interrupted]);
    expect(beyondBefore([came], "none")).toStrictEqual([]);
    expect(beyondBefore([fillOffer], fillOffer.id)).toStrictEqual([]);
  });
});
