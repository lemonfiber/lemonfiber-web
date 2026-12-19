/**
 * The places the console has, the addresses they are at, and what a menu of
 * places is.
 *
 * A place is an address rather than something the page remembers. The binary
 * answers a path naming no file with the app itself, so every screen can be
 * typed in, bookmarked, opened in a second tab and left behind by the back
 * button — none of which a screen held in a variable can do.
 *
 * Nothing here holds a word, so a member's screens reach it without carrying
 * the console's.
 */
import type { IconName } from "./icons";

/**
 * Somewhere the console can be.
 *
 * One per question the read endpoints answer, with the two readings of what is
 * running kept together: the whole stack and each service in it are one screen,
 * not two.
 */
export type Place =
  "overview" | "checks" | "storage" | "logs" | "requests" | "settings";

/**
 * Every place there is, in the order the menu shows them.
 *
 * A screen, a story and a test all walk this one list, as they do for states
 * and severities.
 */
export const everyPlace: readonly Place[] = [
  "overview",
  "checks",
  "storage",
  "logs",
  "requests",
  "settings",
];

/**
 * The address a place is at. The overview is the root.
 */
export function pathOf(place: Place): string {
  return place === "overview" ? "/" : `/${place}`;
}

/** The first segment of the address a metrics dashboard is drawn at. */
const DRAWN_AT = "metrics";

/** The place a metrics dashboard is drawn among, which the menu shows as open. */
const DRAWN_AMONG: Place = "checks";

/**
 * The place an address names. A metrics dashboard's is the checks, which list
 * it. An address naming none is the overview.
 */
export function placeAt(path: string): Place {
  const first = path.split("/").find((part) => part !== "");
  if (first === DRAWN_AT) return DRAWN_AMONG;
  return everyPlace.find((place) => place === first) ?? "overview";
}

/**
 * The address one metrics dashboard is drawn at, by the name the metrics
 * reading lists it under: `/metrics/<name>`, the shape lemonfiber forms the
 * address it hands out in.
 */
export function dashboardPath(name: string): string {
  return `/${DRAWN_AT}/${encodeURIComponent(name)}`;
}

/**
 * The shape of every name lemonfiber gives a metrics dashboard: `stack`, or
 * the name of the service it is generated from, which lemonfiber holds to one
 * DNS label of lowercase letters, digits and hyphens, at most sixty-three of
 * them, starting and ending with a letter or a digit.
 */
const DASHBOARD_NAME = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/u;

/** Whether `name` has the shape of a name lemonfiber gives a dashboard. */
export function isDashboardName(name: string): boolean {
  return DASHBOARD_NAME.test(name);
}

/**
 * The name an address gives a dashboard, where it is a dashboard's address:
 * its one segment after `/metrics/`, unescaped, or as written where it does
 * not unescape. An address with no segment there, or more than one, is no
 * dashboard's. A name given is not yet one a dashboard can have:
 * `isDashboardName` says.
 */
export function dashboardAt(path: string): string | undefined {
  const [at, named, ...rest] = path.split("/").filter((part) => part !== "");
  if (at !== DRAWN_AT || named === undefined || rest.length > 0) {
    return undefined;
  }
  try {
    return decodeURIComponent(named);
  } catch {
    return named;
  }
}

/**
 * What a menu leads to: its places in order, and the address, name and drawing
 * of each.
 *
 * The console and a household member are given different menus in the same
 * chrome, so the chrome is handed one rather than knowing either.
 */
export interface Menu<P extends string> {
  /** Every place it leads to, in the order it shows them. */
  readonly places: readonly P[];
  /** What the menu is called, so it is reachable on its own. */
  named(): string;
  /** The address a place is at. */
  pathOf(place: P): string;
  /** What a place is called. */
  nameOf(place: P): string;
  /** The drawing that stands for a place. */
  iconOf(place: P): IconName;
}

/**
 * Whether a click on a link is one the page should answer itself.
 *
 * A modified click, or one from any button but the first, is asking the browser
 * for something the page cannot give: a second tab, a saved file, a menu. Those
 * are the reason the menu is built from links, so they are left alone.
 */
export function ours(event: MouseEvent): boolean {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}
