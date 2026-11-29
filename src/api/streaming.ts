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
 * element. One that can do neither is told so rather than shown a player that
 * will never start. Nothing is retried in the background: a stream that stops
 * for good says so, and is never left looking as if it were about to start.
 */
import Hls from "hls.js";

/** The type a stream's playlist is served as. */
const PLAYLIST = "application/vnd.apple.mpegurl";

/** The code an element gives up with where fetching the stream failed: `MediaError.MEDIA_ERR_NETWORK`. */
export const UNFETCHED = 2;

/** Why a stream stopped for good. */
export type Stopped =
  /** Nothing answered at the address from where this browser is. */
  | "unreached"
  /** Something answered, and it was not a stream this browser could go on playing. */
  | "stopped";

/** What handing a stream to the element came to. */
export type Played =
  /** It is playing, or on its way to; `stop` lets it go. */
  | { readonly at: "playing"; readonly stop: () => void }
  /** This browser can play no such stream. */
  | { readonly at: "unplayable" };

/** Why the element gave up on a stream it was handed itself. */
function elementStopped(video: HTMLVideoElement): Stopped {
  return video.error?.code === UNFETCHED ? "unreached" : "stopped";
}

/**
 * Play the stream at `source` in `video`, calling `onstop` once if it stops
 * for good: out of reach, refused at the door, or not a stream at all.
 *
 * hls.js runs in the page rather than in a worker of its own, so the page asks
 * for nothing its policy does not already allow.
 */
export function played(
  video: HTMLVideoElement,
  source: string,
  onstop: (why: Stopped) => void,
): Played {
  if (video.canPlayType(PLAYLIST) !== "") {
    const failed = (): void => {
      onstop(elementStopped(video));
    };
    video.addEventListener("error", failed, { once: true });
    video.src = source;
    return {
      at: "playing",
      stop: () => {
        video.removeEventListener("error", failed);
        video.removeAttribute("src");
        video.load();
      },
    };
  }

  if (!Hls.isSupported()) return { at: "unplayable" };

  const hls = new Hls({ enableWorker: false });
  hls.on(Hls.Events.ERROR, (_event, data) => {
    if (!data.fatal) return;
    hls.destroy();
    const unanswered =
      data.type === Hls.ErrorTypes.NETWORK_ERROR &&
      (data.response?.code ?? 0) === 0;
    onstop(unanswered ? "unreached" : "stopped");
  });
  hls.loadSource(source);
  hls.attachMedia(video);
  return {
    at: "playing",
    stop: () => {
      hls.destroy();
    },
  };
}
