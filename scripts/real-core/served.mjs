/**
 * lemonfiber serving this repository's build, and what a browser saw of it.
 */
import { spawn } from "node:child_process";
import { mkdir, readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

const ROOT = new URL("../..", import.meta.url).pathname;

/** The first address lemonfiber prints, on the line itself or listed under it. */
const SERVING = /serving at:?\s+(?<address>http:\/\/\S+)/u;

/** The key of the run, on the line after the one that announces it. */
const KEY = /The token for this run[^\n]*\n\s+(?<key>\S+)/u;

/** How long lemonfiber is given to say where it serves. */
const STARTING_MS = 60_000;

/** Every English word the console draws, by the name the source calls it. */
export async function wordsOf() {
  const at = join(ROOT, "messages", "en");
  const files = (await readdir(at)).filter((name) => name.endsWith(".json"));
  const read = await Promise.all(
    files.map(async (name) =>
      JSON.parse(await readFile(join(at, name), "utf8")),
    ),
  );
  return Object.assign({}, ...read);
}

/**
 * Serve `dist` through the lemonfiber at `binary`, with its own configuration
 * and data beneath `home`. Answers the address, the key and how to stop it.
 */
export async function serve(binary, home) {
  await mkdir(home, { recursive: true });
  const child = spawn(
    binary,
    [
      "--config-dir",
      join(home, "config"),
      "--data-dir",
      join(home, "data"),
      "ui",
      "--no-browser",
      "--assets",
      join(ROOT, "dist"),
    ],
    { stdio: ["ignore", "pipe", "pipe"] },
  );
  let said = "";
  let complained = "";
  child.stderr.on("data", (some) => {
    complained += String(some);
  });
  const found = await new Promise((resolve, reject) => {
    const late = setTimeout(() => {
      child.kill("SIGINT");
      const printed = said.replace(KEY, "(the key)");
      reject(
        new Error(
          `lemonfiber never said where it serves: ${printed}${complained}`,
        ),
      );
    }, STARTING_MS);
    child.on("exit", (code) => {
      clearTimeout(late);
      reject(
        new Error(`lemonfiber stopped with ${String(code)}: ${complained}`),
      );
    });
    child.stdout.on("data", (some) => {
      said += String(some);
      const address = SERVING.exec(said)?.groups?.address;
      const key = KEY.exec(said)?.groups?.key;
      if (address === undefined || key === undefined) return;
      clearTimeout(late);
      resolve({ address, key });
    });
  });
  return {
    ...found,
    stop: () => {
      child.removeAllListeners("exit");
      child.kill("SIGINT");
    },
  };
}

/**
 * Everything a page did that a person would not have been told: each answer
 * that was an error, each request that never got one, and each complaint of the
 * page itself. A request is named by its method and path alone, since a query,
 * a header or a body can hold what only its reader should have.
 */
export function watching(page, faults) {
  const named = (request) =>
    `${request.method()} ${new URL(request.url()).pathname}`;
  page.on("response", (response) => {
    if (response.status() >= 400) {
      faults.push(`${named(response.request())} answered ${response.status()}`);
    }
  });
  page.on("requestfailed", (request) => {
    const why = request.failure()?.errorText ?? "no reason given";
    if (why === "net::ERR_ABORTED") return;
    faults.push(`${named(request)} got no answer: ${why}`);
  });
  page.on("pageerror", (error) => {
    faults.push(`the page threw ${error.name}: ${error.message}`);
  });
}
