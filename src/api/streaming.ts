/**
 * Playing one stream lemonfiber handed a member, in the page's own video element.
 *
 * The address is lemonfiber's answer to asking to play a title: the household's
 * front door, with a pass in it that lemonfiber issued for that title and that
 * member. It is handed on exactly as it came. Nothing here builds an address,
 * reads what is in one, or carries a session, a key or a permission: the door
 * asks lemonfiber about the pass on every request, and refuses what lemonfiber
 * does not confirm.
 *
 * A browser that plays the stream's playlists itself is given the address. Any
 * other is given it through hls.js, which reads the same playlists into the
 * element and is loaded only by a browser that needs it. One that can do neither
 * is told so rather than shown a player that will never start. Nothing is retried in the background: a stream that stops
 * for good says so, and is never left looking as if it were about to start.
 */
import type Hls from "hls.js";

/** The type a stream's playlist is served as. */
const PLAYLIST = "application/vnd.apple.mpegurl";

/** The code an element gives up with where fetching the stream failed: `MediaError.MEDIA_ERR_NETWORK`. */
export const UNFETCHED = 2;

/** Why a stream stopped for good. */
export type Stopped =
  /** Nothing answered at the address from where this browser is. */
  | "unreached"
  /** Something answered, and it was not a stream this browser could go on playing. */
  | "stopped"
  /** This browser can play no such stream. */
  | "unplayable"
  /** What this browser needs to play it did not arrive. */
  | "unloaded";

/** hls.js, once it was asked for; asked for again where it did not arrive. */
let reader: Promise<typeof Hls> | undefined;

/** hls.js, loaded the first time it is asked for. */
function reading(): Promise<typeof Hls> {
  reader ??= import("hls.js").then(
    (arrived) => arrived.default,
    (failed: unknown) => {
      reader = undefined;
      throw failed;
    },
  );
  return reader;
}

/** Whether `video` plays a stream's playlists itself. */
const itself = (video: HTMLVideoElement): boolean =>
  video.canPlayType(PLAYLIST) !== "";

/**
 * Load what this browser needs to play a stream before one is asked for, so
 * pressing play waits for the stream alone. Where it does not arrive nothing is
 * said yet: playing asks for it again.
 */
export function readied(
  video: HTMLVideoElement = document.createElement("video"),
): void {
  if (!itself(video)) void reading().catch(() => undefined);
}

/** Why the element gave up on a stream it was handed itself. */
function elementStopped(video: HTMLVideoElement): Stopped {
  return video.error?.code === UNFETCHED ? "unreached" : "stopped";
}

/** Read the stream at `source` into `video` through `reader`; answers how to let it go. */
function readInto(
  video: HTMLVideoElement,
  source: string,
  Reader: typeof Hls,
  onstop: (why: Stopped) => void,
): () => void {
  const hls = new Reader({ enableWorker: false });
  hls.on(Reader.Events.ERROR, (_event, data) => {
    if (!data.fatal) return;
    hls.destroy();
    const unanswered =
      data.type === Reader.ErrorTypes.NETWORK_ERROR &&
      (data.response?.code ?? 0) === 0;
    onstop(unanswered ? "unreached" : "stopped");
  });
  hls.loadSource(source);
  hls.attachMedia(video);
  return () => {
    hls.destroy();
  };
}

/**
 * Play the stream at `source` in `video`, calling `onstop` once if it stops
 * for good: out of reach, refused at the door, not a stream at all, or one this
 * browser cannot play. Answers how to let it go, after which nothing is said.
 *
 * hls.js runs in the page rather than in a worker of its own, so the page asks
 * for nothing its policy does not already allow.
 */
export function played(
  video: HTMLVideoElement,
  source: string,
  onstop: (why: Stopped) => void,
): () => void {
  if (itself(video)) {
    const failed = (): void => {
      onstop(elementStopped(video));
    };
    video.addEventListener("error", failed, { once: true });
    video.src = source;
    return () => {
      video.removeEventListener("error", failed);
      video.removeAttribute("src");
      video.load();
    };
  }

  let gone = false;
  let stop = (): void => undefined;
  reading().then(
    (Reader) => {
      if (gone) return;
      if (Reader.isSupported()) stop = readInto(video, source, Reader, onstop);
      else onstop("unplayable");
    },
    () => {
      if (!gone) onstop("unloaded");
    },
  );
  return () => {
    gone = true;
    stop();
  };
}
