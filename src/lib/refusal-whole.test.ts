import { describe, expect, it } from "vitest";
import type { Problem, Told } from "@lemonfiber/sdk-ts";
import { besideRefusal } from "./refusal-whole";
import { refusedBy } from "./refused";
import { wordOfFixing, wordOfSeverity } from "./trouble";
import * as m from "../paraglide/messages.js";

const cause: Told = {
  code: "STACK-1",
  severity: "error",
  state: "actionable",
  summary: "Docker is not running.",
  meaning: "Nothing can start.",
  remedies: [],
};

const said = (told: object, over: object = {}): Problem =>
  ({ kind: "failed", message: "It stopped.", told, ...over }) as Problem;

const ran = { recipe: "welcome", step: "send", landed: false };

describe("what a refusal holds beside its sentence", () => {
  it("is what caused it down to the root, how long to wait, how much it matters and where it stands", () => {
    const root = { ...cause, summary: "The disk is full." };
    expect(
      besideRefusal(
        said(
          { ...cause, cause: { ...cause, cause: root } },
          { retryAfterSeconds: 8 },
        ),
      ),
    ).toStrictEqual([
      m.refusal_because({ said: "Docker is not running." }),
      m.refusal_because({ said: "The disk is full." }),
      m.refusal_wait({ count: 8 }),
      `${wordOfSeverity("error")} · ${wordOfFixing("actionable")}`,
    ]);
  });

  it("is each step in its order, a word this page was not built with among them, and that one cannot be taken back", () => {
    const words: readonly (readonly [string, string])[] = [
      ["answered", m.step_answered()],
      ["skipped", m.step_skipped()],
      ["not-reached", m.step_not_reached()],
      ["unreachable", m.step_unreachable()],
      ["refused", m.step_refused()],
      ["withheld", m.step_withheld()],
      ["declined", m.step_declined()],
      ["unexpected", m.step_unexpected()],
      ["uncaptured", m.step_uncaptured()],
      ["oversized", m.step_oversized()],
      ["mislaid", m.step_unnamed()],
    ];
    const steps = words.map(([came]) => ({ ...ran, came }));
    expect(besideRefusal(said({ steps }))).toStrictEqual(
      words.map(([, came]) =>
        m.step_came({ recipe: "welcome", step: "send", came }),
      ),
    );
    expect(
      besideRefusal(
        said({ steps: [{ ...ran, came: "answered", landed: true }] }),
      ),
    ).toStrictEqual([
      m.step_landed({
        recipe: "welcome",
        step: "send",
        came: m.step_answered(),
      }),
    ]);
  });

  it("is nothing where the refusal holds no more, and is carried whole where it does", () => {
    const plain: Problem = { kind: "failed", message: "It stopped." };
    expect(besideRefusal(plain)).toStrictEqual([]);
    expect(refusedBy(plain)).toBe("It stopped.");
    const waits = said({}, { told: undefined, retryAfterSeconds: 8 });
    expect(refusedBy(waits)).toMatchObject({ problem: waits });
  });
});
