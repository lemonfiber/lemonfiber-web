import { describe, expect, it } from "vitest";
import {
  describedLines,
  grantingLine,
  pairLines,
  pluggedLines,
  reachesLines,
  recipeLines,
  removalLines,
  takingLines,
  titleOfPlug,
  updateLines,
  verificationLines,
  type PluginInstall,
  type PluginTaking,
  type PluginUpdate,
  type Plugs,
} from "./plugged";
import { writesLines } from "./placing";
import { everyPlugging } from "./plugging";
import { installedLines } from "./plugins";
import { undoLines } from "./undone";
import { heldLines } from "./waiting";
import {
  guarding,
  installed,
  installOffer,
  kept,
  madeInstall,
  readInstall,
  released,
  signIn,
  wouldInstall,
  wouldInstallWaiting,
  wouldRemove,
  wouldUpdate,
  wouldUpdateData,
  crossing,
  carried,
  endedCarried,
} from "../api/plugs";
import { endedLines } from "./ended";
import { plugins } from "../api/installs";
import * as m from "../paraglide/messages.js";
import { NONE_CALLED } from "./whose";
import { overlaid } from "../api/overlays";
import { unvettedLines } from "./unvetted";

/** An install that writes, reaches and declares nothing. */
const bare: PluginInstall = {
  asks: [],
  changes: [],
  overrides: [],
  contests: [],
  standing_by: [],
  proofs: [],
  recipes_ran: [],
  recorded: false,
  restarts: [],
  taking: [],
  granting: [],
  sharing: [],
  waiting: [],
  would: { plugin: "hand-rolled", version: "0.1.0", services: [] },
};

describe("what a record of an act on a plugin is headed", () => {
  it.each(everyPlugging)("heads %s with what it is doing", (doing) => {
    expect(titleOfPlug(doing)).not.toBe("");
  });
});

describe("what a service taking a privileged shape is given", () => {
  it("names the shape, each kernel capability and device, and what approving it is written as", () => {
    expect(takingLines(guarding)).toStrictEqual([
      m.plug_taking({ service: "tunnel", shape: "egress-guard" }),
      m.plug_taking_grants({ service: "tunnel", grants: "NET_ADMIN" }),
      m.plug_taking_devices({ service: "tunnel", devices: "/dev/net/tun" }),
      m.plug_approval({ approval: "egress-guard@tunnel" }),
    ]);
  });

  it("says a service joining the group that owns its devices does", () => {
    const rendering: PluginTaking = {
      service: "server",
      shape: "render",
      grants: [],
      devices: ["/dev/dri/renderD128"],
      grouped: true,
      approval: "render@server",
    };
    expect(takingLines(rendering)).toStrictEqual([
      m.plug_taking({ service: "server", shape: "render" }),
      m.plug_taking_devices({
        service: "server",
        devices: "/dev/dri/renderD128",
      }),
      m.plug_taking_grouped({ service: "server" }),
      m.plug_approval({ approval: "render@server" }),
    ]);
  });

  it("leaves out a line for what it is not given", () => {
    expect(takingLines({ ...guarding, grants: [], devices: [] })).toStrictEqual(
      [
        m.plug_taking({ service: "tunnel", shape: "egress-guard" }),
        m.plug_approval({ approval: "egress-guard@tunnel" }),
      ],
    );
  });
});

describe("what an install would write", () => {
  it("names every change where it lands, then each setting it changes", () => {
    expect(writesLines(wouldInstall)).toStrictEqual([
      m.plug_writes_directory({ path: "/srv/lemonfiber/plugins/subfetch" }),
      m.plug_writes_document({ path: "/srv/lemonfiber/compose/subfetch.yml" }),
      m.plug_writes_upstream({ path: "/srv/lemonfiber/proxy/routes.conf" }),
      m.plug_overrides({
        setting: "bazarr.enabled",
        why: "It fetches subtitles itself.",
      }),
    ]);
  });

  it("names a key it writes for one of the plugin's services", () => {
    const keyed: PluginInstall = {
      ...bare,
      changes: [
        {
          path: "/srv/lemonfiber/plugins/subfetch/key",
          puts: "key",
          placeholders: [],
        },
      ],
    };
    expect(writesLines(keyed)).toStrictEqual([
      m.plug_writes_key({ path: "/srv/lemonfiber/plugins/subfetch/key" }),
    ]);
  });

  it("names a secrets file it writes for one of the plugin's services", () => {
    const secreted: PluginInstall = {
      ...bare,
      changes: [
        {
          path: "/srv/lemonfiber/plugins/subfetch/secrets",
          puts: "secrets",
          placeholders: [],
        },
      ],
    };
    expect(writesLines(secreted)).toStrictEqual([
      m.plug_writes_secrets({
        path: "/srv/lemonfiber/plugins/subfetch/secrets",
      }),
    ]);
  });

  it("names a file it ships for one of its services, and what one signs in to the service behind it with", () => {
    const shipped: PluginInstall = {
      ...bare,
      changes: [
        {
          path: "/srv/lemonfiber/config/subfetch/app.yml",
          puts: "starting",
          placeholders: [],
        },
        {
          path: "/srv/lemonfiber/config/subfetch-adapter/upstream.json",
          puts: "upstream",
          placeholders: [],
        },
      ],
    };
    expect(writesLines(shipped)).toStrictEqual([
      m.plug_writes_starting({
        path: "/srv/lemonfiber/config/subfetch/app.yml",
      }),
      m.plug_writes_upstream({
        path: "/srv/lemonfiber/config/subfetch-adapter/upstream.json",
      }),
    ]);
  });

  it("says each secret it puts into a starting file where the file names one, and in what form, never its value", () => {
    const seeded: PluginInstall = {
      ...bare,
      changes: [
        {
          path: "/srv/lemonfiber/config/subfetch/app.yml",
          puts: "starting",
          placeholders: [
            { secret: "api_key", form: "plain" },
            { secret: "admin_password", form: "pbkdf2" },
          ],
        },
      ],
    };
    const path = "/srv/lemonfiber/config/subfetch/app.yml";
    expect(writesLines(seeded)).toStrictEqual([
      m.plug_writes_starting({ path }),
      m.plug_writes_placeholder({
        path,
        secret: "api_key",
        form: m.plug_placeholder_form_plain(),
      }),
      m.plug_writes_placeholder({
        path,
        secret: "admin_password",
        form: m.plug_placeholder_form_pbkdf2(),
      }),
    ]);
  });

  it("says a change it has no word for as that, and an install writing nothing as that", () => {
    const odd = {
      ...bare,
      changes: [
        {
          path: "/x",
          puts: "link" as unknown as "upstream",
          placeholders: [],
        },
      ],
    };
    expect(writesLines(odd)).toStrictEqual([
      m.plug_writes_other({ path: "/x" }),
    ]);
    expect(writesLines(bare)).toStrictEqual([m.plug_writes_nothing()]);
  });

  it("name each adapter that writes the files of the service it fronts, that service and where", () => {
    const adapter = "kavita-adapter";
    const sharing = [{ adapter, upstream: "kavita", at: "/upstream/config" }];
    const bare = { ...wouldInstall, changes: [], overrides: [], sharing };
    expect(writesLines(bare)).toStrictEqual([
      m.plug_writes_nothing(),
      m.plug_shares_files({
        adapter,
        upstream: "kavita",
        at: "/upstream/config",
      }),
    ]);
  });
});

describe("what an install would reach", () => {
  it("says how each service is reached, where its recipes go and what it holds", () => {
    expect(reachesLines(wouldInstall)).toStrictEqual([
      m.plug_reached_household({
        service: "subfetch",
        hostname: "subs.home",
        port: "8080",
      }),
      m.plug_reached_loopback({ service: "subfetch-worker", port: "9090" }),
      m.plug_reached_none({ service: "subfetch-cron" }),
      m.plug_reaches({ destinations: "opensubtitles" }),
      m.plug_secret({
        id: "account",
        of: "opensubtitles",
        why: "To sign in for more answers.",
      }),
    ]);
  });

  it("says a plugin reaching nowhere outside the stack does not", () => {
    expect(reachesLines(bare)).toStrictEqual([m.plug_reaches_nothing()]);
  });
});

describe("how an install is proved", () => {
  it("names each proof, what it establishes and why, and that the checks run once it is in place", () => {
    expect(verificationLines(wouldInstall)).toStrictEqual([
      m.plug_proof_of({
        proof: "answers",
        asks: "GET /health",
        of: "subfetch",
      }),
      "The fetcher answers.",
      "A fetcher that does not answer fetches nothing.",
      m.plug_proof({ proof: "lists", asks: "GET /languages" }),
      "It lists the languages it fetches.",
      "The language setting is chosen from this list.",
      m.plug_verified_after(),
    ]);
  });

  it("says what each proof came to, what it was asked of, and what the checks made of it", () => {
    const asked = (
      came_to: NonNullable<PluginInstall["proofs"][number]["came_to"]>,
    ): PluginInstall["proofs"][number] => ({
      proof: "p",
      asks: "GET /",
      establishes: "e",
      why: "w",
      came_to,
    });
    const ran: PluginInstall = {
      ...bare,
      against: "recordings",
      proofs: [
        asked({ outcome: "passed" }),
        asked({ outcome: "failed", faults: ["status 500", "no body"] }),
        asked({ outcome: "unproven", why: "No recording." }),
        asked({ outcome: "open", why: "The pairing code was never entered." }),
        asked({ outcome: "failing-as-declared", declared: [] }),
        asked({ outcome: "odd" } as unknown as { outcome: "passed" }),
      ],
      verified: {
        broke: [{ now: { title: "Subtitles found" } }],
        unsettled: [{ now: { title: "Disk space" } }],
      } as unknown as NonNullable<PluginInstall["verified"]>,
    };
    const lines = verificationLines(ran);
    expect(lines).toContain(m.plug_proof_passed({ proof: "p" }));
    expect(lines).toContain(
      m.plug_proof_failed({ proof: "p", faults: "status 500 no body" }),
    );
    expect(lines).toContain(
      m.plug_proof_unproven({ proof: "p", why: "No recording." }),
    );
    expect(lines).toContain(
      m.plug_proof_open({
        proof: "p",
        why: "The pairing code was never entered.",
      }),
    );
    expect(lines).toContain(m.plug_proof_declared({ proof: "p", count: 0 }));
    expect(lines).toContain(m.plug_proof_other({ proof: "p" }));
    expect(lines).toContain(m.plug_against_recordings());
    expect(lines).toContain(m.plug_broke({ title: "Subtitles found" }));
    expect(lines).toContain(m.plug_unsettled({ title: "Disk space" }));
  });

  it("says a plugin with no proof has none, and checks that read as before do", () => {
    const clean: PluginInstall = {
      ...bare,
      against: "service",
      verified: { broke: [], unsettled: [] },
    };
    expect(verificationLines(clean)).toStrictEqual([
      m.plug_proofs_none(),
      m.plug_against_service(),
      m.plug_verified_clean(),
    ]);
  });
});

describe("each recipe and each value it could carry", () => {
  it("says why a recipe runs and every call it makes, in the API it reaches or outside any", () => {
    expect(recipeLines(signIn)).toStrictEqual([
      "Without an account the service answers ten times a day.",
      m.plug_step({
        method: "GET",
        path: "/api/v3/config",
        to: "sonarr",
        native: "servarr",
      }),
      m.plug_step_outside({
        method: "POST",
        path: "/login",
        to: "opensubtitles",
      }),
    ]);
    expect(recipeLines({ ...signIn, steps: [], pairs: [] })).toStrictEqual([
      signIn.why,
      m.plug_pairs_none(),
    ]);
  });

  it("says when a recipe runs where it is not as part of the install or the update", () => {
    const bare = { ...signIn, steps: [], pairs: [] };
    expect(recipeLines({ ...bare, on: "demand" })).toStrictEqual([
      signIn.why,
      m.plug_recipe_on_demand(),
      m.plug_pairs_none(),
    ]);
    expect(recipeLines({ ...bare, on: "claim" })).toStrictEqual([
      signIn.why,
      m.plug_recipe_on_claim(),
      m.plug_pairs_none(),
    ]);
    expect(recipeLines({ ...bare, on: "install" })).toStrictEqual([
      signIn.why,
      m.plug_pairs_none(),
    ]);
  });

  it("says a recipe runs at a time this page has no word for, beside why it runs", () => {
    const bare = { ...signIn, steps: [], pairs: [] };
    const wider = { ...bare, on: "nightly" } as unknown as typeof bare;
    expect(recipeLines(wider)).toStrictEqual([
      signIn.why,
      m.plug_recipe_on_unrecognised(),
      m.plug_pairs_none(),
    ]);
  });

  it("says a released value's service and why it leaves, and what approving it is written as", () => {
    expect(pairLines(released)).toStrictEqual([
      m.plug_pair({
        value: "api_key",
        to: "opensubtitles",
        origin: "credential-store",
      }),
      m.plug_release_from({
        value: "api_key",
        from: "sonarr",
        release: "The subtitle service needs the key to answer.",
      }),
      m.plug_approval({ approval: "api_key@opensubtitles" }),
    ]);
  });

  it("says a value nobody owns as carried, and a release with no service named", () => {
    expect(pairLines(kept)).toStrictEqual([
      m.plug_pair_unowned({ value: "language", to: "subfetch" }),
    ]);
    expect(pairLines({ ...kept, release: "It leaves." })).toStrictEqual([
      m.plug_pair_unowned({ value: "language", to: "subfetch" }),
      m.plug_release({ value: "language", release: "It leaves." }),
    ]);
  });
});

describe("what the plugin is", () => {
  it("says what it does and where it comes from, then what it declares", () => {
    expect(describedLines(wouldInstall, NONE_CALLED)).toStrictEqual([
      ...installedLines(wouldInstall.would, []),
      m.plug_license({ license: "MIT" }),
      m.plug_upstream({ upstream: "example.org/subtitle-fetch" }),
      m.plug_reviewed_not(),
      m.plug_claims({ claims: "subtitles" }),
    ]);
  });

  it("says whether somebody reviewed it, and leaves out what it did not declare", () => {
    const declared = {
      ...bare,
      would: { ...bare.would, declared: { reviewed: true, claims: [] } },
    };
    expect(describedLines(declared, NONE_CALLED)).toStrictEqual([
      ...installedLines(bare.would, []),
      m.plug_reviewed(),
    ]);
    const silent = { ...bare, would: { ...bare.would, declared: {} } };
    expect(describedLines(silent, NONE_CALLED)).toStrictEqual([
      ...installedLines(bare.would, []),
      m.plug_reviewed_not(),
    ]);
    expect(describedLines(bare, NONE_CALLED)).toStrictEqual(
      installedLines(bare.would, []),
    );
  });
});

describe("what an update or a removal would come to", () => {
  it("says the versions on either side, what stops, and what goes back", () => {
    expect(updateLines(wouldUpdate, NONE_CALLED)).toStrictEqual([
      m.plug_update({ plugin: "subtitle-fetch", from: "1.4.0", to: "1.5.0" }),
      m.plug_interrupts({ services: "subfetch" }),
      ...undoLines(wouldUpdate.went_back, NONE_CALLED),
    ]);
  });

  it("says for each service whose data it changes until when an undo puts it back, or what leads back instead", () => {
    const { steps = [] } = wouldUpdateData;
    const [back, oneWay] = steps;
    expect(steps).toHaveLength(2);
    const lines = updateLines(wouldUpdateData, NONE_CALLED);
    expect(lines.slice(2, 4)).toStrictEqual([
      m.came_update_step({
        service: "subfetch",
        from: "1.4.0",
        to: "1.5.0",
        jump: m.came_update_minor(),
        because: back?.because ?? "",
      }),
      m.came_update_one_way({
        service: "subfetch-index",
        from: "7.1",
        to: "8.0",
        jump: m.came_update_major(),
        because: oneWay?.because ?? "",
      }),
    ]);
  });

  it("says each starting file whose placeholders the new version changes, what each version names, and that the file here is left as it is", () => {
    const reshipping: PluginUpdate = {
      ...wouldUpdate,
      reshipped: [
        {
          path: "/srv/lemonfiber/config/subfetch/app.yml",
          was: [{ secret: "api_key", form: "plain" }],
          becomes: [
            { secret: "api_key", form: "plain" },
            { secret: "admin_password", form: "pbkdf2" },
          ],
        },
        {
          path: "/srv/lemonfiber/config/subfetch/old.yml",
          was: [{ secret: "token", form: "plain" }],
          becomes: [],
        },
      ],
    };
    expect(updateLines(reshipping, NONE_CALLED)).toStrictEqual([
      m.plug_update({ plugin: "subtitle-fetch", from: "1.4.0", to: "1.5.0" }),
      m.plug_interrupts({ services: "subfetch" }),
      m.plug_reshipped({ path: "/srv/lemonfiber/config/subfetch/app.yml" }),
      m.plug_reshipped_was(),
      m.plug_placeholder({
        secret: "api_key",
        form: m.plug_placeholder_form_plain(),
      }),
      m.plug_reshipped_becomes(),
      m.plug_placeholder({
        secret: "api_key",
        form: m.plug_placeholder_form_plain(),
      }),
      m.plug_placeholder({
        secret: "admin_password",
        form: m.plug_placeholder_form_pbkdf2(),
      }),
      m.plug_reshipped({ path: "/srv/lemonfiber/config/subfetch/old.yml" }),
      m.plug_reshipped_was(),
      m.plug_placeholder({
        secret: "token",
        form: m.plug_placeholder_form_plain(),
      }),
      m.plug_reshipped_becomes(),
      m.plug_placeholders_none(),
      ...undoLines(reshipping.went_back, NONE_CALLED),
    ]);
  });

  it("says that what a removal stops does not come back", () => {
    const lines = removalLines(
      { ...wouldRemove, interrupts: ["subfetch"] },
      NONE_CALLED,
    );
    expect(lines[0]).toBe(m.plug_interrupts_ended({ services: "subfetch" }));
  });

  it("says what a removal stops and leaves with nothing filling it", () => {
    expect(removalLines(wouldRemove, NONE_CALLED)).toStrictEqual([
      m.plug_interrupts_none(),
      m.plug_leaves({ capability: "subtitles", plugin: "subtitle-fetch" }),
      ...undoLines(wouldRemove.went_back, NONE_CALLED),
    ]);
  });
});

describe("what a record of an act on a plugin came to", () => {
  it("says a reading wrote nothing, and names it", () => {
    expect(pluggedLines(readInstall, NONE_CALLED)).toStrictEqual([
      m.came_rehearsed(),
      m.plug_offer_named({ offer: installOffer }),
    ]);
    expect(
      pluggedLines({ ...readInstall, agreement: null }, NONE_CALLED),
    ).toStrictEqual([m.came_rehearsed()]);
  });

  it("names the operator's own overlay after what an act that ran came to, and not on a reading", () => {
    expect(
      pluggedLines(
        {
          ...madeInstall,
          unvetted: overlaid,
        },
        NONE_CALLED,
      ).at(-1),
    ).toBe(unvettedLines(overlaid)[0]);
    expect(
      pluggedLines(
        {
          ...readInstall,
          unvetted: overlaid,
        },
        NONE_CALLED,
      ),
    ).toStrictEqual(pluggedLines(readInstall, NONE_CALLED));
  });

  it("says an install that ran was installed, and what each recipe did", () => {
    expect(pluggedLines(madeInstall, NONE_CALLED)).toStrictEqual([
      m.plug_installed({ plugin: "subtitle-fetch", version: "1.4.0" }),
      m.plug_recipe_held({ recipe: "sign-in" }),
    ]);
  });

  it("says what an install or an update that ran left held back, and how to give a setting", () => {
    const { waiting } = wouldInstallWaiting;
    expect(
      pluggedLines(
        {
          ...madeInstall,
          install: { ...installed, waiting },
        },
        NONE_CALLED,
      ),
    ).toStrictEqual([
      m.plug_installed({ plugin: "subtitle-fetch", version: "1.4.0" }),
      m.plug_recipe_held({ recipe: "sign-in" }),
      ...heldLines(waiting),
    ]);
    expect(
      pluggedLines(
        {
          ...plugins,
          update: { ...wouldUpdate, install: { ...installed, waiting } },
        },
        NONE_CALLED,
      ),
    ).toStrictEqual([
      m.plug_updated({ plugin: "subtitle-fetch", to: "1.5.0" }),
      ...heldLines(waiting),
    ]);
  });

  it("says an install that did not hold was not, what broke and what went back", () => {
    const failed: Plugs = {
      ...plugins,
      install: {
        ...wouldInstall,
        recipes_ran: [
          { recipe: "sign-in", held: false, steps: [], why: "Refused." },
          { recipe: "other", held: false, steps: [] },
        ],
        verified: {
          broke: [{ now: { title: "Proxy answers" } }],
          unsettled: [],
        } as unknown as NonNullable<PluginInstall["verified"]>,
        reversed: { rehearsed: false, reversed: [], left: [] },
      },
    };
    expect(pluggedLines(failed, NONE_CALLED)).toStrictEqual([
      m.plug_installed_not({ plugin: "subtitle-fetch" }),
      m.plug_recipe_failed({ recipe: "sign-in", why: "Refused." }),
      m.plug_recipe_failed({ recipe: "other", why: "" }),
      m.plug_broke({ title: "Proxy answers" }),
      ...undoLines({ rehearsed: false, reversed: [], left: [] }, NONE_CALLED),
    ]);
  });

  it("says an update that ran is the new version, or why the old one is back", () => {
    const made = { ...wouldUpdate, install: installed };
    expect(
      pluggedLines({ ...plugins, update: made }, NONE_CALLED),
    ).toStrictEqual([
      m.plug_updated({ plugin: "subtitle-fetch", to: "1.5.0" }),
    ]);
    const back = (running: boolean): Plugs => ({
      ...plugins,
      update: {
        ...wouldUpdate,
        stopped: "The new version did not start.",
        restored: { version: "1.4.0", placed: true, running },
      },
    });
    expect(pluggedLines(back(true), NONE_CALLED)).toStrictEqual([
      m.plug_updated_not({ plugin: "subtitle-fetch", from: "1.4.0" }),
      "The new version did not start.",
      m.plug_restored({ version: "1.4.0" }),
    ]);
    expect(pluggedLines(back(false), NONE_CALLED).at(-1)).toBe(
      m.plug_restored_stopped({ version: "1.4.0" }),
    );
  });

  it("says a removal that ran removed it or did not, and what went back", () => {
    const gone = { ...wouldRemove, removed: true };
    expect(
      pluggedLines({ ...plugins, removal: gone }, NONE_CALLED),
    ).toStrictEqual([
      m.plug_removed({ plugin: "subtitle-fetch" }),
      ...undoLines(gone.went_back, NONE_CALLED),
    ]);
    expect(
      pluggedLines({ ...plugins, removal: wouldRemove }, NONE_CALLED)[0],
    ).toBe(m.plug_removed_not({ plugin: "subtitle-fetch" }));
  });

  it("passes on what securing the egress guard came to, in lemonfiber's words", () => {
    const secured = "The guard restarted to take up the credential.";
    expect(
      pluggedLines({ ...plugins, install: { ...bare, secured } }, NONE_CALLED),
    ).toStrictEqual([m.plug_installed_not({ plugin: "hand-rolled" }), secured]);
  });

  it("says an install stopped before its checks ran was not installed, and no more", () => {
    expect(
      pluggedLines({ ...plugins, install: bare }, NONE_CALLED),
    ).toStrictEqual([m.plug_installed_not({ plugin: "hand-rolled" })]);
  });

  it("says how many plugins are installed where nothing was acted on", () => {
    expect(pluggedLines(plugins, NONE_CALLED)).toStrictEqual([
      m.plug_count({ count: 2 }),
    ]);
  });
});

describe("a credential that would cross to the plugin", () => {
  it("names the setting it is held under, whose it is and what it would fill", () => {
    expect(grantingLine(crossing, NONE_CALLED)).toBe(
      m.plug_granting({
        carried: m.grant_carries({
          credential: "sonarr.api_key",
          of: "sonarr",
        }),
        capability: "subtitles",
      }),
    );
  });
  it("names the plugin's service whose ask would carry it, and what that asks for", () => {
    expect(grantingLine(carried, NONE_CALLED)).toBe(
      m.plug_granting_asked({
        carried: m.grant_carries({
          credential: "qbittorrent.password",
          of: "qbittorrent",
        }),
        service: "subfetch",
        capability: "download.torrent",
      }),
    );
  });
});

describe("each grant an act ends", () => {
  const held = m.grant_held({
    plugin: "subtitle-fetch",
    rotate: "lemonfiber credentials --rotate qbittorrent.password",
  });
  const named = {
    plugin: "subtitle-fetch",
    carried: m.grant_carries({
      credential: "qbittorrent.password",
      of: "qbittorrent",
    }),
  };

  it("is named as it would end, and that the plugin may still hold it", () => {
    expect(endedLines([endedCarried], false, NONE_CALLED)).toStrictEqual([
      m.grant_would_end(named),
      held,
    ]);
  });

  it("is named as ended once done, saying nothing of a copy never handed over", () => {
    expect(
      endedLines([{ ...endedCarried, held: false }], true, NONE_CALLED),
    ).toStrictEqual([m.came_grant_ends(named)]);
    expect(endedLines(undefined, true, NONE_CALLED)).toStrictEqual([]);
  });

  it("is read with a removal and said once it ran", () => {
    const removal = { ...wouldRemove, ended: [endedCarried] };
    expect(removalLines(removal, NONE_CALLED)).toContain(held);
    expect(
      pluggedLines(
        { ...plugins, removal: { ...removal, removed: true } },
        NONE_CALLED,
      ),
    ).toContain(m.came_grant_ends(named));
  });

  it("is said of an install and an update that ran", () => {
    const ending = { ...installed, ended: [endedCarried] };
    expect(
      pluggedLines({ ...plugins, install: ending }, NONE_CALLED),
    ).toContain(m.came_grant_ends(named));
    expect(
      pluggedLines(
        { ...plugins, update: { ...wouldUpdate, install: ending } },
        NONE_CALLED,
      ),
    ).toContain(held);
  });
});
