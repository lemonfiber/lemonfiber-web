import { describe, expect, it } from "vitest";
import {
  appliedLines,
  candidateLine,
  cleanedLines,
  planLine,
  proofLines,
  removedLine,
  titleLine,
  wordOfRule,
  wordOfState,
  type Cleanup,
} from "./cleaned";
import { applied, awaiting, busy, drawn, nothing } from "../api/cleanups";
import { bytes } from "./figures";
import { whenOf } from "./instant";
import * as m from "../paraglide/messages.js";

describe("where cleanup stands", () => {
  it("has a sentence for every state the contract names", () => {
    const states: readonly Cleanup["state"][] = [
      "unconfigured",
      "idle",
      "dry-run",
      "awaiting-confirmation",
      "cleaning",
      "degraded",
      "held",
    ];
    const said = states.map(wordOfState);
    expect(new Set(said).size).toBe(states.length);
    expect(said).not.toContain(m.cleanup_state_unrecognised());
  });

  it("says a state it has no word for as one", () => {
    expect(wordOfState("elsewhere" as Cleanup["state"])).toBe(
      m.cleanup_state_unrecognised(),
    );
  });
});

describe("the proof", () => {
  const against = "Jellyfin";

  it("says what it holds against and when it last held", () => {
    expect(
      proofLines({ state: "working", against, checked: 1_765_000_000 }),
    ).toStrictEqual([
      m.cleanup_proof_working({ against, when: whenOf(1_765_000_000) }),
    ]);
  });

  it("says a proof that never ran as never, with why it does not hold", () => {
    expect(
      proofLines({ state: "unproven", against, why: "Jellyfin refused." }),
    ).toStrictEqual([
      m.cleanup_proof_unproven({ against, when: m.cleanup_proof_never() }),
      "Jellyfin refused.",
    ]);
  });

  it("says a proof that could not be told as unknown", () => {
    expect(proofLines({ state: "unknown", against })).toStrictEqual([
      m.cleanup_proof_unknown({ against }),
    ]);
  });
});

/** The one at `at` of a list a fixture declares, which a test names because it is there. */
function nth<T>(list: readonly T[], at: number): T {
  const one = list[at];
  if (one === undefined)
    throw new Error(`the fixture holds nothing at ${String(at)}`);
  return one;
}

describe("a plan", () => {
  const series = nth(drawn.titles, 0);
  const film = nth(drawn.titles, 1);

  it("says what it gives back, across how many titles, and when it was drawn", () => {
    expect(planLine(drawn)).toBe(
      m.cleanup_plan({
        size: bytes(drawn.reclaims),
        titles: "2",
        drawn: whenOf(drawn.drawn),
      }),
    );
  });

  it("says each title with how many files it names and what they hold together", () => {
    expect(titleLine(series)).toBe(
      m.cleanup_title({
        title: "The Long Way Round",
        kind: m.cleanup_kind_series(),
        files: "2",
        size: bytes(2_147_483_648),
      }),
    );
    expect(titleLine(film)).toContain(m.cleanup_kind_film());
  });

  it("says each candidate with its episodes, size, rule and evidence, naming nobody", () => {
    const first = nth(series.candidates, 0);
    expect(candidateLine(first)).toBe(
      m.cleanup_candidate_episodes({
        path: first.file.path,
        episodes: m.cleanup_episode({ season: "1", number: "1" }),
        size: bytes(first.file.size),
        rule: wordOfRule("played-and-idle"),
        played: whenOf(first.evidence.last_played),
        finished: "2",
      }),
    );
    const whole = nth(film.candidates, 0);
    expect(candidateLine(whole)).toBe(
      m.cleanup_candidate({
        path: whole.file.path,
        size: bytes(whole.file.size),
        rule: m.cleanup_rule_idle(),
        played: whenOf(whole.evidence.last_played),
        finished: "3",
      }),
    );
  });

  it("says a candidate chosen by a rule this page has no word for, with its size and evidence", () => {
    const whole = nth(film.candidates, 0);
    const wider = { ...whole, rule: "never-played" } as unknown as typeof whole;
    expect(candidateLine(wider)).toBe(
      m.cleanup_candidate({
        path: whole.file.path,
        size: bytes(whole.file.size),
        rule: m.word_unrecognised(),
        played: whenOf(whole.evidence.last_played),
        finished: "3",
      }),
    );
  });
});

describe("what applying came to", () => {
  const files = applied.applied?.files ?? [];
  const removed = nth(files, 0);
  const keptOne = nth(files, 1);
  const gone = nth(files, 2);

  it("says each file as removed, kept with why, or already gone", () => {
    expect(files.map(removedLine)).toStrictEqual([
      m.cleanup_file_removed({ path: removed.path }),
      m.cleanup_file_kept({ path: keptOne.path, why: busy }),
      m.cleanup_file_gone({ path: gone.path }),
    ]);
  });

  it("says a file kept with no reason given as such, and one it has no word for as one", () => {
    const kept = { ...keptOne, why: null };
    expect(removedLine(kept)).toBe(
      m.cleanup_file_kept({
        path: kept.path,
        why: m.cleanup_file_kept_unsaid(),
      }),
    );
    const other = {
      ...removed,
      came_to: "moved",
    } as unknown as typeof removed;
    expect(removedLine(other)).toBe(
      m.cleanup_file_unrecognised({ path: other.path }),
    );
  });

  it("leads with when it ran", () => {
    expect(
      appliedLines(applied.applied ?? { plan: "", at: 0, files: [] })[0],
    ).toBe(m.cleanup_applied({ when: whenOf(1_765_007_200) }));
  });
});

describe("what a request came to", () => {
  it("says the state and the plan drawn", () => {
    expect(cleanedLines(awaiting)).toStrictEqual([
      wordOfState("awaiting-confirmation"),
      planLine(drawn),
    ]);
  });

  it("says that nothing matches rather than an empty plan", () => {
    expect(cleanedLines(nothing)).toStrictEqual([
      wordOfState("idle"),
      m.cleanup_nothing_matches(),
    ]);
  });

  it("says a rehearsal, a refusal and the last apply", () => {
    const lines = cleanedLines({
      ...applied,
      rehearsed: true,
      refused: "Held.",
    });
    expect(lines.slice(0, 3)).toStrictEqual([
      m.came_rehearsed(),
      m.cleanup_refused({ why: "Held." }),
      wordOfState("idle"),
    ]);
    expect(lines).toContain(m.cleanup_applied({ when: whenOf(1_765_007_200) }));
  });
});
