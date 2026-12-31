import { describe, expect, it } from "vitest";
import { ranLines } from "./ran";
import { wentNow } from "../api/runs";
import { fetchedAll } from "../api/subtitles";
import { subtitlesLines } from "./subtitled";
import { joinable } from "../api/invitations";
import {
  adoptedLines,
  besideLines,
  importedLines,
  replacedLines,
} from "./moved";
import {
  wouldAdopt,
  wouldImport,
  wouldReplace,
  wouldStandBeside,
} from "../api/moves";
import {
  codesOf,
  linesOf,
  type Checked,
  type Lifecycle,
  type Repaired,
  type Seeded,
  type Undone,
} from "./came";
import { gradingOf } from "./verdict";
import { handoffCodes, handoffLines } from "./handoff";
import { readyForSam } from "../api/handoffs";
import { pluggedLines } from "./plugged";
import { madeInstall } from "../api/plugs";
import { revokedLines } from "./revoked";
import { revokedGrant } from "../api/credentials";
import { madeSet } from "../api/values";
import { valuedLines } from "./values";
import { heldLines } from "./waiting";
import { carried, offer, undone } from "../api/reports";
import * as m from "../paraglide/messages.js";
import { NONE_CALLED } from "./whose";
import { overlaid } from "../api/overlays";
import { unvettedLines } from "./unvetted";
import { firstStartLines, unstoppedLines } from "./claimed";

/** A run of the checks in which nothing was found. */
const allWell: Checked = { rehearsed: false, overall: "healthy", findings: [] };

/** A start that did what it was asked and nothing else worth saying. */
const plain: Lifecycle = {
  action: "up",
  command: ["docker", "compose", "up", "-d"],
  plan: {
    dropped: [],
    filtered: [],
    footprint: { estimated_mib: 64, unestimated: [] },
    forms: ["core"],
    profiles: ["core"],
    services: ["gluetun"],
  },
  rehearsed: false,
  restarts: [],
  services: [],
  stack_edits: [],
  status: 0,
};

const said = (over: Partial<Lifecycle>): readonly string[] =>
  linesOf({ kind: "lifecycle", report: { ...plain, ...over } });

/** One service, doing what it is doing. */
const service = (
  name: string,
  state: Lifecycle["services"][number]["state"],
): Lifecycle["services"][number] => ({
  criticality: "core",
  depends_on: [],
  describes: "What it is for",
  forms: ["core"],
  id: name,
  name,
  profile: "core",
  state,
});

describe("the operator's own overlay, under what a run came to", () => {
  it("is named before the command that ran", () => {
    expect(
      said({
        unvetted: overlaid,
      }),
    ).toStrictEqual([
      unvettedLines(overlaid)[0],
      m.came_command({ command: "docker compose up -d" }),
    ]);
  });
});

describe("what a start, stop, switch, restart or fetch came to", () => {
  it("passes on what a start with fewer forms no longer looks after", () => {
    const narrowed = "lemonfiber no longer looks after the tv form.";
    expect(
      linesOf({ kind: "lifecycle", report: { ...plain, narrowed } }),
    ).toContain(narrowed);
  });

  it("says which containers it created again", () => {
    const created_again = [{ service: "jellyfin", running: false }];
    expect(
      linesOf({ kind: "lifecycle", report: { ...plain, created_again } }),
    ).toContain(m.again_did({ services: "jellyfin" }));
  });

  it("always says what ran, so it is never a matter of trust", () => {
    expect(said({})).toStrictEqual([
      m.came_command({ command: "docker compose up -d" }),
    ]);
  });

  it("says a rehearsal changed nothing", () => {
    expect(said({ rehearsed: true })).toContain(m.came_rehearsed());
  });

  // Why nothing was run is lemonfiber's sentence, and passes through as it is.
  it("says why nothing was run, in lemonfiber's words", () => {
    const held = "The stack was stopped on purpose, so nothing was started.";
    expect(said({ held })).toContain(held);
  });

  it("says nothing of why where nothing was held back", () => {
    expect(said({ held: null })).toHaveLength(1);
  });

  it("says what Compose last wrote where its command failed, and nothing where it did not", () => {
    const wrote = "network lemonfiber_default not found";
    expect(said({ compose_said: wrote })).toContain(wrote);
    expect(said({ compose_said: null })).toHaveLength(1);
  });

  it("names a status that is not the one everything going through gives", () => {
    expect(said({ status: 1 })).toContain(m.came_exit({ status: "1" }));
  });

  it("says nothing of a status that says everything went through", () => {
    expect(said({ status: 0 })).toHaveLength(1);
  });

  it.each([
    ["active", m.came_condition_active()],
    ["partial", m.came_condition_partial()],
    ["degraded", m.came_condition_degraded()],
    ["inactive", m.came_condition_inactive()],
  ] as const)("says what %s services amount to", (condition, words) => {
    expect(said({ condition })).toContain(words);
  });

  // A running lemonfiber can be wider than the contract this build knows.
  it("says so of a word for the services it does not know", () => {
    const wider = "resting" as unknown as NonNullable<Lifecycle["condition"]>;
    expect(said({ condition: wider })).toContain(m.came_condition_unknown());
  });

  it("says nothing of how the services stand where it was not said", () => {
    expect(said({ condition: null })).toHaveLength(1);
  });

  it("names what a switch started, stopped and left running", () => {
    const lines = said({
      switched: { started: ["radarr"], stopped: ["lidarr"], kept: ["gluetun"] },
    });

    expect(lines).toContain(m.came_started({ names: "radarr" }));
    expect(lines).toContain(m.came_stopped({ names: "lidarr" }));
    expect(lines).toContain(m.came_kept({ names: "gluetun" }));
  });

  it("says nothing of a switch that moved nothing", () => {
    expect(
      said({ switched: { started: [], stopped: [], kept: [] } }),
    ).toHaveLength(1);
    expect(said({ switched: null })).toHaveLength(1);
  });

  it("names the services that were not running when it finished", () => {
    const lines = said({
      services: [
        service("gluetun", "healthy"),
        service("sonarr", "failed"),
        service("radarr", "stopped"),
        service("jellyfin", "starting"),
        service("plex", "host-managed"),
        service("lidarr", "running"),
      ],
    });

    expect(lines).toContain(m.came_not_up({ names: "sonarr, radarr" }));
    expect(lines).toContain(m.came_still_starting({ names: "jellyfin" }));
    expect(lines).toHaveLength(3);
  });

  it("says each service a start held back, with everything it waits for", () => {
    const waiting = [
      {
        service: "tdarr-node",
        wants: [{ kind: "beside" as const, service: "tdarr" }],
      },
    ];
    expect(said({ waiting })).toStrictEqual(
      expect.arrayContaining([...heldLines(waiting)]),
    );
    expect(said({ waiting: [] })).toHaveLength(1);
  });

  it("says what the first start of a service came to, after what it holds back", () => {
    const first = {
      claimed: [wiring({ state: "refused", reason: "somebody else holds it" })],
      unclaimed: [{ service: "plex", why: "open still" }],
      unstopped: [{ service: "plex", because: "the engine did not answer" }],
    };
    expect(said(first)).toStrictEqual(
      expect.arrayContaining([...firstStartLines(first)]),
    );
  });

  it("names a port another project already answers on", () => {
    expect(
      said({
        port_conflicts: [{ port: 8989, held_by: "media", wanted_by: "sonarr" }],
      }),
    ).toContain(
      m.came_port_held({ port: "8989", holder: "media", wanter: "sonarr" }),
    );
  });

  it("passes on what it did about the forwarded port, in lemonfiber's words", () => {
    const forwarding = "The client was moved to port 51413.";
    expect(said({ forwarding })).toContain(forwarding);
    expect(said({ forwarding: null })).toHaveLength(1);
  });

  it("passes on why a fence went unwritten, and each fenced service held back, in lemonfiber's words", () => {
    const fencing = "The engine's host did not answer for its addresses.";
    const unfenced = [
      "qbittorrent is held back: no fence can be written for it.",
    ];
    expect(said({ fencing, unfenced })).toStrictEqual(
      expect.arrayContaining([fencing, ...unfenced]),
    );
  });

  it("passes on what a service goes without or waits for, in lemonfiber's words", () => {
    const told = {
      secured: "gluetun was started again to take up its credential.",
      unegressed: ["seerr is held back: no egress can be written for it."],
      rendering: "The engine did not say which group owns the render devices.",
      unrendered: ["jellyfin starts without the host's render devices."],
      passing: "the pass service has no image to run",
    };
    expect(said(told)).toStrictEqual(
      expect.arrayContaining([
        told.secured,
        ...told.unegressed,
        told.rendering,
        ...told.unrendered,
        m.bring_unpassed({ why: told.passing }),
      ]),
    );
    expect(said({ secured: null, rendering: null })).toHaveLength(1);
  });

  it("names a stack file that was changed by hand and left as it was", () => {
    expect(
      said({ stack_edits: [{ path: "compose.yaml", diff: "" }] }),
    ).toContain(m.came_edited({ path: "compose.yaml" }));
  });
});

/** A wiring pass that attempted nothing. */
const quiet: Seeded = { assessment: "assessed", rehearsed: false, wirings: [] };

const wiring = (
  state: Seeded["wirings"][number]["state"],
  connection = "SABnzbd into Sonarr",
): Seeded["wirings"][number] => ({
  connection,
  severity: { severity: "informational" },
  state,
});

const seeded = (over: Partial<Seeded>): readonly string[] =>
  linesOf({ kind: "seed", report: { ...quiet, ...over } });

describe("what wiring the programs to each other came to", () => {
  it("says nothing where nothing was attempted", () => {
    expect(seeded({})).toStrictEqual([]);
  });

  it("says a rehearsal changed nothing", () => {
    expect(seeded({ rehearsed: true })).toStrictEqual([m.came_rehearsed()]);
  });

  it("says a change by hand could not be told apart without the record", () => {
    expect(seeded({ assessment: "unassessable" })).toStrictEqual([
      m.came_unassessable(),
    ]);
  });

  it("says a connection that breaks the stack is broken, in its own words", () => {
    const lines = seeded({
      wirings: [
        {
          connection: "Prowlarr into Sonarr",
          severity: {
            severity: "warning",
            breakage: "Sonarr cannot search.",
            remediation: "Run the wiring again once Prowlarr answers.",
          },
          state: { state: "failed", detail: "401 Unauthorized" },
        },
      ],
    });

    expect(lines).toStrictEqual([
      m.came_wiring_broken({
        connection: "Prowlarr into Sonarr",
        breakage: "Sonarr cannot search.",
        remediation: "Run the wiring again once Prowlarr answers.",
      }),
      m.came_wiring_failed({
        connection: "Prowlarr into Sonarr",
        detail: "401 Unauthorized",
      }),
    ]);
  });

  it("puts both values of a conflict beside each other, and leaves it", () => {
    expect(
      seeded({
        wirings: [wiring({ state: "conflicted", yours: "8080", ours: "8989" })],
      }),
    ).toStrictEqual([
      m.came_wiring_conflicted({
        connection: "SABnzbd into Sonarr",
        yours: "8080",
        ours: "8989",
      }),
    ]);
  });

  it("says a value cleared by hand was cleared", () => {
    expect(
      seeded({
        wirings: [wiring({ state: "conflicted", yours: null, ours: "8989" })],
      }),
    ).toStrictEqual([
      m.came_wiring_conflicted({
        connection: "SABnzbd into Sonarr",
        yours: m.came_value_cleared(),
        ours: "8989",
      }),
    ]);
  });

  it.each([
    [
      { state: "observed", reason: "I run this one" },
      m.came_wiring_observed({
        connection: "SABnzbd into Sonarr",
        reason: "I run this one",
      }),
    ],
    [
      { state: "skipped", reason: "Sonarr is not up yet" },
      m.came_wiring_skipped({
        connection: "SABnzbd into Sonarr",
        reason: "Sonarr is not up yet",
      }),
    ],
    [
      { state: "refused", reason: "Two services share one folder" },
      m.came_wiring_refused({
        connection: "SABnzbd into Sonarr",
        reason: "Two services share one folder",
      }),
    ],
    [
      { state: "unmatched", reason: "NZBGet names no adapter" },
      m.came_wiring_unmatched({
        connection: "SABnzbd into Sonarr",
        reason: "NZBGet names no adapter",
      }),
    ],
    [
      {
        state: "not-granted",
        credential: "LIBRARY_CURATE_TV_API_KEY",
        cure: "lemonfiber credentials grant comic-shelf LIBRARY_CURATE_TV_API_KEY",
      },
      m.came_wiring_not_granted({
        connection: "SABnzbd into Sonarr",
        credential: "LIBRARY_CURATE_TV_API_KEY",
        cure: "lemonfiber credentials grant comic-shelf LIBRARY_CURATE_TV_API_KEY",
      }),
    ],
    [
      { state: "left-off", reason: "Somebody switched it off there" },
      m.came_wiring_left_off({
        connection: "SABnzbd into Sonarr",
        reason: "Somebody switched it off there",
      }),
    ],
    [
      { state: "restarted", service: "sonarr" },
      m.came_wiring_restarted({
        connection: "SABnzbd into Sonarr",
        service: "sonarr",
      }),
    ],
    [
      { state: "kept", path: "recyclarr/recyclarr.yml" },
      m.came_wiring_kept({
        connection: "SABnzbd into Sonarr",
        path: "recyclarr/recyclarr.yml",
      }),
    ],
  ] as const)("says why %j, in the words given", (state, words) => {
    expect(seeded({ wirings: [wiring(state)] })).toStrictEqual([words]);
  });

  it.each([
    ["drifted", m.came_wiring_drifted],
    ["stale", m.came_wiring_stale],
    ["wired", m.came_wiring_wired],
    ["would-wire", m.came_wiring_would],
    ["would-adopt", m.came_wiring_would_adopt],
    ["adopted", m.came_wiring_adopted],
    ["would-take-back", m.came_wiring_would_take_back],
    ["taken-back", m.came_wiring_taken_back],
    ["already-wired", m.came_wiring_already],
    ["unmanaged", m.came_wiring_unmanaged],
  ] as const)(
    "names every connection that came out %s at once",
    (state, words) => {
      expect(
        seeded({
          wirings: [
            wiring({ state }, "A into B"),
            wiring({ state }, "C into D"),
          ],
        }),
      ).toStrictEqual([words({ connections: "A into B, C into D" })]);
    },
  );

  it("says what a connection restarting left as it was, in the words given", () => {
    expect(
      seeded({
        wirings: [
          wiring({
            state: "restarted",
            service: "sonarr",
            left: "tdarr-node, which waits for a secret",
          }),
        ],
      }),
    ).toStrictEqual([
      m.came_wiring_restarted_left({
        connection: "SABnzbd into Sonarr",
        service: "sonarr",
        left: "tdarr-node, which waits for a secret",
      }),
    ]);
  });

  it("says each service a stop of a part it could not claim left running", () => {
    const unstopped = [
      { service: "plex", because: "the engine did not answer" },
    ];
    expect(seeded({ unstopped })).toStrictEqual([...unstoppedLines(unstopped)]);
  });

  // A running lemonfiber can be wider than the contract this build knows.
  it("names a connection that turned out in a way it has no words for", () => {
    const wider = {
      state: "pondered",
    } as unknown as Seeded["wirings"][number]["state"];

    expect(seeded({ wirings: [wiring(wider)] })).toStrictEqual([
      m.came_wiring_other({ connections: "SABnzbd into Sonarr" }),
    ]);
  });
});

describe("what handing somebody a device came to", () => {
  it("says what running a service now came to", () => {
    expect(linesOf({ kind: "ran", report: wentNow })).toStrictEqual(
      ranLines(wentNow),
    );
  });

  it("says what fetching subtitles came to", () => {
    expect(linesOf({ kind: "subtitles", report: fetchedAll })).toStrictEqual(
      subtitlesLines(fetchedAll),
    );
  });

  it("says where it stands, as the panel under their name does", () => {
    expect(linesOf({ kind: "handoff", report: readyForSam })).toStrictEqual(
      handoffLines(readyForSam),
    );
  });
});

describe("what acting on a plugin came to", () => {
  it("says it as the plugins panel does", () => {
    expect(linesOf({ kind: "plugins", report: madeInstall })).toStrictEqual(
      pluggedLines(madeInstall, NONE_CALLED),
    );
  });
});

describe("what ending a grant came to", () => {
  it("says it as the credentials panel does", () => {
    expect(
      linesOf({ kind: "credentials", report: revokedGrant }),
    ).toStrictEqual(revokedLines(revokedGrant));
  });
});

describe("what moving the settings came to", () => {
  it("says it as the settings panel does", () => {
    expect(linesOf({ kind: "settings", report: madeSet })).toStrictEqual(
      valuedLines(madeSet),
    );
  });
});

describe("an outcome nothing here reads", () => {
  it("says so, rather than reading as though the work came to nothing", () => {
    expect(linesOf({ kind: "unread" })).toStrictEqual([m.came_unread()]);
  });
});

describe("what a run of the checks came to", () => {
  it("says the run's own grading, and where its findings are", () => {
    expect(linesOf({ kind: "doctor", report: allWell })).toStrictEqual([
      gradingOf("healthy").lead,
      m.came_checks_shown(),
    ]);
  });
});

/** What a repair came to, with every list empty unless said otherwise. */
const repaired = (over: Partial<Repaired>): readonly string[] =>
  linesOf({
    kind: "repair",
    report: {
      acted: true,
      agreement: "offer-1",
      beyond: [],
      mended: [],
      offered: [],
      rehearsed: false,
      ...over,
    },
  });

/** One repair carried out, turned out as given. */
const mendedAs = (
  outcome: Repaired["mended"][number]["outcome"],
): Repaired["mended"][number] => ({
  outcome,
  repair: {
    check: "services.health",
    does: "Restart prowlarr.",
    effects: [],
    reversible: false,
  },
});

describe("what could be put right, or what putting it right came to", () => {
  // The offer is what is read before agreeing, so each repair in it is said
  // with what it would do.
  it("says each repair an offer holds, and what it would do", () => {
    expect(linesOf({ kind: "repair", report: offer })).toStrictEqual(
      offer.offered.map((one) =>
        m.came_repair_offered({ check: one.check, does: one.does }),
      ),
    );
  });

  it("says nothing of an offer once the repairs were carried out", () => {
    expect(repaired({ acted: true, offered: offer.offered })).toStrictEqual([
      m.came_repair_nothing(),
    ]);
  });

  it.each([
    [{ outcome: "fixed" }, m.came_repair_fixed({ check: "services.health" })],
    [
      { outcome: "fix_failed" },
      m.came_repair_fix_failed({ check: "services.health" }),
    ],
    [
      { outcome: "stopped", leaving: "prowlarr is stopped." },
      m.came_repair_stopped({
        check: "services.health",
        leaving: "prowlarr is stopped.",
      }),
    ],
    [
      { outcome: "declined" },
      m.came_repair_declined({ check: "services.health" }),
    ],
    [
      { outcome: "would_overwrite" },
      m.came_repair_would_overwrite({ check: "services.health" }),
    ],
    [
      { outcome: "unmanaged" },
      m.came_repair_unmanaged({ check: "services.health" }),
    ],
  ] as const)(
    "says what a repair that came out %j came to",
    (outcome, words) => {
      expect(repaired({ mended: [mendedAs(outcome)] })).toStrictEqual([words]);
    },
  );

  // A running lemonfiber can be wider than the contract this build knows.
  it("says so of a repair that turned out in a way it has no words for", () => {
    const wider = {
      outcome: "pondered",
    } as unknown as Repaired["mended"][number]["outcome"];

    expect(repaired({ mended: [mendedAs(wider)] })).toStrictEqual([
      m.came_repair_unknown({ check: "services.health" }),
    ]);
  });

  it("says what has been tried too often, with what is left to do", () => {
    expect(carried.beyond).toHaveLength(1);
    expect(linesOf({ kind: "repair", report: carried })).toContain(
      m.came_repair_beyond({
        check: "network.tunnel",
        action: "Check the provider's account is still active.",
      }),
    );
  });

  it("says there was nothing to put right, rather than nothing at all", () => {
    expect(repaired({ acted: false })).toStrictEqual([m.came_repair_nothing()]);
  });
});

/** What putting back came to, with every list empty unless said otherwise. */
const putBackAs = (over: Partial<Undone>): readonly string[] =>
  linesOf({
    kind: "undo",
    report: { rehearsed: false, reversed: [], left: [], ...over },
  });

/** A credential of another service granted to a plugin, as the journal names it. */
const grant = {
  at: 1_767_225_600,
  credential: "sonarr.api_key",
  for: "subtitles",
  of: "sonarr",
};

/** That credential, and whose it is, as a line names it. */
const sonarrKey = m.grant_carries({
  credential: "sonarr.api_key",
  of: "sonarr",
});

describe("what putting the last repair back came to", () => {
  it("says what went back and what did not, in the words given", () => {
    expect(linesOf({ kind: "undo", report: undone })).toStrictEqual([
      m.came_undo_reversed({ target: "sonarr", does: m.came_undo_restore() }),
      m.came_undo_left({
        target: "radarr",
        because: "Radarr is not answering, so nothing could be put back there.",
      }),
    ]);
  });

  it("says a rehearsal changed nothing", () => {
    expect(putBackAs({ rehearsed: true })).toStrictEqual([m.came_rehearsed()]);
  });

  it("says what went back and still left something behind", () => {
    expect(
      putBackAs({
        noted: [{ target: "data root", because: "The library stays moved." }],
      }),
    ).toStrictEqual([
      m.came_undo_noted({
        target: "data root",
        because: "The library stays moved.",
      }),
    ]);
  });

  it.each([
    [{ does: "remove", id: "7", resource: "indexer" }, m.came_undo_remove()],
    [
      { does: "restore", key: "k", value: null, wrote: "w" },
      m.came_undo_restore(),
    ],
    [{ does: "delete", path: "/tmp/x" }, m.came_undo_delete()],
    [
      { does: "withdraw", key: "k", owner: "o", path: "p", written: 1 },
      m.came_undo_withdraw(),
    ],
    [{ does: "repin", current: "2", previous: "1" }, m.came_undo_repin()],
    [
      {
        does: "reconfigure",
        field: "f",
        id: "1",
        resource: "r",
        value: null,
      },
      m.came_undo_reconfigure(),
    ],
    [
      { does: "rewind", path: "p", previous: "old", written: 1 },
      m.came_undo_rewind(),
    ],
    [{ does: "revoke", name: "ha" }, m.came_undo_revoke()],
    [{ does: "reinstate", name: "ha" }, m.came_undo_reinstate()],
    [
      { does: "revoke-device", name: "Pixel · 3f2a" },
      m.came_undo_revoke_device(),
    ],
    [
      { does: "reinstate-device", name: "Pixel · 3f2a" },
      m.came_undo_reinstate_device(),
    ],
    [
      { does: "push-endpoint", name: "Pixel · 3f2a" },
      m.came_undo_push_endpoint(),
    ],
    [{ does: "rehold", name: "sonarr.api_key" }, m.came_undo_rehold()],
    [{ does: "resettle", name: "sonarr.url" }, m.came_undo_resettle()],
    [
      { does: "regrant", give: true, plugin: "subfetch", grant },
      m.came_undo_regrant_give({ plugin: "subfetch", carried: sonarrKey }),
    ],
    [
      { does: "regrant", give: false, plugin: "subfetch", grant },
      m.came_undo_regrant_end({ plugin: "subfetch", carried: sonarrKey }),
    ],
    [
      { does: "move-back", from: "/srv/sonarr", to: "/data/sonarr" },
      m.came_undo_move_back(),
    ],
    [
      { does: "keep-copy", volume: "sonarr-config", to: "/data/sonarr" },
      m.came_undo_keep_copy(),
    ],
    [{ does: "leave", path: "compose.override.yml" }, m.came_undo_leave()],
    [{ does: "let-in", member: "Kit" }, m.came_undo_let_in()],
    [
      { does: "rename-back", from: "JELLYFIN_MODE", to: "MEDIA_SERVER_MODE" },
      m.came_undo_rename_back(),
    ],
    [{ does: "unreplaced", service: "jellyfin" }, m.came_undo_unreplaced()],
    [{ does: "unrepinned" }, m.came_undo_unrepinned()],
    [{ does: "keep-metadata", serial: 74 }, m.came_undo_keep_metadata()],
    [{ does: "unsynced", curator: "radarr" }, m.came_undo_unsynced()],
    [{ does: "unrouted", service: "jellyfin" }, m.came_undo_unrouted()],
    [
      {
        does: "reseed",
        path: "config/settings.yml",
        plugin: "subfetch",
        secret: "api_key",
        written: 7,
      },
      m.came_undo_reseed(),
    ],
    [{ does: "unmoved", service: "gluetun" }, m.came_undo_unmoved()],
    [
      { does: "regrab", kind: "movies", release: "a1b2c3", title: 42 },
      m.came_undo_regrab(),
    ],
    [
      { does: "leave-cleaned", path: "/media/movies/Sintel (2010)/Sintel.mkv" },
      m.came_undo_leave_cleaned(),
    ],
    [
      {
        does: "unask",
        unit: { medium: "music", unit: "album" },
        reference: "112",
        kept: "music-7",
        whole: true,
      },
      m.came_undo_unask_whole(),
    ],
    [
      {
        does: "unask",
        unit: { medium: "books", unit: "series" },
        reference: "40",
        kept: "books-3",
        whole: false,
      },
      m.came_undo_unask_kept(),
    ],
    [
      { does: "run", service: "sonarr", running: true },
      m.came_undo_run_start(),
    ],
    [
      { does: "run", service: "sonarr", running: false },
      m.came_undo_run_stop(),
    ],
    [
      { does: "pondered" } as unknown as Undone["reversed"][number]["action"],
      m.came_undo_other(),
    ],
  ] as const)("says what putting back %j did", (action, does) => {
    expect(
      putBackAs({ reversed: [{ target: "sonarr", action }] }),
    ).toStrictEqual([m.came_undo_reversed({ target: "sonarr", does })]);
  });

  it("says there was nothing to put back, rather than nothing at all", () => {
    expect(putBackAs({})).toStrictEqual([m.came_undo_nothing()]);
  });
});

describe("what acting on a setup already here came to", () => {
  it("is read by the reader for each act", () => {
    expect(linesOf({ kind: "adoption", report: wouldAdopt })).toStrictEqual(
      adoptedLines(wouldAdopt),
    );
    expect(linesOf({ kind: "beside", report: wouldStandBeside })).toStrictEqual(
      besideLines(wouldStandBeside),
    );
    expect(linesOf({ kind: "import", report: wouldImport })).toStrictEqual(
      importedLines(wouldImport),
    );
    expect(
      linesOf({ kind: "replacement", report: wouldReplace }),
    ).toStrictEqual(replacedLines(wouldReplace));
  });
});

describe("what a record of finished work hands to somebody", () => {
  it("is what a hand-off hands over, and nothing else", () => {
    expect(codesOf({ kind: "invitation", report: joinable })).toStrictEqual([]);
    expect(codesOf({ kind: "handoff", report: readyForSam })).toStrictEqual(
      handoffCodes(readyForSam),
    );
    expect(codesOf({ kind: "adoption", report: wouldAdopt })).toStrictEqual([]);
  });
});
