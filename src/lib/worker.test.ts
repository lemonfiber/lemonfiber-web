import { describe, expect, it, vi } from "vitest";
import { serve, type Scope } from "./worker";

/** A worker's scope that keeps each listener it is given, by the event it is for. */
function scoped(): {
  readonly scope: Scope;
  readonly listeners: Map<string, (event: unknown) => void>;
  readonly showNotification: ReturnType<typeof vi.fn>;
  readonly openWindow: ReturnType<typeof vi.fn>;
} {
  const listeners = new Map<string, (event: unknown) => void>();
  const showNotification = vi.fn(() => Promise.resolve());
  const openWindow = vi.fn(() => Promise.resolve(null));
  const scope = {
    registration: {
      scope: "http://localhost:7777/assets/",
      showNotification,
    },
    clients: { openWindow },
    addEventListener: (type: string, listener: (event: unknown) => void) => {
      listeners.set(type, listener);
    },
  } as unknown as Scope;
  return { scope, listeners, showNotification, openWindow };
}

describe("the surface's worker", () => {
  it("shows the household's one sentence on a push, and is kept alive until it shows", () => {
    const { scope, listeners, showNotification } = scoped();
    serve(scope);
    const waitUntil = vi.fn();
    listeners.get("push")?.({ waitUntil });
    expect(showNotification).toHaveBeenCalledWith("There is news from home.");
    expect(waitUntil).toHaveBeenCalledWith(
      showNotification.mock.results[0]?.value,
    );
  });

  it("closes what it showed on a press and opens the surface", () => {
    const { scope, listeners, openWindow } = scoped();
    serve(scope);
    const close = vi.fn();
    const waitUntil = vi.fn();
    listeners.get("notificationclick")?.({
      notification: { close },
      waitUntil,
    });
    expect(close).toHaveBeenCalled();
    expect(openWindow).toHaveBeenCalledWith("http://localhost:7777/");
    expect(waitUntil).toHaveBeenCalledWith(openWindow.mock.results[0]?.value);
  });

  it("handles no request and keeps nothing", () => {
    const { scope, listeners } = scoped();
    serve(scope);
    expect([...listeners.keys()].sort()).toEqual(["notificationclick", "push"]);
  });
});
