import { describe, expect, it } from "vitest";
import { whenOf } from "./instant";
import {
  installedLines,
  nameOf,
  sourceLine,
  substitutedLine,
  type Source,
} from "./plugins";
import { bare, plugins, subtitles } from "../api/installs";
import * as m from "../paraglide/messages.js";
import { markLines } from "./marked";
import { leftRunning, stoppedUnlisted, withheld } from "../api/marks";

const from = "example.org/subtitle-fetch.git";

describe("one installed plugin", () => {
  it("is called what its author calls it, or by its id where nothing names it", () => {
    expect(nameOf(subtitles)).toBe("Subtitle fetch");
    expect(nameOf(bare)).toBe("hand-rolled");
    expect(nameOf({ ...bare, name: "" })).toBe("hand-rolled");
    expect(nameOf({ plugin: "kept", version: "0.1.0", services: [] })).toBe(
      "kept",
    );
  });

  it("says what it does, where it came from, what it runs and fills, and whether its source answers", () => {
    expect(installedLines(subtitles, plugins.sources ?? [])).toStrictEqual([
      "Fetches subtitles for everything the library holds.",
      m.plugin_version({ version: "1.4.0" }),
      m.plugin_from({ from }),
      m.plugin_revision({ revision: "9f2c1e7" }),
      m.plugin_signed({ signed: "lemonfiber catalogue key SHA256:4kQ2" }),
      m.plugin_installed_at({ when: whenOf(1_790_000_000) }),
      m.plugin_places({ services: "subfetch" }),
      m.plugin_fills({ capabilities: "subtitles" }),
      m.plugin_granted({
        carried: m.grant_carries({
          credential: "sonarr.api_key",
          of: "sonarr",
        }),
        capability: "subtitles",
        when: whenOf(1_790_000_100),
      }),
      m.plugin_source_reachable({ from }),
    ]);
  });

  it("says each mark on one of its services after what it runs, those left running first, its proofs withheld where the read withholds them", () => {
    const running = { ...withheld(leftRunning), service: "subfetch" };
    const lines = installedLines(
      { ...subtitles, marked: [stoppedUnlisted, running] },
      plugins.sources ?? [],
    );
    const told = [...markLines(running), ...markLines(stoppedUnlisted)];
    const after = lines.indexOf(m.plugin_fills({ capabilities: "subtitles" }));
    expect(lines.slice(after + 1, after + 1 + told.length)).toStrictEqual(told);
    expect(lines).toContain(m.marked_withheld_running());
  });

  it("says a grant nobody has approved yet as that", () => {
    const [grant] = subtitles.granted ?? [];
    const offered = {
      ...subtitles,
      granted: grant === undefined ? [] : [{ ...grant, at: null }],
    };
    expect(installedLines(offered, [])).toContain(
      m.plugin_granted_unapproved({
        carried: m.grant_carries({
          credential: "sonarr.api_key",
          of: "sonarr",
        }),
        capability: "subtitles",
      }),
    );
  });

  it("says each credential declined to it, and where it is granted after all", () => {
    const declined = {
      ...subtitles,
      declined: [
        {
          credential: "qbittorrent.password",
          of: "qbittorrent",
          for: "download.torrent",
          asks: "subfetch",
        },
      ],
    };
    expect(installedLines(declined, [])).toContain(
      m.plugin_declined({
        carried: m.grant_carries({
          credential: "qbittorrent.password",
          of: "qbittorrent",
        }),
        capability: "download.torrent",
      }),
    );
  });

  it("says each other credential it waits for, beside those declined, and nothing of another plugin's", () => {
    const declined = {
      credential: "qbittorrent.password",
      of: "qbittorrent",
      for: "download.torrent",
    };
    const waiting = {
      plugin: "subtitle-fetch",
      credential: "radarr.api_key",
      owner: "service",
      of: "radarr",
      for: "library.curate",
      asks: "subfetch",
      state: "waiting",
    } as const;
    const lines = installedLines(
      { ...subtitles, declined: [declined] },
      [],
      [
        waiting,
        { ...waiting, ...declined, asks: null },
        { ...waiting, plugin: "comic-shelf" },
        { ...waiting, asks: null, credential: "lidarr.api_key", of: "lidarr" },
      ],
    );
    expect(lines).toContain(
      m.plugin_waiting_asked({
        carried: m.grant_carries({
          credential: "radarr.api_key",
          of: "radarr",
        }),
        service: "subfetch",
        capability: "library.curate",
      }),
    );
    expect(lines).toContain(
      m.plugin_waiting({
        carried: m.grant_carries({
          credential: "lidarr.api_key",
          of: "lidarr",
        }),
        capability: "library.curate",
      }),
    );
    expect(
      lines.filter((line) => line.includes("qbittorrent.password")),
    ).toStrictEqual([
      m.plugin_declined({
        carried: m.grant_carries({
          credential: "qbittorrent.password",
          of: "qbittorrent",
        }),
        capability: "download.torrent",
      }),
    ]);
    expect(
      lines.filter((line) => line.includes("radarr.api_key")),
    ).toHaveLength(1);
  });

  it("says the operator's own as theirs wherever it is granted, declined or waited for, with why its service is not handed it", () => {
    const called = new Map([["USENET_PASS", "Usenet provider password"]]);
    const usenet = m.grant_carries_yours({
      credential: "Usenet provider password",
    });
    const indexer = m.grant_carries_yours({ credential: "INDEXER_APIKEY" });
    const why = (carried: string) =>
      m.grant_why_yours({ plugin: "Subtitle fetch", carried });
    const declined = {
      credential: "USENET_PASS",
      owner: "operator",
      for: "download.usenet",
      asks: "subnzb",
    } as const;
    const waiting = {
      plugin: "subtitle-fetch",
      credential: "INDEXER_APIKEY",
      owner: "operator",
      for: "indexer.search",
      asks: "subnzb",
      state: "waiting",
    } as const;
    const lines = installedLines(
      {
        ...subtitles,
        granted: [{ ...declined, at: 1_790_000_100 }],
        declined: [declined],
      },
      [],
      [
        waiting,
        { ...waiting, asks: null },
        { ...waiting, ...declined, of: null, asks: null },
      ],
      called,
    );
    expect(lines).toStrictEqual(
      expect.arrayContaining([
        m.plugin_granted({
          carried: usenet,
          capability: "download.usenet",
          when: whenOf(1_790_000_100),
        }),
        m.plugin_declined({ carried: usenet, capability: "download.usenet" }),
        why(usenet),
        m.plugin_waiting_handed({
          carried: indexer,
          service: "subnzb",
          capability: "indexer.search",
        }),
        m.plugin_waiting({ carried: indexer, capability: "indexer.search" }),
        why(indexer),
      ]),
    );
    expect(lines.filter((line) => line === why(usenet))).toHaveLength(1);
    expect(lines.join(" ")).not.toContain("USENET_PASS");
  });

  it("says its source is not recorded, and that it runs and fills nothing", () => {
    expect(installedLines(bare, plugins.sources ?? [])).toStrictEqual([
      m.plugin_version({ version: "0.1.0" }),
      m.plugin_from_unrecorded(),
      m.plugin_places_nothing(),
      m.plugin_fills_nothing(),
    ]);
  });
});

describe("whether a plugin's source answers", () => {
  const asked = (standing: Source["standing"]): string =>
    sourceLine({ plugin: "subtitle-fetch", from, standing });

  it("says a source that has gone cannot be updated from, and why", () => {
    expect(asked({ standing: "unreachable", why: "It is gone." })).toBe(
      m.plugin_source_unreachable({ from, why: "It is gone." }),
    );
  });

  it("says nobody asked, and why", () => {
    expect(asked({ standing: "unasked", why: "Offline." })).toBe(
      m.plugin_source_unasked({ why: "Offline." }),
    );
  });

  it("has a word for a standing it does not know", () => {
    expect(asked({ standing: "moved" } as unknown as Source["standing"])).toBe(
      m.plugin_source_other({ from }),
    );
  });
});

describe("a capability a plugin fills in place of the stack's own", () => {
  it("names the service, the plugin and the capability", () => {
    expect(
      substitutedLine({
        capability: "subtitles",
        service: "subfetch",
        plugin: "subtitle-fetch",
      }),
    ).toBe(
      m.plugin_substituted({
        capability: "subtitles",
        service: "subfetch",
        plugin: "subtitle-fetch",
      }),
    );
  });
});
