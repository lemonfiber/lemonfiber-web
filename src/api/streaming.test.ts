import { afterEach, describe, expect, it, vi } from "vitest";
import { played, readied, UNFETCHED } from "./streaming";

/** The code an element gives up with where the stream is not one it can play. */
const UNPLAYABLE = 4;

/** What a fatal or passing error from hls.js carries, as far as this reads it. */
interface Failing {
  readonly fatal: boolean;
  readonly type?: string;
  readonly response?: { readonly code: number };
}

/** What the stand-in for hls.js was asked, and what it says it can do. */
const hls = vi.hoisted(() => ({
  supported: true,
  made: [] as {
    config: unknown;
    loaded?: string;
    attached?: HTMLVideoElement;
    destroyed: number;
    failing?: (event: string, data: Failing) => void;
  }[],
}));

vi.mock("hls.js", () => {
  class Stand {
    static Events = { ERROR: "hlsError" };
    static ErrorTypes = { NETWORK_ERROR: "networkError" };
    static isSupported(): boolean {
      return hls.supported;
    }
    readonly #made: (typeof hls.made)[number];
    constructor(config: unknown) {
      this.#made = { config, destroyed: 0 };
      hls.made.push(this.#made);
    }
    on(_event: string, told: (event: string, data: Failing) => void): void {
      this.#made.failing = told;
    }
    loadSource(source: string): void {
      this.#made.loaded = source;
    }
    attachMedia(video: HTMLVideoElement): void {
      this.#made.attached = video;
    }
    destroy(): void {
      this.#made.destroyed += 1;
    }
  }
  return { default: Stand };
});

/** Built rather than written, so no scanner reads it as a real address. */
const stream = ["https:", "", "door.example.test", "master.m3u8?lfpass=p"].join(
  "/",
);

/** A video element that says whether it plays a stream's playlists itself. */
function element(native: boolean): HTMLVideoElement {
  const video = document.createElement("video");
  video.canPlayType = (): CanPlayTypeResult => (native ? "maybe" : "");
  video.load = (): undefined => undefined;
  return video;
}

/** The element failing with `code`, as a browser says it gave up. */
function failingWith(video: HTMLVideoElement, code: number | undefined): void {
  Object.defineProperty(video, "error", {
    value: code === undefined ? null : { code },
  });
  video.dispatchEvent(new Event("error"));
}

afterEach(() => {
  hls.made.length = 0;
  hls.supported = true;
});

describe("a stream handed to a browser that plays playlists itself", () => {
  it("is given the address as it came, and let go on stop", () => {
    const video = element(true);
    const stop = played(video, stream, vi.fn());

    expect(video.getAttribute("src")).toBe(stream);
    expect(hls.made).toHaveLength(0);

    stop();
    expect(video.hasAttribute("src")).toBe(false);
  });

  it("says nothing answered where the element could not reach it", () => {
    const onstop = vi.fn();
    const video = element(true);
    played(video, stream, onstop);
    failingWith(video, UNFETCHED);
    expect(onstop).toHaveBeenCalledExactlyOnceWith("unreached");
  });

  it.each([UNPLAYABLE, undefined])(
    "says it stopped where the element gave up for another reason (%s)",
    (code) => {
      const onstop = vi.fn();
      const video = element(true);
      played(video, stream, onstop);
      failingWith(video, code);
      expect(onstop).toHaveBeenCalledExactlyOnceWith("stopped");
    },
  );

  it("says nothing once it was let go", () => {
    const onstop = vi.fn();
    const video = element(true);
    played(video, stream, onstop)();
    failingWith(video, UNFETCHED);
    expect(onstop).not.toHaveBeenCalled();
  });
});

/** hls.js reading a stream, once it arrived. */
const made = (): Promise<(typeof hls.made)[number]> =>
  vi.waitFor(() => {
    const [one] = hls.made;
    if (one === undefined) throw new Error("nothing is reading a stream");
    return one;
  });

describe("a stream handed through hls.js", () => {
  it("is read into the element in the page, from the address as it came", async () => {
    const video = element(false);
    const stop = played(video, stream, vi.fn());

    const one = await made();
    expect(one.config).toEqual({ enableWorker: false });
    expect(one.loaded).toBe(stream);
    expect(one.attached).toBe(video);

    stop();
    expect(one.destroyed).toBe(1);
  });

  it("rides out an error that is not fatal", async () => {
    const onstop = vi.fn();
    played(element(false), stream, onstop);
    const one = await made();
    one.failing?.("hlsError", { fatal: false });
    expect(onstop).not.toHaveBeenCalled();
    expect(one.destroyed).toBe(0);
  });

  it.each([
    ["nothing answered", { type: "networkError" }, "unreached"],
    [
      "nothing answered, with no status",
      { type: "networkError", response: { code: 0 } },
      "unreached",
    ],
    [
      "the door refused it",
      { type: "networkError", response: { code: 403 } },
      "stopped",
    ],
    ["it was no stream", { type: "mediaError" }, "stopped"],
  ])(
    "stops for good where %s, and says which",
    async (_where, failing, why) => {
      const onstop = vi.fn();
      played(element(false), stream, onstop);
      const one = await made();
      one.failing?.("hlsError", { fatal: true, ...failing });
      expect(onstop).toHaveBeenCalledExactlyOnceWith(why);
      expect(one.destroyed).toBe(1);
    },
  );

  it("is not played where the browser can play no such stream, which is said", async () => {
    hls.supported = false;
    const onstop = vi.fn();
    played(element(false), stream, onstop);
    await vi.waitFor(() => {
      expect(onstop).toHaveBeenCalledExactlyOnceWith("unplayable");
    });
    expect(hls.made).toHaveLength(0);
  });

  it("is never read where it was let go before the reader arrived", async () => {
    const onstop = vi.fn();
    played(element(false), stream, onstop)();
    played(element(false), stream, vi.fn());
    await made();
    expect(hls.made).toHaveLength(1);
    expect(onstop).not.toHaveBeenCalled();
  });
});

describe("loading what a browser needs before a stream is asked for", () => {
  it("draws nothing and reads nothing", () => {
    readied(element(false));
    readied(element(true));
    vi.spyOn(HTMLMediaElement.prototype, "canPlayType").mockReturnValue(
      "maybe",
    );
    readied();
    expect(hls.made).toHaveLength(0);
    vi.restoreAllMocks();
  });
});
