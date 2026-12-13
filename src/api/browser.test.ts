import { afterEach, describe, expect, it, vi } from "vitest";
import { authenticatorOf, fetching, sending } from "./browser";

const where = "http://127.0.0.1:7777/api/status";

describe("the transport", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("hands one request to the browser and gives back its answer", async () => {
    const answer = {
      ok: true,
      status: 200,
      text: () => Promise.resolve("{}"),
    };
    const asked = vi.fn(() => Promise.resolve(answer));
    vi.stubGlobal("fetch", asked);

    const init = {
      method: "GET",
      headers: { Accept: "application/json" },
      redirect: "error" as const,
      signal: new AbortController().signal,
    };
    const got = await sending(where, init);

    expect(got).toBe(answer);
    expect(asked).toHaveBeenCalledWith(where, init);
  });

  it("hands one held-open request over the same way", async () => {
    const answer = { ok: true, status: 200, body: null };
    const asked = vi.fn(() => Promise.resolve(answer));
    vi.stubGlobal("fetch", asked);

    const init = {
      headers: { Accept: "text/event-stream" },
      signal: new AbortController().signal,
      redirect: "error" as const,
    };
    const got = await fetching(where, init);

    expect(got).toBe(answer);
    expect(asked).toHaveBeenCalledWith(where, init);
  });
});

describe("the authenticator", () => {
  it("is none where the browser offers no credentials", () => {
    expect(authenticatorOf(undefined)).toBeUndefined();
  });

  it("hands each asking to the browser's credentials", async () => {
    const made = { type: "public-key" } as Credential;
    const create = vi.fn(() => Promise.resolve(made));
    const get = vi.fn(() => Promise.resolve(made));
    const credentials = { create, get } as unknown as CredentialsContainer;
    const authenticating = authenticatorOf(credentials);
    const creating: CredentialCreationOptions = {};
    const getting: CredentialRequestOptions = {};
    expect(await authenticating?.create(creating)).toBe(made);
    expect(await authenticating?.get(getting)).toBe(made);
    expect(create).toHaveBeenCalledWith(creating);
    expect(get).toHaveBeenCalledWith(getting);
  });
});
