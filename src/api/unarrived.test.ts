import { expect, it, vi } from "vitest";
import { played, readied } from "./streaming";

const arriving = vi.hoisted(() => ({ asked: 0 }));

vi.mock("hls.js", () => {
  arriving.asked += 1;
  throw new Error("nothing answered");
});

/** A video element that plays no playlists itself. */
function element(): HTMLVideoElement {
  const video = document.createElement("video");
  video.canPlayType = (): CanPlayTypeResult => "";
  return video;
}

it("says the player did not load, and asks for it again at the next play", async () => {
  readied(element());
  await vi.waitFor(() => {
    expect(arriving.asked).toBe(1);
  });

  const onstop = vi.fn();
  played(element(), "a-stream", onstop);
  await vi.waitFor(() => {
    expect(onstop).toHaveBeenCalledExactlyOnceWith("unloaded");
  });
});

it("says nothing of a player that did not load once it was let go", async () => {
  const onstop = vi.fn();
  const after = vi.fn();
  played(element(), "a-stream", onstop)();
  played(element(), "a-stream", after);
  await vi.waitFor(() => {
    expect(after).toHaveBeenCalledOnce();
  });
  expect(onstop).not.toHaveBeenCalled();
});
