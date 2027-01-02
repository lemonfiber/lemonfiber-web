/**
 * What installing, updating or removing a plugin would come to, or came to,
 * in lines a reader can carry.
 *
 * A reading is drawn whole before its yes: what the plugin would write, what
 * it and its recipes would reach, what has to be proved before it counts as
 * installed and what the stack's own checks then make of it, and every value a
 * recipe would carry elsewhere, a released one with the service it was read
 * from and why it leaves. An update is read as one account and a removal says
 * what stops and what it leaves unfilled before either happens. Each grant of
 * a credential an act ends is named, read and done, with whether the plugin may
 * still hold the credential. A credential of another service is said with that
 * service, and the operator's own as theirs.
 *
 * What lemonfiber writes into a report is its own and is passed through
 * unchanged. The words around it live in `messages/`.
 */
import type { ByKind } from "@lemonfiber/sdk-ts";
import { listed } from "./listed";
import { endedLines } from "./ended";
import { heldLines } from "./waiting";
import { installedLines } from "./plugins";
import type { Plugging } from "./requested";
import { undoLines } from "./undone";
import { stepLine as changeLine } from "./updated";
import { unvettedLines } from "./unvetted";
import { said } from "./said";
import { demandedLines, proofLines, reprovedLines } from "./proving";
import { carried, yours, type Called } from "./whose";
import { shippedLines } from "./placing";
import { verbatim } from "./terms";
import * as m from "../paraglide/messages.js";

/** What is installed, and what one act on a plugin came to. */
export type Plugs = ByKind["plugins"]["data"];

/** What an install would come to, or came to. */
export type PluginInstall = NonNullable<Plugs["install"]>;

/** What an update would come to, or came to, as one account. */
export type PluginUpdate = NonNullable<Plugs["update"]>;

/** What a removal would come to, or came to. */
export type PluginRemoval = NonNullable<Plugs["removal"]>;

/** One plugin's install, as it was decided. */
type Would = PluginInstall["would"];

/** One recipe, as an operator agrees to what it does. */
export type PluginRecipe = NonNullable<Would["recipes"]>[number];

/** One value a recipe could carry to one destination. */
export type PluginPair = PluginRecipe["pairs"][number];

/** One call a recipe makes. */
type PluginStep = PluginRecipe["steps"][number];

/** One service taking a privileged shape, with what it is given. */
export type PluginTaking = PluginInstall["taking"][number];

/** One credential of another service that would cross to the plugin. */
export type PluginGranting = PluginInstall["granting"][number];

/** How one placed service is reached. */
type PluginReached = NonNullable<Would["services"][number]["reached"]>;

/** What a record of something the plugins panel asked for is headed. */
export function titleOfPlug(doing: Plugging): string {
  switch (doing) {
    case "plugin-install":
      return m.doing_plug_install_title();
    case "plugin-update":
      return m.doing_plug_update_title();
    case "plugin-remove":
      return m.doing_plug_remove_title();
    case "plugin-prove":
      return m.doing_plug_prove_title();
    case "plugin-run":
      return m.doing_plug_run_title();
  }
}

/** How one placed service is reached, in a line. */
function reachedLine(service: string, reached: PluginReached): string {
  const port = String(reached.port);
  switch (reached.tier) {
    case "household":
      return m.plug_reached_household({
        service,
        hostname: reached.hostname,
        port,
      });
    case "proxied":
      return m.plug_reached_proxied({
        service,
        hostname: reached.hostname,
        port,
      });
    case "loopback":
      return m.plug_reached_loopback({ service, port });
    default:
      return m.plug_reached_other({ service });
  }
}

/**
 * What an install would reach, line by line: how each service it places is
 * reached, every destination outside the stack a recipe could reach, and every
 * credential it says it will hold.
 */
export function reachesLines(install: PluginInstall): readonly string[] {
  const { would } = install;
  const lines: string[] = [];
  for (const placed of would.services) {
    const { reached } = placed;
    lines.push(
      reached === undefined || reached === null
        ? m.plug_reached_none({ service: placed.service })
        : reachedLine(placed.service, reached),
    );
  }
  const declared = would.declared;
  const reaches = declared?.reaches ?? [];
  lines.push(
    reaches.length === 0
      ? m.plug_reaches_nothing()
      : m.plug_reaches({ destinations: listed(reaches) }),
  );
  for (const secret of declared?.secrets ?? []) {
    lines.push(
      m.plug_secret({ id: secret.id, of: secret.of, why: secret.why }),
    );
  }
  return lines;
}

/** What the proofs were asked of, in a sentence. */
function evidenceLine(evidence: NonNullable<PluginInstall["against"]>): string {
  switch (evidence) {
    case "recordings":
      return m.plug_against_recordings();
    case "service":
      return m.plug_against_service();
    default:
      return m.plug_against_other();
  }
}

/**
 * How an install is verified, line by line: every proof that has to hold
 * before it counts as installed, and what the stack's own checks made of it,
 * or that they are made once it is installed.
 */
export function verificationLines(install: PluginInstall): readonly string[] {
  const lines = install.proofs.flatMap((proof) => proofLines(proof));
  if (install.proofs.length === 0) lines.push(m.plug_proofs_none());
  const evidence = install.against;
  if (evidence !== undefined && evidence !== null) {
    lines.push(evidenceLine(evidence));
  }
  const { verified } = install;
  if (verified === undefined || verified === null) {
    lines.push(m.plug_verified_after());
    return lines;
  }
  for (const one of verified.broke) {
    lines.push(m.plug_broke({ title: one.now.title }));
  }
  for (const one of verified.unsettled) {
    lines.push(m.plug_unsettled({ title: one.now.title }));
  }
  if (verified.broke.length + verified.unsettled.length === 0) {
    lines.push(m.plug_verified_clean());
  }
  return lines;
}

/** One call a recipe makes, in a line. */
function stepLine(step: PluginStep): string {
  const call = { method: step.method, path: verbatim(step.path), to: step.to };
  const { native } = step;
  return said(native)
    ? m.plug_step({ ...call, native })
    : m.plug_step_outside(call);
}

/**
 * One value a recipe could carry, in lines: where it goes, whose it is, and
 * for a released value the service it was read from and why it leaves.
 */
export function pairLines(pair: PluginPair): readonly string[] {
  const where = { value: pair.value, to: pair.to };
  const lines = [
    said(pair.origin)
      ? m.plug_pair({ ...where, origin: pair.origin })
      : m.plug_pair_unowned(where),
  ];
  const { release, from } = pair;
  if (release !== undefined) {
    lines.push(
      from === undefined
        ? m.plug_release({ value: pair.value, release })
        : m.plug_release_from({ value: pair.value, from, release }),
    );
  }
  if (pair.approval !== undefined) {
    lines.push(m.plug_approval({ approval: pair.approval }));
  }
  return lines;
}

/**
 * One service taking a privileged shape, in lines: the shape, each kernel
 * capability and device it is given, whether it joins the group owning those
 * devices, and what approving it is written as.
 */
export function takingLines(taking: PluginTaking): readonly string[] {
  const { service } = taking;
  const lines = [m.plug_taking({ service, shape: taking.shape })];
  if (taking.grants.length > 0) {
    lines.push(
      m.plug_taking_grants({ service, grants: listed(taking.grants) }),
    );
  }
  if (taking.devices.length > 0) {
    lines.push(
      m.plug_taking_devices({ service, devices: listed(taking.devices) }),
    );
  }
  if (taking.grouped) lines.push(m.plug_taking_grouped({ service }));
  lines.push(m.plug_approval({ approval: taking.approval }));
  return lines;
}

/**
 * One credential that would cross to the plugin, in a line: the setting it is
 * held under and whose it is, a service's with that service and the
 * operator's own as theirs by what `called` names it, and what it would fill,
 * the plugin's service whose ask would carry it and what that asks for, or
 * the plugin's service the operator's own would be handed to and what that
 * would fill. No value is carried.
 */
export function grantingLine(granting: PluginGranting, called: Called): string {
  const said = {
    carried: carried(granting, called),
    capability: granting.for,
  };
  const service = granting.asks;
  if (service === undefined || service === null) return m.plug_granting(said);
  return yours(granting)
    ? m.plug_granting_handed({ ...said, service })
    : m.plug_granting_asked({ ...said, service });
}

/** When a recipe runs, where it is not as part of the install or the update. */
function whenLines(on: PluginRecipe["on"]): readonly string[] {
  switch (on) {
    case "demand":
      return [m.plug_recipe_on_demand()];
    case "claim":
      return [m.plug_recipe_on_claim()];
    case "install":
    case undefined:
      return [];
    default:
      return [m.plug_recipe_on_unrecognised()];
  }
}

/** One recipe, in lines: what it does and why, when it runs, and every call it makes. */
export function recipeLines(recipe: PluginRecipe): readonly string[] {
  return [
    recipe.why,
    ...whenLines(recipe.on),
    ...recipe.steps.map((step) => stepLine(step)),
    ...(recipe.pairs.length === 0 ? [m.plug_pairs_none()] : []),
  ];
}

/**
 * What the plugin is, as its reading names it: what it does, its version,
 * where it comes from and what vouches for it, what it runs and fills, and
 * what it declares about itself.
 */
export function describedLines(
  install: PluginInstall,
  called: Called,
): readonly string[] {
  const { would } = install;
  const lines = [...installedLines(would, [], [], called)];
  const declared = would.declared;
  if (declared === undefined) return lines;
  if (said(declared.license)) {
    lines.push(m.plug_license({ license: declared.license }));
  }
  if (said(declared.upstream)) {
    lines.push(m.plug_upstream({ upstream: declared.upstream }));
  }
  lines.push(
    declared.reviewed === true ? m.plug_reviewed() : m.plug_reviewed_not(),
  );
  const claims = declared.claims ?? [];
  if (claims.length > 0) lines.push(m.plug_claims({ claims: listed(claims) }));
  return lines;
}

/**
 * What stops while it runs, in lines: the plugin's own services, and each other
 * running service that is stopped and started again.
 */
export function interruptsLines(
  interrupts: readonly string[],
  restarts: readonly string[],
): readonly string[] {
  if (interrupts.length === 0 && restarts.length === 0) {
    return [m.plug_interrupts_none()];
  }
  const lines: string[] = [];
  if (interrupts.length > 0) {
    lines.push(m.plug_interrupts({ services: listed(interrupts) }));
  }
  if (restarts.length > 0) {
    lines.push(m.act_restarts({ services: listed(restarts) }));
  }
  return lines;
}

/**
 * What an update would come to beyond the new version's own install: the
 * versions on either side, what stops, whether each service whose data it may
 * change can go back, each starting file whose placeholders the new version
 * changes, and what putting the old version's changes back
 * would come to.
 */
export function updateLines(
  update: PluginUpdate,
  called: Called,
): readonly string[] {
  return [
    m.plug_update({ plugin: update.plugin, from: update.from, to: update.to }),
    ...interruptsLines(update.interrupts, update.install.restarts),
    ...(update.steps ?? []).map(changeLine),
    ...update.reshipped.flatMap((file) => [
      m.plug_reshipped({ path: verbatim(file.path) }),
      m.plug_reshipped_was(),
      ...shippedLines(file.was),
      m.plug_reshipped_becomes(),
      ...shippedLines(file.becomes),
    ]),
    ...undoLines(update.went_back, called),
  ];
}

/**
 * What a removal would come to: what stops for good, every capability it leaves with
 * nothing filling it, and what putting its changes back would come to.
 */
export function removalLines(
  removal: PluginRemoval,
  called: Called,
): readonly string[] {
  return [
    removal.interrupts.length === 0
      ? m.plug_interrupts_none()
      : m.plug_interrupts_ended({ services: listed(removal.interrupts) }),
    ...removal.leaves.map((one) =>
      m.plug_leaves({ capability: one.capability, plugin: one.filled_by }),
    ),
    ...endedLines(removal.ended, false, called),
    ...undoLines(removal.went_back, called),
  ];
}

/** What an install that ran came to, line by line. */
function installedOutcome(
  install: PluginInstall,
  called: Called,
): readonly string[] {
  const { would } = install;
  const lines: string[] = [
    install.recorded
      ? m.plug_installed({ plugin: would.plugin, version: would.version })
      : m.plug_installed_not({ plugin: would.plugin }),
  ];
  for (const ran of install.recipes_ran) {
    lines.push(
      ran.held
        ? m.plug_recipe_held({ recipe: ran.recipe })
        : m.plug_recipe_failed({ recipe: ran.recipe, why: ran.why ?? "" }),
    );
  }
  for (const one of install.verified?.broke ?? []) {
    lines.push(m.plug_broke({ title: one.now.title }));
  }
  if (said(install.secured)) lines.push(install.secured);
  lines.push(
    ...endedLines(install.ended, install.recorded, called),
    ...heldLines(install.waiting),
  );
  const { reversed } = install;
  if (reversed !== undefined && reversed !== null) {
    lines.push(...undoLines(reversed, called));
  }
  return lines;
}

/** What an update that ran came to, line by line. */
function updatedOutcome(
  update: PluginUpdate,
  called: Called,
): readonly string[] {
  const lines: string[] = [
    update.install.recorded
      ? m.plug_updated({ plugin: update.plugin, to: update.to })
      : m.plug_updated_not({ plugin: update.plugin, from: update.from }),
  ];
  if (said(update.stopped)) lines.push(update.stopped);
  lines.push(
    ...endedLines(update.install.ended, update.install.recorded, called),
    ...heldLines(update.install.waiting),
  );
  const { restored } = update;
  if (restored !== undefined && restored !== null) {
    lines.push(
      restored.running
        ? m.plug_restored({ version: restored.version })
        : m.plug_restored_stopped({ version: restored.version }),
    );
  }
  return lines;
}

/**
 * What a record of an act on a plugin says it came to, line by line. A
 * reading says it wrote nothing and names itself; the reading is drawn whole
 * beside its yes. A grant of the operator's own is named by what `called`
 * names it.
 */
export function pluggedLines(report: Plugs, called: Called): readonly string[] {
  if (report.rehearsed) return readLines(report);
  return [...outcomeLines(report, called), ...unvettedLines(report.unvetted)];
}

/** What a record of a reading says: that it wrote nothing, and its name. */
function readLines(report: Plugs): readonly string[] {
  const offer = report.agreement ?? "";
  return [
    m.came_rehearsed(),
    ...(offer === "" ? [] : [m.plug_offer_named({ offer })]),
  ];
}

/** What an act on a plugin that ran came to, line by line. */
function outcomeLines(report: Plugs, called: Called): readonly string[] {
  const { install, update, removal, proof, demand } = report;
  if (proof !== undefined && proof !== null) {
    return proof.asked ? reprovedLines(proof) : readLines(report);
  }
  if (demand !== undefined && demand !== null) {
    return demandedLines(demand) ?? readLines(report);
  }
  if (update !== undefined && update !== null) {
    return updatedOutcome(update, called);
  }
  if (install !== undefined && install !== null) {
    return installedOutcome(install, called);
  }
  if (removal !== undefined && removal !== null) {
    return [
      removal.removed
        ? m.plug_removed({ plugin: removal.plugin })
        : m.plug_removed_not({ plugin: removal.plugin }),
      ...endedLines(removal.ended, removal.removed, called),
      ...undoLines(removal.went_back, called),
    ];
  }
  return [m.plug_count({ count: report.installed.length })];
}
