/**
 * Everything the console can ask lemonfiber for, one family to a panel, each
 * named as the endpoint names it.
 *
 * A record is of one of these. Which family a request belongs to decides which
 * panel draws its record, and what each takes and how it is asked about is in
 * the module each family names.
 */

/**
 * Something the console can ask for, named as the endpoint names it.
 */
export type Doing =
  "up" | "down" | "switch" | "restart" | "pull" | "watch" | "seed" | "adopt";

/**
 * Every action there is, in the order the controls show them.
 *
 * A screen, a story and a test all walk this one list, as they do for states
 * and severities.
 */
export const everyDoing: readonly Doing[] = [
  "up",
  "down",
  "switch",
  "restart",
  "pull",
  "watch",
  "seed",
  "adopt",
];

/**
 * Something the checks screen can ask for, named as the endpoint names it.
 * What each takes and how it is asked about is in `./mending`.
 */
export type Mending = "repair" | "diagnose" | "accept" | "undo" | "reset";

/**
 * Something the backups and support panels can ask for, named as the endpoint
 * names it. What each takes and how it is asked about is in `./upkeep`.
 */
export type Upkeep = "backup" | "restore" | "support";

/**
 * Something the quality panel can ask for, named as the endpoint names it.
 * What each takes and how it is asked about is in `./tuning`.
 */
export type Tuning =
  "quality-set" | "quality-reapply" | "quality-upgrade" | "quality-sync";

/**
 * Something the settings panel can ask for, named as the endpoint names it.
 * What it takes and how it is asked about is in `./configuring`.
 */
export type Configuring = "config-set";

/**
 * Something the household panels can ask for, named as the endpoint names it.
 * What each takes and how it is asked about is in `./tending`.
 */
export type Tending =
  | "invite"
  | "reissue"
  | "household-allow"
  | "household-approve"
  | "household-decline"
  | "household-handoff"
  | "remove";

/**
 * Something the pairing panel can ask for, named as the endpoint names it.
 * What it takes and how it is asked about is in `./pairing`.
 */
export type Pairing = "companion-pair" | "companion-certificate";

/**
 * Something the line panel can ask for, named as the endpoint names it. What
 * it takes and how it is asked about is in `./sharing`.
 */
export type Sharing = "bandwidth" | "downloads-pause" | "downloads-resume";

/**
 * Something the updates panel can ask for, named as the endpoint names it.
 * What it takes and how it is asked about is in `./updating`.
 */
export type Updating = "update";

/**
 * Something the finding panels can ask for, named as the endpoint names it.
 * What each takes and how it is asked about is in `./finding`.
 */
export type Finding = "walkthrough" | "search";

/**
 * Something the hosting panel can ask for, named as the endpoint names it.
 * What each takes and how it is asked about is in `./hosting`.
 */
export type Hosting = "hosting-install" | "hosting-remove";

/**
 * Something the removal panel can ask for, named as the endpoint names it.
 * What each takes and how it is asked about is in `./removing`.
 */
export type Removing = "forget" | "uninstall";

/**
 * Something the letting panel can ask for, named as the endpoint names it.
 * What it takes and how it is asked about is in `./seeding`.
 */
export type Seeding = "stop-seeding";

/**
 * Something the room panel can ask for, named as the endpoint names it. What
 * it takes and how it is asked about is in `./reclaiming`.
 */
export type Reclaiming = "space";

/**
 * Something the cleanup panel can ask for, named as the endpoint names it.
 * What it takes and how it is asked about is in `./cleaning`.
 */
export type Cleaning = "cleanup-plan" | "cleanup-apply" | "cleanup-prove";

/**
 * Something the wiring panel can ask for, named as the endpoint names it. What
 * it takes and how it is asked about is in `./filling`.
 */
export type Filling = "wiring-fill";

/**
 * Something the survey panel can ask for, named as the endpoint names it. What
 * each takes and how it is asked about is in `./moving`.
 */
export type Moving =
  "migrate-adopt" | "migrate-import" | "migrate-beside" | "migrate-replace";

/**
 * Something the plugins panel can ask for, named as the endpoint names it.
 * What each takes and how it is asked about is in `./plugging`.
 */
export type Plugging =
  | "plugin-install"
  | "plugin-update"
  | "plugin-remove"
  | "plugin-prove"
  | "plugin-run";

/**
 * Something the credentials panel can ask for, named as the endpoint names it.
 * What each takes and how it is asked about is in `./revoking`.
 */
export type Revoking =
  "credentials-revoke" | "credentials-grant" | "internal-certificate-replace";

/**
 * Something the settings panel can ask for, named as the endpoint names it.
 * What it takes and how it is asked about is in `./valuing`.
 */
export type Valuing = "settings-set" | "settings-clear";

/**
 * Something a list of the services held back can ask for, named as the
 * endpoint names it. What it takes and how it is asked about is in
 * `./entering`.
 */
export type Entering = "settings-secret";

/**
 * Something the scheduled panel can ask for, named as the endpoint names it.
 * What it takes and how it is asked about is in `./scheduling`.
 */
export type Scheduling = "run";

/**
 * Something the subtitles panel can ask for, named as the endpoint names it.
 * What each takes and how it is asked about is in `./subtitling`.
 */
export type Subtitling = "subtitles-fetch" | "subtitles-prove";

/** Anything a record can be of. */
export type Requested =
  | Doing
  | Mending
  | Upkeep
  | Tuning
  | Configuring
  | Tending
  | Pairing
  | Sharing
  | Updating
  | Finding
  | Hosting
  | Removing
  | Seeding
  | Reclaiming
  | Cleaning
  | Filling
  | Moving
  | Plugging
  | Revoking
  | Valuing
  | Entering
  | Scheduling
  | Subtitling;

/** Whether a record is of something the overview asked for. */
export function isDoing(doing: Requested): doing is Doing {
  const overview: readonly Requested[] = everyDoing;
  return overview.includes(doing);
}
