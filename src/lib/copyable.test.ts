import { describe, expect, it } from "vitest";
import { isCopyable } from "./copyable";

/** A container's id, in full. */
const id = "3f2a9c".repeat(10) + "0b1d";

describe("a line offered to be copied and run", () => {
  it.each([
    "lemonfiber seed",
    "lemonfiber plugin prove their-torrents",
    "lemonfiber config set TZ Europe/Amsterdam",
    "lemonfiber uninstall media --agreed 3f2a.9c_0b",
    "lemonfiber cleanup apply 2026-12-30T01:46:39Z",
  ])("is a command of lemonfiber's own: %s", (line) => {
    expect(isCopyable(line)).toBe(true);
  });

  it.each([
    ...Array.from("&|$`<>\"'\\()*?~#%!,[]{}^+=@"),
    ";",
    "\r",
    "\n",
    "\t",
    "\u0000",
    "\u001b",
    "\u00a0",
    "\u200b",
    "\u202e",
    "\u2019",
    "\u0430",
    "\ufeff",
  ])("is no line that holds %j, wherever it stands", (character) => {
    expect(isCopyable(`lemonfiber seed${character}`)).toBe(false);
    expect(isCopyable(`lemonfiber ${character}seed`)).toBe(false);
    expect(isCopyable(`lemonfiber se${character}ed`)).toBe(false);
  });

  it.each([
    "lemonfiber seed; other",
    "lemonfiber",
    " lemonfiber seed",
    "lemonfiberseed other",
    "sudo lemonfiber seed",
    "docker compose restart",
    "/srv/logs/plex.log",
    "",
  ])("is not %j", (line) => {
    expect(isCopyable(line)).toBe(false);
  });

  it("is the end of a scheduled run only by one container's id", () => {
    expect(isCopyable(`docker stop ${id}`, "stop")).toBe(true);
    expect(isCopyable(`docker stop ${id.slice(0, 12)}`, "stop")).toBe(true);
    for (const line of [
      "docker stop recyclarr-run",
      `docker stop ${id} ${id}`,
      `docker stop ${id}; other`,
      `docker stop ${id}\r`,
      `docker stop --time 0 ${id}`,
      "docker stop abc",
      "lemonfiber seed",
    ]) {
      expect(isCopyable(line, "stop")).toBe(false);
    }
  });

  describe("that starts the stack without lemonfiber", () => {
    const up =
      "docker compose --project-name lemonfiber --project-directory /srv/lemonfiber --file /srv/lemonfiber/compose.generated.yml --file /srv/lemonfiber/compose.labels.yml --profile media --profile usenet up --detach --no-recreate";

    it("is the line lemonfiber writes, and the one that never pulls", () => {
      expect(isCopyable(up, "stack")).toBe(true);
      expect(isCopyable(`${up} --pull never`, "stack")).toBe(true);
    });

    it.each([
      ["another file", up.replace(" up ", " --file /srv/other.yml up ")],
      [
        "a file outside its project",
        up.replace("--file /srv/lemonfiber/", "--file /srv/other/"),
      ],
      ["a short option", up.replace("--file", "-f")],
      ["an environment file", up.replace(" up ", " --env-file /srv/.env up ")],
      ["another engine", up.replace("docker", "docker --host tcp://nas:2375")],
      ["a run", up.replace(" up --detach", " run --detach")],
      ["a service", `${up} plex`],
      ["another command", `${up}; other`],
      ["no option at the end", up.replace(" --no-recreate", "")],
      ["a quoted path", up.replaceAll("/srv/lemonfiber", "'/srv/my stack'")],
    ])("is not one with %s", (_, line) => {
      expect(line).not.toBe(up);
      expect(isCopyable(line, "stack")).toBe(false);
    });
  });
});
