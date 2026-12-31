import { render, screen, within } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import Checks from "./Checks.svelte";
import Settings from "./Settings.svelte";
import { board } from "./Dashboard.testing";
import { controls, restartOffered } from "./fixture";
import { switchOffered } from "./switches";
import { fillMade, fillOffer, filler } from "./fillings";
import { startUnanswered } from "./installs";
import { movedRecord, planRecord, updater } from "./lined";
import { mender, resetMade, resetRead } from "./mended";
import {
  installMade,
  installRead,
  plugger,
  removeRead,
  updateRead,
} from "./pluggings";
import { setMade, setRead, valuer } from "./valuings";
import { values } from "../api/values";
import { wiring } from "../api/wirings";
import type { Freshness } from "../lib/freshness";
import type { Work } from "../lib/work";
import * as m from "../paraglide/messages.js";

const answered: Freshness = { kind: "answered", secondsAgo: 5 };

const lost =
  "The monitor of Komga goes from Uptime Kuma, and its history goes with it.";

/** A record whose report says what the outside watcher loses. */
const losing = (work: Work): Work =>
  work.at === "done" && "report" in work.came
    ? ({
        ...work,
        came: {
          ...work.came,
          report: { ...work.came.report, watched: lost },
        },
      } as Work)
    : work;

/** The settings screen, with one panel of it handed a record. */
const settings = (over: object): void => {
  render(Settings, { quality: undefined, freshness: answered, ...over });
};

/** Each panel that asks a yes, drawn with a record on it. */
const PANELS: readonly [
  string,
  (work: Work) => void,
  Work,
  Work | undefined,
][] = [
  [
    "an install",
    (work) => {
      settings({ plugger: { ...plugger, work: [work] } });
    },
    installRead,
    installMade,
  ],
  [
    "a plugin's update",
    (work) => {
      settings({ plugger: { ...plugger, work: [work] } });
    },
    updateRead,
    undefined,
  ],
  [
    "a plugin's removal",
    (work) => {
      settings({ plugger: { ...plugger, work: [work] } });
    },
    removeRead,
    undefined,
  ],
  [
    "a setting changed",
    (work) => {
      settings({
        values: { ok: true, value: values },
        valuer: { ...valuer, work: [work] },
      });
    },
    setRead,
    setMade,
  ],
  [
    "a choice of filler",
    (work) => {
      settings({
        wiring: { ok: true, value: wiring },
        filler: { ...filler, work: [work] },
      });
    },
    fillOffer,
    fillMade,
  ],
  [
    "an update of the stack",
    (work) => {
      settings({ updater: { ...updater, work: [work] } });
    },
    planRecord,
    movedRecord,
  ],
  [
    "a full reset",
    (work) => {
      render(Checks, {
        diagnosis: undefined,
        freshness: answered,
        mender: { ...mender, work: [work] },
      });
    },
    resetRead,
    resetMade,
  ],
  [
    "a start that installs parts",
    (work) => {
      board({ controls: { ...controls, work: [work] } });
    },
    startUnanswered,
    undefined,
  ],
  [
    "a restart",
    (work) => {
      board({ controls: { ...controls, work: [work] } });
    },
    restartOffered,
    undefined,
  ],
  [
    "a switch",
    (work) => {
      board({ controls: { ...controls, work: [work] } });
    },
    switchOffered,
    undefined,
  ],
];

const warning = (): HTMLElement | null =>
  screen.queryByRole("region", { name: m.loss_title() });

describe("what the outside watcher loses", () => {
  it.each(PANELS)("is said once before the yes to %s", (_, draw, reading) => {
    draw(losing(reading));
    const said = warning();
    expect(said).not.toBeNull();
    expect(within(said ?? document.body).getByText(lost)).toBeVisible();
    expect(screen.getAllByText(lost)).toHaveLength(1);
  });

  it.each(PANELS)(
    "is not spoken of before %s that takes nothing",
    (_, draw, reading) => {
      draw(reading);
      expect(warning()).toBeNull();
    },
  );

  it.each(PANELS.filter(([, , , made]) => made !== undefined))(
    "is among what %s came to",
    (_, draw, reading, made) => {
      draw(losing(made ?? reading));
      expect(warning()).toBeNull();
      expect(screen.getByText(lost)).toBeVisible();
    },
  );
});
