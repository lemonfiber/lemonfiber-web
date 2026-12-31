#!/usr/bin/env node
/**
 * Drives this console against a lemonfiber that runs a stack, in a browser.
 *
 * Every other check here draws from fixtures. This one starts lemonfiber with
 * nothing configured, answers the setup wizard, starts the stack it wrote and
 * opens every place the console has, and fails on an answer that was an error,
 * on an accessibility violation, and on a word nobody wrote.
 *
 * Run:  node scripts/real-core.mjs <lemonfiber> <directory>
 *
 * The directory takes the stack's configuration, its data and one picture of
 * each screen in each rendering. Everything typed is made up for the run.
 */
import { mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "@playwright/test";
import { OVERLAPPING } from "./overlapping.mjs";
import {
  misquoted,
  repeated,
  settled,
  sideways,
  unwritten,
} from "./real-core/reading.mjs";
import { serve, watching, wordsOf } from "./real-core/served.mjs";

const [binary, directory] = process.argv.slice(2);
if (binary === undefined || directory === undefined) {
  console.error("real-core: name the lemonfiber to run and a directory");
  process.exit(2);
}

/** The faults put in on purpose, to see that this check finds each. */
const planted = new Set((process.env["REAL_CORE_PLANT"] ?? "").split(","));

const AA = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const RENDERINGS = [
  {
    name: "light",
    colorScheme: "light",
    viewport: { width: 1200, height: 800 },
  },
  { name: "dark", colorScheme: "dark", viewport: { width: 1200, height: 800 } },
  {
    name: "phone",
    colorScheme: "light",
    viewport: { width: 375, height: 812 },
  },
];

const PLACES = ["/", "/checks", "/storage", "/logs", "/requests", "/settings"];

/** How long one answer of the wizard may take. */
const STEP_MS = 60_000;

/** How long a page is given before it is read while the stack still works. */
const EARLY_MS = 3000;

/** How long fetching every image and starting the stack may take. */
const STACK_MS = 30 * 60_000;

/** The most steps the wizard is walked, so one that never ends is a failure. */
const MOST_STEPS = 30;

const words = await wordsOf();
const at = resolve(directory);
const media = join(at, "media");
const pictures = join(at, "pictures");
await mkdir(media, { recursive: true });
await mkdir(pictures, { recursive: true });

const faults = [];

/** What is worth knowing and is no fault. */
const notes = [];
const lemonfiber = await serve(resolve(binary), at);
const browser = await chromium.launch();

const button = (page, name) => page.getByRole("button", { name, exact: true });

/** One picture of the page as it stands. */
function picture(page, name) {
  return page.screenshot({
    path: join(pictures, `${name}.png`),
    fullPage: true,
    animations: "disabled",
  });
}

/** A page signed in with the key of this run. */
async function signedIn(rendering) {
  const { colorScheme, viewport } = rendering;
  const context = await browser.newContext({ colorScheme, viewport });
  const page = await context.newPage();
  page.setDefaultTimeout(STEP_MS);
  watching(page, faults);
  if (planted.has("request")) {
    await page.route(
      (url) => url.pathname === "/api/settled",
      (route) => route.fulfill({ status: 500, body: "{}" }),
    );
  }
  await page.goto(lemonfiber.address);
  await page.getByText(words.wayin_key_open, { exact: true }).click();
  await page
    .getByLabel(words.unlock_label, { exact: true })
    .fill(lemonfiber.key);
  await button(page, words.unlock_open).click();
  return { page, context };
}

/** What each step of the wizard is answered with, by the step's title. */
const ANSWERS = new Map([
  [
    words.wizard_protocols_title,
    (page) => page.getByRole("button", { name: words.wizard_usenet }).click(),
  ],
  [
    words.wizard_data_title,
    (page) =>
      page.getByLabel(words.wizard_data_folder, { exact: true }).fill(media),
  ],
  [
    words.wizard_user_title,
    async (page) => {
      const id = (name) => page.getByLabel(name, { exact: true });
      await id(words.wizard_user_id).fill(String(process.getuid()));
      await id(words.wizard_group_id).fill(String(process.getgid()));
    },
  ],
  [
    words.wizard_household_title,
    (page) =>
      page.getByRole("radio", { name: words.wizard_household_others }).click(),
  ],
]);

/** Answer the wizard, one step at a time, until it has written its setup. */
async function walk(page) {
  const written = page.getByRole("heading", {
    name: words.wizard_written_title,
    exact: true,
  });
  const title = page.locator(".step h2");
  for (let step = 1; step <= MOST_STEPS; step += 1) {
    await title.or(written).first().waitFor();
    if (await written.isVisible()) return;
    const asked = await title.innerText();
    await ANSWERS.get(asked)?.(page);
    await picture(page, `setup-${String(step).padStart(2, "0")}`);
    const forward = button(page, words.action_wizard_none_yet)
      .or(button(page, words.action_wizard_continue))
      .or(button(page, words.action_wizard_write))
      .first();
    await forward.click();
    await page.waitForFunction(
      (before) => document.querySelector(".step h2")?.textContent !== before,
      asked,
    );
  }
  throw new Error(`setup asked more than ${String(MOST_STEPS)} questions`);
}

/** Start the stack and connect it, agreeing to each part it installs. */
async function start(page) {
  await button(page, words.action_wizard_start).click();
  const agree = button(page, words.action_install_start);
  const connect = button(page, words.action_wizard_connect);
  const connectable = page.locator('button:not([aria-disabled="true"])', {
    hasText: words.action_wizard_connect,
  });
  await agree.or(connectable).first().waitFor({ timeout: STACK_MS });
  if (await agree.isVisible()) {
    const ungiven = page.locator('.switch[aria-pressed="false"]');
    while ((await ungiven.count()) > 0) await ungiven.first().click();
    await picture(page, "start-offer");
    await agree.click();
  }
  await connectable.waitFor({ timeout: STACK_MS });
  await connect.click();
  const working = page
    .getByText(words.eyebrow_taken_on, { exact: true })
    .first();
  await working.waitFor();
  await early();
  if (!(await working.isVisible())) {
    notes.push("the services were connected before every early look was taken");
  }
  await working.waitFor({ state: "hidden", timeout: STACK_MS });
  await picture(page, "connected");
}

/**
 * Every place while the services are still being connected, which is what a new
 * operator opens first. An answer may still be on its way there, so nothing is
 * waited for beyond a moment.
 */
async function early() {
  for (const rendering of [RENDERINGS[0], RENDERINGS[2]]) {
    const { page, context } = await signedIn(rendering);
    await page.locator("main").first().waitFor();
    const named = { ...rendering, name: `early-${rendering.name}` };
    for (const place of PLACES) await read(page, named, place, EARLY_MS);
    await context.close();
  }
}

/** The drawn log held to the newest answer it can be drawn from. */
async function readLog(page, here, answers) {
  const drawn = page.locator(".scrollback");
  if (answers.length === 0 || !(await drawn.isVisible())) {
    notes.push(`${here}: no log was drawn yet`);
    return [];
  }
  const held = await Promise.all(
    answers.map(async (one) => misquoted(page, await one.text())),
  );
  const { wrong, theirs } = held.toSorted(
    (one, other) => one.wrong.length - other.wrong.length,
  )[0];
  if (theirs.length > 0) {
    notes.push(`${here}: ${theirs.join(", ")} wrote such a word itself`);
  }
  return wrong;
}

/** Draw each fault this run was asked to put in and a page can carry. */
async function plant(page) {
  await page.evaluate(
    ({ text, overlap }) => {
      const main = document.querySelector("main");
      if (text) main?.append("{count}");
      if (!overlap) return;
      const over = document.createElement("section");
      over.innerHTML =
        '<button>under</button><button style="margin-left:-2rem">over</button>';
      main?.append(over);
    },
    { text: planted.has("text"), overlap: planted.has("overlap") },
  );
}

/**
 * Read one place in one rendering: its words, axe over it, and a picture. With
 * a moment given it is read as it stands then, and otherwise once every panel
 * has its answer.
 */
async function read(page, rendering, place, moment) {
  const here = `${rendering.name} ${place}`;
  const answers = [];
  const keep = (one) => {
    if (new URL(one.url()).pathname === "/api/logs" && one.ok()) {
      answers.push(one);
    }
  };
  page.on("response", keep);
  await page.goto(new URL(place, lemonfiber.address).href);
  await page.locator("main").first().waitFor();
  if (moment !== undefined) await page.waitForTimeout(moment);
  const said = moment === undefined ? await settled(page) : [];
  if (place === "/logs") said.push(...(await readLog(page, here, answers)));
  page.off("response", keep);
  await plant(page);
  said.push(
    ...(await unwritten(page)),
    ...(await sideways(page)),
    ...(await page.evaluate(OVERLAPPING)),
    ...(place === "/" ? await repeated(page) : []),
  );
  faults.push(...said.map((one) => `${here} ${one}`));
  const { violations } = await new AxeBuilder({ page }).withTags(AA).analyze();
  for (const { id, nodes } of violations) {
    faults.push(
      `${here} ${id}: ${nodes.map((node) => node.target).join(", ")}`,
    );
  }
  const named = place === "/" ? "overview" : place.slice(1);
  await picture(page, `${named}-${rendering.name}`);
}

try {
  const first = await signedIn(RENDERINGS[0]);
  try {
    await walk(first.page);
    await start(first.page);
  } catch (error) {
    await picture(first.page, "stopped-here");
    throw error;
  }
  await first.context.close();
  for (const rendering of RENDERINGS) {
    const { page, context } = await signedIn(rendering);
    await page.locator("main").first().waitFor();
    for (const place of PLACES) await read(page, rendering, place);
    await context.close();
  }
} catch (error) {
  faults.push(`the drive stopped: ${error.message}`);
} finally {
  await browser.close();
  lemonfiber.stop();
}

for (const note of new Set(notes)) console.log(`real-core: ${note}`);
if (faults.length > 0) {
  console.error(`real-core: ${String(faults.length)} fault(s)`);
  for (const fault of new Set(faults)) console.error(`  ${fault}`);
  process.exit(1);
}
console.log(
  `real-core: setup, the start and ${String(PLACES.length)} places in ${String(RENDERINGS.length)} renderings, no fault`,
);
