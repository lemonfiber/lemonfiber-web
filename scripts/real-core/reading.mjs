/**
 * What one screen says that it should not, read off the page as it is drawn.
 */

/** What a value that was never there reads as once it reaches a sentence. */
const UNWRITTEN = /\bundefined\b|\bNaN\b|\[object Object\]|\{[a-z_]+\}/u;

/** How much of a sentence is said around the word that is wrong in it. */
const AROUND = 60;

/** How long a screen may take until every panel on it has its answer. */
const SETTLED_MS = 3 * 60_000;

/** The drawing that stands where an answer is still on its way. */
const PENDING = ".skel";

/** Wait until every panel has its answer, and name each that never got one. */
export async function settled(page) {
  try {
    await page.waitForFunction(
      (pending) => document.querySelector(pending) === null,
      PENDING,
      { timeout: SETTLED_MS },
    );
    return [];
  } catch {
    const waiting = await page
      .locator("section.panel", { has: page.locator(PENDING) })
      .locator("h2")
      .allInnerTexts();
    return [`still waits for ${waiting.join(", ")}`];
  }
}

/**
 * The first word nobody wrote, with the sentence around it. The services' own
 * lines are read by `misquoted`, beside what lemonfiber answered for them.
 */
export async function unwritten(page) {
  const text = await page.evaluate(() => {
    const drawn = document.body.cloneNode(true);
    for (const theirs of drawn.querySelectorAll(".scrollback, script")) {
      theirs.remove();
    }
    return drawn.textContent ?? "";
  });
  const found = UNWRITTEN.exec(text);
  if (found === null) return [];
  const from = Math.max(0, found.index - AROUND);
  const said = text.slice(from, found.index + AROUND).replaceAll(/\s+/gu, " ");
  return [`reads “${found[0]}” in “${said}”`];
}

/** Every line of a service in a scrollback lemonfiber answered. */
function answered(body) {
  return body.split("\n").flatMap((one) => {
    try {
      const { kind, data } = JSON.parse(one);
      return kind === "log" ? [data] : [];
    } catch {
      return [];
    }
  });
}

/**
 * Each line drawn as a service's that holds a word nobody wrote and that the
 * service did not send so. One the service did send so is its own, and is
 * answered apart, by the service's name.
 */
export async function misquoted(page, body) {
  const sent = answered(body);
  const drawn = await page.locator(".scrollback .line").evaluateAll((lines) =>
    lines.map((line) => ({
      who: line.querySelector(".who")?.textContent ?? "",
      words: line.querySelector(".words")?.textContent ?? "",
    })),
  );
  const theirs = new Set();
  const wrong = [];
  if (drawn.length !== sent.length) {
    wrong.push(
      `draws ${String(drawn.length)} lines of the ${String(sent.length)} it was sent`,
    );
  }
  for (const [at, { who, words }] of drawn.entries()) {
    const from = sent[at];
    if (from?.service !== who) {
      wrong.push(`draws line ${String(at + 1)} as “${who}”, not its service`);
    } else if (UNWRITTEN.test(words)) {
      if (UNWRITTEN.test(from.line)) theirs.add(who);
      else
        wrong.push(`draws “${UNWRITTEN.exec(words)?.[0]}” in a line of ${who}`);
    }
  }
  return { wrong: wrong.slice(0, 5), theirs: [...theirs] };
}

/** How far the page goes sideways, and the innermost things that take it there. */
export async function sideways(page) {
  const { wide, by } = await page.evaluate(() => {
    const edge = globalThis.innerWidth;
    const over = [...document.querySelectorAll("main *")].filter(
      (one) => one.getBoundingClientRect().right > edge + 1,
    );
    return {
      wide: document.documentElement.scrollWidth - edge,
      by: over
        .filter(
          (one) => !over.some((other) => one !== other && one.contains(other)),
        )
        .slice(0, 3)
        .map((one) => `${one.tagName.toLowerCase()}.${one.className}`),
    };
  });
  return wide > 0
    ? [`scrolls ${String(wide)} pixels sideways: ${by.join(", ")}`]
    : [];
}

/** Each notice that stands more than once, word for word. */
export async function repeated(page) {
  const told = await page.locator("article.told").allInnerTexts();
  const times = new Map();
  for (const one of told) times.set(one, (times.get(one) ?? 0) + 1);
  return [...times]
    .filter(([, count]) => count > 1)
    .map(
      ([one, count]) =>
        `says one notice ${String(count)} times: “${one.replaceAll(/\s+/gu, " ")}”`,
    );
}
