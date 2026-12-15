/**
 * What a household member asks lemonfiber, and what comes back.
 *
 * lemonfiber refuses a member's read for one of several reasons, and the code it
 * refuses with says which. Two leave the session standing: this is not something
 * this account may ask for, and this account could not be checked with the media
 * server. Those are drawn where the page was, in lemonfiber's words, and asking
 * again is the way on. Every other refusal of who is asking — the session is no
 * longer admitted, or the page reached lemonfiber somewhere it is not listening —
 * puts the page away and sends the member back to the door.
 *
 * A refusal carrying no code this page knows is read as the session no longer
 * standing, keeping lemonfiber's sentence where the body is one.
 *
 * Everything else about a read is the client package's: the address it checked,
 * the header the key travels in, the envelope and its wire version, and what a
 * status that is neither a success nor a refusal means.
 */
import {
  Client,
  isKind,
  malformed,
  parse,
  REFUSAL_CODES,
  refusalIn,
  type ByKind,
  type Kind,
  type Problem,
  type RefusalCode,
} from "@lemonfiber/sdk-ts";
import type { Reaching } from "./asking";
import type { Asking, TitleKind, TitleUnit } from "../lib/kinds";
import type { Progress } from "../lib/progress";
import { randomHex } from "../lib/random";
import { READING, reached, succeeded, type Carrying } from "./reached";

/** Who is in the household and what each asked for, narrowed to the one asking. */
export const REQUESTS = "/api/requests";

/** What one member can watch. */
const HELD = "/api/held";

/** What one member was part-way through. */
const WATCHING = "/api/watching";

/** One page of a member's search for what the household does not hold yet. */
const ASKABLE = "/api/askable";

/** Which kinds a member may ask for now, and the units each is asked in. */
const KINDS = "/api/askable/kinds";

/** The household's front door, and what else they can reach, in their words. */
export const DOOR = "/api/front-door";

/** The ways a member may be told, and which of them they are told on. */
const TOLD = "/api/notify/mine";

/** The action a member chooses which ways they are told on with. */
const CHOOSING = "notify-choose";

/** Where a member chooses which ways they are told on. */
const CHOOSE = `/api/actions/${CHOOSING}`;

/** The action a member plays a title in this browser with. */
const PLAYING = "play";

/** Where a member asks to play a title in this browser, or for a new pass to go on playing it. */
const PLAY = `/api/actions/${PLAYING}`;

/** The live TV channels one member may watch, each with what is on it now. */
const CHANNELS = "/api/channels";

/** The guide to the live TV channels one member may watch. */
const GUIDE = "/api/guide";

/** The action a member's player says how far through a title they are with. */
const RECORDING = "watched";

/** Where a member's player says how far through a title they are. */
const WATCHED = `/api/actions/${RECORDING}`;

/** The action a member opens, renews and closes a channel's live stream with. */
const TUNING = "tune";

/** Where a member opens a channel's live stream, renews its pass, or closes it. */
const TUNE = `/api/actions/${TUNING}`;

/** The household's subtitle languages, each by its name alone. */
export const SUBTITLE_LANGUAGES = "/api/subtitles/languages";

/** The action a member flags a wrong subtitle with. */
const FLAGGING = "subtitle-flag";

/** Where a member flags the subtitle placed for a title in one language as wrong. */
const FLAG = `/api/actions/${FLAGGING}`;

/** The action a member's surface says it is in use with. */
const SPEAKING = "spoke";

/** Where a member's surface says it is in use, renewing their grant to play. */
export const SPOKE = `/api/actions/${SPEAKING}`;

/** The action a member asks for one title with. */
const ASKING = "ask";

/** Where a member asks for one title. */
const ASK = `/api/actions/${ASKING}`;

/** How many random bytes tell one ask from every other. */
const ONCE_BYTES = 16;

/** A picture of a title on the shelf: its poster, or the wide one behind it. */
export type Artwork = "poster" | "backdrop";

/**
 * Where a title's picture is read, under this page's own `/api/`.
 *
 * lemonfiber serves a member's artwork from the console's address rather than
 * from the media server's door, so the page asks nothing of another origin and
 * the browser need not trust the door's certificate. It answers the member's
 * own shelf only, and nothing where a title has no picture. Like the title it
 * belongs to, it is read as the member the door named, since a read naming
 * nobody is refused.
 */
export function artworkAt(
  member: string,
  id: string,
  picture: Artwork,
): string {
  const whose = new URLSearchParams({ member }).toString();
  return `held/${encodeURIComponent(id)}/${picture}?${whose}`;
}

/** What a picture is served as: an image, and nothing else is drawn. */
const IMAGE = "image/";

/**
 * One title's picture, asked for with this session's key as every read is, or
 * nothing where it could not be had: no picture, a title not on this member's
 * shelf, a refusal, or an answer that is not an image.
 */
export async function takingArtwork(
  reaching: Reaching,
  member: string,
  id: string,
  picture: Artwork,
): Promise<Blob | undefined> {
  const opened = Client.at({
    url: reaching.at,
    token: reaching.token,
    sending: reaching.sending,
  });
  if (!opened.ok) return undefined;
  const handed = await opened.client.take(artworkAt(member, id, picture));
  return handed.ok && handed.value.type.startsWith(IMAGE)
    ? handed.value
    : undefined;
}

/** The statuses lemonfiber, or a proxy in front of it, turns a request away with. */
const TURNED_AWAY: ReadonlySet<number> = new Set([401, 403]);

/** What opens a document rather than a sentence. */
const OPENS_A_STRUCTURE = /^[<[{]/;

/**
 * The refusals that leave the session standing, by the names the contract lists
 * their codes under.
 *
 * By name rather than by code, so no code is written here: the contract's own
 * list says which code each name is. A refusal named anything else puts the page
 * away, which is the safe direction for one this page has not been told about.
 */
const LEAVES_THE_SESSION: ReadonlySet<string> = new Set([
  "NOT_YOURS",
  "UNCONFIRMED",
  "BROWSER_PUSH_OFF",
]);

/** What one read came to. */
export type Answer<T> =
  /** Answered, with the payload the kind it named carries. */
  | { readonly at: "answered"; readonly value: T }
  /**
   * Turned away, with what lemonfiber said, where it said a sentence. Nothing
   * where the body held none, which a proxy in front of it may answer with.
   */
  | { readonly at: "refused"; readonly said: string | undefined }
  /**
   * Refused, and the session still stands: what was asked is not this member's,
   * or the media server could not say who they are. lemonfiber's own sentence.
   */
  | { readonly at: "declined"; readonly said: string }
  /** Not answered, and why, in the client package's words. */
  | { readonly at: "unanswered"; readonly problem: Problem };

/** What one read came to, where being turned away is not among the answers. */
export type Heard<T> = Exclude<Answer<T>, { at: "refused" }>;

/**
 * Where the shelf of the member this session is for is read.
 *
 * Whose shelf it is is lemonfiber's to decide and it decides it from the session
 * rather than from this, but the read refuses a request naming nobody, so the
 * member the door named is named back to it.
 */
export function shelfOf(member: string): string {
  return `${HELD}?${new URLSearchParams({ member }).toString()}`;
}

/**
 * Where what that member was part-way through is read, most recent first.
 *
 * As with the shelf, lemonfiber decides whose it is from the session, and the
 * member the door named is named back to it.
 */
export function watchingOf(member: string): string {
  return `${WATCHING}?${new URLSearchParams({ member }).toString()}`;
}

/**
 * Where one title on that member's shelf is read: what it is, and a series'
 * seasons and episodes.
 *
 * The identifier is escaped, so it stays one segment of the path whatever it
 * holds. lemonfiber answers the member's own shelf only.
 */
export function titleOf(member: string, id: string): string {
  return `${HELD}/${encodeURIComponent(id)}?${new URLSearchParams({ member }).toString()}`;
}

/**
 * Where one page of a member's search is read: the words searched for, and
 * where the page a previous one said comes next begins.
 *
 * As with the shelf, lemonfiber searches under the limits of the member the
 * session is for, and the member the door named is named back to it.
 */
export function askableOf(
  member: string,
  term: string,
  after?: string,
  asking?: Asking,
): string {
  const query = new URLSearchParams({ member, term });
  if (after !== undefined) query.set("after", after);
  if (asking?.kind !== undefined) query.set("kind", asking.kind);
  if (asking?.unit !== undefined) query.set("unit", asking.unit);
  return `${ASKABLE}?${query.toString()}`;
}

/** Where the kinds that member may ask for now are read. */
export function kindsOf(member: string): string {
  return `${KINDS}?${new URLSearchParams({ member }).toString()}`;
}

/** Where the live TV channels that member may watch are read. */
export function channelsOf(member: string): string {
  return `${CHANNELS}?${new URLSearchParams({ member }).toString()}`;
}

/** Where the guide to the live TV channels that member may watch is read. */
export function guideOf(member: string): string {
  return `${GUIDE}?${new URLSearchParams({ member }).toString()}`;
}

/** Where the ways that member may be told are read. */
export function toldOf(member: string): string {
  return `${TOLD}?${new URLSearchParams({ member }).toString()}`;
}

/**
 * Choose the ways the member this session is for is told on: every one of
 * them, by the id the read listed it under. lemonfiber names the member from
 * the session, and answers with the ways as they stand since.
 */
export async function chose(
  reaching: Reaching,
  backends: readonly string[],
): Promise<Answer<ByKind["notify-mine"]["data"]>> {
  const came = await knocked(reaching, CHOOSE, {
    method: "POST",
    body: JSON.stringify({ backends }),
  });
  return narrowed(came, "notify-mine");
}

/** Which title a member asks for, as a page of their search named it. */
export interface Wish {
  /** The id the page named it by. */
  readonly id: string;
  /** Whether it is a series, a film, music or books, as the page said. */
  readonly kind: TitleKind;
  /** What music or books are asked for as, and nothing for a series or a film. */
  readonly unit?: TitleUnit | null | undefined;
  /** What the page vouched for the title with, handed back as it gave it. */
  readonly found?: string | null | undefined;
}

/**
 * A found title's poster, asked for with this session's key as every read is,
 * or nothing where it could not be had.
 *
 * lemonfiber fetches it from the catalogue and hands it over itself, so the
 * page never reaches the catalogue's host.
 */
export async function takingFoundPoster(
  reaching: Reaching,
  member: string,
  wish: Wish,
): Promise<Blob | undefined> {
  const opened = Client.at({
    url: reaching.at,
    token: reaching.token,
    sending: reaching.sending,
  });
  if (!opened.ok) return undefined;
  const pictured = await opened.client.askablePoster(wish.id, {
    query: { kind: wish.kind, member, unit: wish.unit ?? undefined },
  });
  return pictured.ok ? pictured.value.bytes : undefined;
}

/**
 * What tells one ask from every other, so an ask sent again after no answer is
 * carried out once.
 */
export function freshOnce(): string {
  return randomHex(ONCE_BYTES);
}

/**
 * Ask for one title, or rehearse asking for it.
 *
 * A rehearsal sends nothing on to whoever fetches it, and says what the ask
 * would come to: whether it waits for approval and what it would leave of the
 * member's allowance. The ask itself carries `once`, the same every time it is
 * sent again, so an ask whose answer never arrived is not asked for twice. Every
 * judgement is lemonfiber's, and what it said is handed back as it said it.
 */
export async function wished(
  reaching: Reaching,
  wish: Wish,
  rehearsing: boolean,
  once?: string,
): Promise<Answer<ByKind["asked"]["data"]>> {
  const came = await knocked(reaching, ASK, {
    method: "POST",
    body: JSON.stringify({
      id: wish.id,
      kind: wish.kind,
      unit: wish.unit ?? undefined,
      found: wish.found ?? undefined,
      dry_run: rehearsing,
    }),
    once,
  });
  return narrowed(came, "asked");
}

/** What a title is played from: this browser's device id, or the pass it holds. */
export type PlayingOn =
  | { readonly device: string; readonly pass?: never }
  | { readonly pass: string; readonly device?: never };

/**
 * Ask to play one title in this browser, on the device it plays on, or ask
 * for a new pass around the same session, handing back the one it holds.
 * lemonfiber names the member from the session, and answers where it plays
 * from at the front door, with when the pass lapses, or why it plays nowhere.
 */
export async function played(
  reaching: Reaching,
  id: string,
  on: PlayingOn,
): Promise<Answer<ByKind["play"]["data"]>> {
  const came = await knocked(reaching, PLAY, {
    method: "POST",
    body: JSON.stringify({ id, ...on }),
  });
  return narrowed(came, "play");
}

/**
 * Say how far through one title the member is, and whether they finished it.
 * lemonfiber names the member from the session and hands it to the media
 * server as their own progress, keeping no copy.
 */
export async function recorded(
  reaching: Reaching,
  id: string,
  progress: Progress,
): Promise<Answer<ByKind["watched"]["data"]>> {
  const came = await knocked(reaching, WATCHED, {
    method: "POST",
    body: JSON.stringify({
      id,
      position: progress.position,
      ended: progress.ended,
    }),
  });
  return narrowed(came, "watched");
}

/**
 * Say the member this session is for is using their surface. lemonfiber names
 * the member from the session, renews their grant to play, and answers until
 * when it holds.
 */
export async function spoken(
  reaching: Reaching,
): Promise<Answer<ByKind["renewed"]["data"]>> {
  const came = await knocked(reaching, SPOKE, {
    method: "POST",
    body: JSON.stringify({}),
  });
  return narrowed(came, "renewed");
}

/**
 * What a channel's live stream is asked for with: the channel and this
 * browser's device, to open it; the live stream it was opened as, to renew its
 * pass; or that live stream and `stop`, to close it.
 */
export type TuningOn =
  | { readonly id: string; readonly device: string }
  | { readonly stream: string; readonly stop?: true };

/**
 * Open one channel's live stream in this browser, renew its pass, or close it.
 * lemonfiber names the member from the session, and answers where the
 * transcoded playlist plays from at the front door with the pass in it, the
 * live stream a renewal or a stop names and when the pass lapses, or why it
 * plays nowhere.
 */
export async function tuned(
  reaching: Reaching,
  on: TuningOn,
): Promise<Answer<ByKind["tuned"]["data"]>> {
  const came = await knocked(reaching, TUNE, {
    method: "POST",
    body: JSON.stringify(on),
  });
  return narrowed(came, "tuned");
}

/**
 * Flag the subtitle placed for one title or episode in one of the household's
 * languages as wrong, the title by the id the shelf lists it under and the
 * language by the name lemonfiber offered it by. lemonfiber names the member
 * from the session, and answers only whether another is being looked for.
 */
export async function flagged(
  reaching: Reaching,
  id: string,
  language: string,
): Promise<Answer<ByKind["subtitle-flag"]["data"]>> {
  const came = await knocked(reaching, FLAG, {
    method: "POST",
    body: JSON.stringify({ id, language }),
  });
  return narrowed(came, "subtitle-flag");
}

/**
 * Ask for one address, and read no further than whether it was answered.
 */
export async function knocked(
  reaching: Reaching,
  path: string,
  carrying: Carrying = READING,
): Promise<Answer<string>> {
  const answer = await reached(reaching, path, carrying);
  if (!answer.ok) return { at: "unanswered", problem: answer.problem };
  if (TURNED_AWAY.has(answer.status))
    return turnedAway(answer.status, answer.said);
  if (!succeeded(answer.status)) {
    return {
      at: "unanswered",
      problem: refusalIn(answer.status, answer.said),
    };
  }
  return { at: "answered", value: answer.said };
}

/**
 * Ask for one read, narrowed to the payload the kind it names carries.
 */
export async function heard<K extends Kind>(
  reaching: Reaching,
  path: string,
  kind: K,
): Promise<Answer<ByKind[K]["data"]>> {
  return narrowed(await knocked(reaching, path), kind);
}

/**
 * An answer read as the kind it names, and refused as malformed where it is
 * not one.
 */
export function narrowed<K extends Kind>(
  came: Answer<string>,
  kind: K,
): Answer<ByKind[K]["data"]> {
  if (came.at !== "answered") return came;

  const read = parse(came.value);
  if (!read.ok) return { at: "unanswered", problem: read.problem };
  if (!isKind(read.value, kind))
    return { at: "unanswered", problem: malformed() };

  return { at: "answered", value: read.value.data };
}

/**
 * What a refusal of who is asking comes to: declined where the session still
 * stands, and refused where it does not.
 *
 * The client package reads the code. A code it lists comes back declined with
 * lemonfiber's sentence; the one that is the key, and a refusal with no code it
 * lists, comes back refused, and then the sentence is whatever the body says
 * where the body is a sentence.
 */
function turnedAway(status: number, body: string): Answer<never> {
  const problem = refusalIn(status, body);
  if (problem.kind !== "declined") {
    return { at: "refused", said: sentenceIn(body) };
  }
  return leavesTheSession(problem.code)
    ? { at: "declined", said: problem.message }
    : { at: "refused", said: problem.message };
}

/** Whether a refusal with this code leaves the session standing. */
function leavesTheSession(code: RefusalCode | undefined): boolean {
  return code !== undefined && LEAVES_THE_SESSION.has(REFUSAL_CODES[code].name);
}

/**
 * The sentence a refusal carried, or nothing where its body holds none.
 *
 * lemonfiber refuses in prose. A page or a document is what something standing
 * in front of it answers with, and is not handed on as lemonfiber's words.
 */
function sentenceIn(body: string): string | undefined {
  const words = body.trim();
  return words === "" || OPENS_A_STRUCTURE.test(words) ? undefined : words;
}

/**
 * The sentence lemonfiber turned a read or an ask down with, or nothing where
 * it did not turn it down: answered, or not answered at all.
 *
 * A refusal carrying one of the contract's codes is lemonfiber's own word on
 * what was asked — a search too short, an allowance spent, a house with no
 * room — and is said as it was said. Without a code nothing came back from
 * lemonfiber to say.
 */
export function saidNo(
  answer: Answer<unknown> | undefined,
): string | undefined {
  if (answer?.at === "declined") return answer.said;
  if (answer?.at === "unanswered" && answer.problem.code !== undefined)
    return answer.problem.message;
  return undefined;
}
