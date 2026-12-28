/**
 * The console's live connection: what it last carried, and whether it still
 * carries.
 *
 * The stream carries the figures the overview and the disk are drawn from, the
 * line a wait says while it is still waiting, each step a walk takes while it
 * takes it, each alert as it starts and as it ends, a backup or restore while
 * it runs, whether the alerts sent again after a break are all of them, and the
 * newest of what a surface marks as new. A
 * connection that carried figures and stopped leaves them in place and dates
 * them; one that never carried any has nothing to date. Whether anything is
 * still listening is held, so the screen can offer to open it again only when
 * nothing is.
 */
import type { Arrival, Kind } from "@lemonfiber/sdk-ts";
import { carrying, watching, type Reaching } from "../api/asking";
import type { Copying } from "../lib/copying";
import type { Flow } from "../lib/flow";
import type { Newest } from "../lib/news";
import { heardWith, type Heard } from "../lib/stepping";
import { toldWith, type Lines } from "../lib/told";
import type { Alert, Moment } from "../lib/wire";

/** What the stream calls the payload the screens are drawn from. */
const MOMENTS = "dashboard" satisfies Kind;

/** What the stream calls a line said while a wait is still waiting. */
const WAITING = "start" satisfies Kind;

/** What the stream calls one step a walk takes while it takes it. */
const STEP = "step" satisfies Kind;

/** What the stream calls an alert starting or ending. */
const ALERT = "alert" satisfies Kind;

/** What the stream calls the backup or restore running now, or none. */
const COPYING = "copying" satisfies Kind;

/** What the stream calls its word on whether a replay holds every alert. */
const REPLAY = "replay" satisfies Kind;

/** What the stream calls the newest of each kind a surface marks as new. */
const NEWS = "news" satisfies Kind;

/** The live connection, as the console holds it. */
export class Listening {
  /** The figures the stream last carried, where it has carried any. */
  moment = $state<Moment | undefined>(undefined);

  /** Whether the connection is opening, carrying, stale or lost. */
  flow = $state<Flow>("opening");

  /** When what it last carried was true, where it has carried anything. */
  carriedAt = $state<number | undefined>(undefined);

  /** What a wait said while it is still waiting, where one is. */
  waitingSaid = $state<string | undefined>(undefined);

  /** What each job said while it ran, by the name it was given. */
  lines = $state<Lines>({});

  /** Each step heard, by the job of the walk taking it. */
  steps = $state<Heard>({});

  /** The latest alert the stream said start or end, until it is put away. */
  told = $state<Alert | undefined>(undefined);

  /** The backup or restore running now, as the stream last said it. */
  copying = $state<Copying | undefined>(undefined);

  /** The newest of each kind marked as new, as the stream last named them. */
  newest = $state<Newest | undefined>(undefined);

  /** Whether alerts raised during a break may be missing, until seen. */
  missing = $state(false);

  /** Whether anything is still listening. */
  listening = $state(false);

  /** The job that said the newest line, where one did. */
  #waitingFor: string | undefined = undefined;

  /** What ends the listening there is, for as long as there is one. */
  #gate = new AbortController();

  readonly #reaching: () => Reaching;

  constructor(reaching: () => Reaching) {
    this.#reaching = reaching;
  }

  /**
   * Listen to the stream until it is put away.
   *
   * A stream that opened and broke is reopened a few times; one that never
   * opened is tried once, and a stream that has given up looks from here
   * exactly like one that is still trying.
   */
  listen(): void {
    const opening = new AbortController();
    this.#gate = opening;
    const opened = watching(this.#reaching(), opening.signal);
    if (!opened.ok) {
      this.flow = "lost";
      return;
    }

    this.listening = true;
    void (async () => {
      for await (const arrival of opened.arrivals) {
        if (opening.signal.aborted) break;
        if (arrival.at === "lost") {
          this.#lost();
        } else if (carrying(arrival, MOMENTS)) {
          this.moment = arrival.data;
          if (arrival.at === "live") {
            this.flow = "live";
            this.carriedAt = Date.now();
          } else {
            this.flow = "stale";
            this.carriedAt = Date.now() - arrival.quietForMs;
          }
        } else if (carrying(arrival, NEWS)) {
          this.newest = arrival.data;
        } else if (arrival.at === "live") {
          this.#heard(arrival);
        }
      }
      this.listening = false;
    })();
  }

  /**
   * Open the stream again, for a connection nothing is opening on its own.
   *
   * Reopening is what a stream that carried and broke is given; a first
   * opening that failed is not one of those and is tried once. So the asking
   * is the operator's to make, and it is made from the banner that says so.
   */
  reopen(): void {
    this.#gate.abort();
    this.flow = "opening";
    this.listen();
  }

  /** What `job` said so far, or nothing where it said nothing. */
  readonly telling = (job: string): readonly string[] => this.lines[job] ?? [];

  /** Put away the newest line where `job`, which has ended, is what said it. */
  readonly over = (job: string | undefined): void => {
    if (job !== undefined && job === this.#waitingFor) {
      this.waitingSaid = undefined;
    }
  };

  /** Put away the alert on the screen, which the next one replaces anyway. */
  readonly dismiss = (): void => {
    this.told = undefined;
  };

  /** Put away the word that alerts may be missing, once it has been seen. */
  readonly seen = (): void => {
    this.missing = false;
  };

  /**
   * A line, a step, an alert, a running copy or a replay that has just arrived.
   *
   * Only what arrives live is taken: what the stream hands over again after a
   * break is the last of each kind held from before it, already heard once,
   * and taking it twice would bring back a line put away, narrate a step twice,
   * raise an alert again or say again that alerts may be missing after it was
   * seen. A step said for no job belongs to no walk this console can show.
   */
  #heard(arrival: Extract<Arrival, { at: "live" }>): void {
    if (carrying(arrival, WAITING)) {
      this.#said(arrival.job, arrival.data);
    } else if (carrying(arrival, STEP) && arrival.job !== undefined) {
      this.steps = heardWith(this.steps, arrival.job, arrival.data);
    } else if (carrying(arrival, ALERT)) {
      this.told = arrival.data;
    } else if (carrying(arrival, COPYING)) {
      this.copying = arrival.data;
    } else if (carrying(arrival, REPLAY) && arrival.data.alerts === "partial") {
      this.missing = true;
    }
  }

  /**
   * What the stack says while it works, kept under the job that said it where
   * one did.
   */
  #said(job: string | undefined, line: string): void {
    this.waitingSaid = line;
    this.#waitingFor = job;
    if (job !== undefined) this.lines = toldWith(this.lines, job, line);
  }

  /** Stop listening, for a screen that is being put away. */
  stop(): void {
    this.#gate.abort();
  }

  /**
   * A connection that carried figures and stopped leaves them on the screen
   * and says how long ago they were true. One that never carried any has
   * nothing to date.
   */
  #lost(): void {
    this.flow = this.moment === undefined ? "lost" : "stale";
  }
}
