import { base64url, type Fetching, type Sending } from "@lemonfiber/sdk-ts";
import { describe, expect, it, vi } from "vitest";
import { Keying } from "./keying.svelte";
import { enveloped, here, key } from "./served";
import { CHALLENGED } from "../api/browserkeys";
import {
  browsing,
  challenged,
  imported,
  made,
  registered,
  yubikey,
} from "../api/keylists";
import type { Authenticating } from "../api/webauthn";
import * as m from "../paraglide/messages.js";

/** The stream is never opened here, so nothing needs to answer it. */
const silent: Fetching = () =>
  Promise.resolve({ ok: false, status: 500, body: null });

interface Sent {
  readonly at: string;
  readonly body: unknown;
}

interface Answer {
  readonly status: number;
  readonly body: unknown;
}

/** A refusal lemonfiber words, under `code`. */
const refused = (code: string, summary: string, status = 422): Answer => ({
  status,
  body: enveloped("error", {
    code,
    summary,
    meaning: "Nothing was kept.",
    remedies: [],
    severity: "error",
    state: "actionable",
  }),
});

const bytes = (text: string): ArrayBuffer =>
  new TextEncoder().encode(text).buffer;

/** Bytes as the core reads them in a body. */
const written = (text: string): string =>
  base64url(new TextEncoder().encode(text));

/** An authenticator that makes and asserts as a security key does. */
const touched: Authenticating = {
  create: () =>
    Promise.resolve({
      id: "credential",
      type: "public-key",
      response: {
        attestationObject: bytes("attested"),
        clientDataJSON: bytes("client"),
      },
    } as unknown as Credential),
  get: () =>
    Promise.resolve({
      id: "credential",
      type: "public-key",
      response: {
        authenticatorData: bytes("authenticator"),
        clientDataJSON: bytes("client"),
        signature: bytes("signed"),
      },
    } as unknown as Credential),
};

/** An authenticator the reader turns down. */
const turnedDown: Authenticating = {
  create: () => Promise.reject(new DOMException("no", "NotAllowedError")),
  get: () => Promise.reject(new DOMException("no", "NotAllowedError")),
};

/** An authenticator that gives nothing at all. */
const empty: Authenticating = {
  create: () => Promise.resolve(null),
  get: () => Promise.resolve(null),
};

/** A run reached at `at` whose routes answer as told, by path, noting what was sent. */
function keeping(
  answers: Partial<Record<string, Answer>>,
  sent: Sent[],
  authenticating: Authenticating | "absent" = touched,
  at = named,
): { keying: Keying; onrefused: ReturnType<typeof vi.fn> } {
  const sending: Sending = (url, init) => {
    const path = url.replace(at, "").replace(/\?.*$/, "");
    sent.push({
      at: `${init.method} ${path}`,
      body: init.body === undefined ? undefined : JSON.parse(init.body),
    });
    const answer = answers[`${init.method} ${path}`] ?? {
      status: 404,
      body: "",
    };
    return Promise.resolve({
      ok: answer.status < 400,
      status: answer.status,
      text: () =>
        Promise.resolve(
          typeof answer.body === "string"
            ? answer.body
            : JSON.stringify(answer.body),
        ),
    });
  };
  const onrefused = vi.fn();
  const keying = new Keying({
    reaching: () => ({
      at,
      token: key,
      sending,
      fetching: silent,
      authenticating: authenticating === "absent" ? undefined : authenticating,
    }),
    onrefused,
  });
  return { keying, onrefused };
}

/** The console reached by its name on loopback, where a browser's key is made. */
const named = "http://localhost:7777";

const password = crypto.randomUUID();

/** The credential the browser registered its key as. */
const credential = yubikey.credential ?? "";

const registering: Record<string, Answer> = {
  "POST /api/device-keys/challenge": {
    status: 200,
    body: enveloped(CHALLENGED, challenged),
  },
  "POST /api/device-keys": {
    status: 200,
    body: enveloped("device-key", registered),
  },
  "GET /api/device-keys": {
    status: 200,
    body: enveloped("device-keys", browsing),
  },
};

describe("this browser's key", () => {
  it("is offered by name on loopback and not where the console is reached by an address", () => {
    expect(keeping({}, []).keying.keyer.keyable).toBe(true);
    expect(keeping({}, [], touched, here).keying.keyer.keyable).toBe(false);
    expect(keeping({}, [], "absent").keying.keyer.keyable).toBe(false);
  });

  it("registers what the authenticator made with the challenge, the name and the password", async () => {
    const sent: Sent[] = [];
    const { keying } = keeping(registering, sent);
    await keying.register("yubikey", password);
    expect(sent.map((one) => one.at)).toEqual([
      "POST /api/device-keys/challenge",
      "POST /api/device-keys",
      "GET /api/device-keys",
    ]);
    expect(sent[1]?.body).toEqual({
      name: "yubikey",
      password,
      attestation: {
        platform: "webauthn",
        attestation_object: written("attested"),
        client_data: written("client"),
      },
    });
    expect(keying.browserSaid).toBe(m.browser_registered({ name: "yubikey" }));
    expect(keying.metadataNamed).toBe(false);
    expect(keying.phones).toEqual({ ok: true, value: browsing });
    expect(keying.busy).toBe(false);
  });

  it("offers importing metadata again where the refusal names it, in lemonfiber's words", async () => {
    const { keying } = keeping(
      {
        ...registering,
        "POST /api/device-keys": refused(
          "DEVICE-16",
          "No authenticator metadata is imported.",
        ),
      },
      [],
    );
    await keying.register("yubikey", password);
    expect(keying.metadataNamed).toBe(true);
    expect(keying.browserSaid).toMatchObject({
      said: "No authenticator metadata is imported.",
    });
  });

  it("shows a synced passkey's refusal in lemonfiber's words, offering no import", async () => {
    const { keying } = keeping(
      {
        ...registering,
        "POST /api/device-keys": refused(
          "DEVICE-20",
          "That key is a passkey that may be copied to other devices.",
        ),
      },
      [],
    );
    await keying.register("yubikey", password);
    expect(keying.metadataNamed).toBe(false);
    expect(keying.browserSaid).toMatchObject({
      said: "That key is a passkey that may be copied to other devices.",
    });
  });

  it("sends nothing past the challenge when the reader turns the authenticator down", async () => {
    const sent: Sent[] = [];
    const { keying } = keeping(registering, sent, turnedDown);
    await keying.register("yubikey", password);
    expect(sent.map((one) => one.at)).toEqual([
      "POST /api/device-keys/challenge",
    ]);
    expect(keying.browserSaid).toBe(m.browser_declined());
  });

  it("says the browser could not ask its key when the authenticator fails otherwise", async () => {
    const broken: Authenticating = {
      create: () => Promise.reject(new TypeError("no authenticator")),
      get: () => Promise.reject(new TypeError("no authenticator")),
    };
    const { keying } = keeping(registering, [], broken);
    await keying.register("yubikey", password);
    expect(keying.browserSaid).toBe(m.browser_unanswered());
  });

  it("says so when the authenticator gives nothing", async () => {
    const { keying } = keeping(registering, [], empty);
    await keying.register("yubikey", password);
    expect(keying.browserSaid).toBe(m.browser_declined());
  });

  it("says the challenge's refusal, passing on a refused key", async () => {
    const { keying, onrefused } = keeping(
      {
        "POST /api/device-keys/challenge": refused(
          "AUTH-1",
          "That key is not accepted.",
          401,
        ),
      },
      [],
    );
    await keying.register("yubikey", password);
    expect(keying.browserSaid).toBeDefined();
    expect(onrefused).toHaveBeenCalledOnce();
  });

  it("asks nothing where no key can be made here", async () => {
    const sent: Sent[] = [];
    const { keying } = keeping(registering, sent, "absent");
    await keying.register("yubikey", password);
    await keying.prove(
      { name: "home", scope: "read", purpose: "home-assistant" },
      false,
      { name: "yubikey", credential },
    );
    expect(sent).toEqual([]);
  });

  it("imports the metadata file as it was read, with the password", async () => {
    const sent: Sent[] = [];
    const { keying } = keeping(
      {
        ...registering,
        "POST /api/device-keys/metadata": {
          status: 200,
          body: enveloped("device-key-metadata", imported),
        },
      },
      sent,
    );
    await keying.ask({
      doing: "device-key-metadata-import",
      metadata: "eyJ.blob.sig",
      password,
    });
    expect(sent[0]).toEqual({
      at: "POST /api/device-keys/metadata",
      body: { metadata: "eyJ.blob.sig", password },
    });
    expect(keying.browserSaid).toBe(m.metadata_imported({ serial: 72 }));
    expect(keying.phones).toEqual({ ok: true, value: browsing });
  });

  it("names the keys an import revoked", async () => {
    const { keying } = keeping(
      {
        ...registering,
        "POST /api/device-keys/metadata": {
          status: 200,
          body: enveloped("device-key-metadata", {
            ...imported,
            revoked: ["old", "spare"],
          }),
        },
      },
      [],
    );
    await keying.importMetadata("eyJ.blob.sig", password);
    expect(keying.browserSaid).toBe(
      `${m.metadata_imported({ serial: 72 })} ${m.metadata_revoked({ names: "old, spare" })}`,
    );
  });

  it("says an import's refusal in lemonfiber's words", async () => {
    const { keying } = keeping(
      {
        "POST /api/device-keys/metadata": refused(
          "DEVICE-25",
          "That file is not the signed authenticator metadata.",
        ),
      },
      [],
    );
    await keying.importMetadata("not a blob", password);
    expect(keying.browserSaid).toMatchObject({
      said: "That file is not the signed authenticator metadata.",
    });
  });

  it("mints with the browser key's assertion in place of the password", async () => {
    const sent: Sent[] = [];
    const { keying } = keeping(
      {
        "POST /api/device-keys/yubikey/challenge": {
          status: 200,
          body: enveloped(CHALLENGED, challenged),
        },
        "POST /api/keys": { status: 200, body: enveloped("minted-key", made) },
      },
      sent,
    );
    await keying.ask({
      doing: "device-key-challenge",
      mint: { name: "home", scope: "read", purpose: "home-assistant" },
      claim: false,
      key: { name: "yubikey", credential: credential },
    });
    expect(sent[1]).toEqual({
      at: "POST /api/keys",
      body: expect.objectContaining({
        name: "home",
        scope: "read",
        purpose: "home-assistant",
        device: "yubikey",
        challenge: challenged.challenge,
        assertion: {
          authenticator_data: written("authenticator"),
          client_data: written("client"),
          signature: written("signed"),
        },
      }) as unknown,
    });
    expect(sent[1]?.body).not.toHaveProperty("password");
    expect(keying.minted).toEqual(made);
  });

  it("mints a claim with the browser key's assertion", async () => {
    const sent: Sent[] = [];
    const { keying } = keeping(
      {
        "POST /api/device-keys/yubikey/challenge": {
          status: 200,
          body: enveloped(CHALLENGED, challenged),
        },
      },
      sent,
    );
    await keying.prove(
      { name: "home", scope: "read", purpose: "home-assistant" },
      true,
      { name: "yubikey", credential: credential },
    );
    expect(sent.map((one) => one.at)).toEqual([
      "POST /api/device-keys/yubikey/challenge",
      "POST /api/keys",
    ]);
  });

  it("mints nothing when the reader turns the authenticator down", async () => {
    const sent: Sent[] = [];
    const { keying } = keeping(
      {
        "POST /api/device-keys/yubikey/challenge": {
          status: 200,
          body: enveloped(CHALLENGED, challenged),
        },
      },
      sent,
      turnedDown,
    );
    await keying.prove(
      { name: "home", scope: "read", purpose: "home-assistant" },
      false,
      { name: "yubikey", credential: credential },
    );
    expect(sent).toHaveLength(1);
    expect(keying.said).toBe(m.browser_declined());
  });

  it("mints nothing when the authenticator gives no assertion", async () => {
    const sent: Sent[] = [];
    const { keying } = keeping(
      {
        "POST /api/device-keys/yubikey/challenge": {
          status: 200,
          body: enveloped(CHALLENGED, challenged),
        },
      },
      sent,
      empty,
    );
    await keying.prove(
      { name: "home", scope: "read", purpose: "home-assistant" },
      false,
      { name: "yubikey", credential: credential },
    );
    expect(sent).toHaveLength(1);
    expect(keying.said).toBe(m.browser_declined());
  });

  it("asks no authenticator for a mint whose name holds a line break", async () => {
    const sent: Sent[] = [];
    const { keying } = keeping(
      {
        "POST /api/device-keys/yubikey/challenge": {
          status: 200,
          body: enveloped(CHALLENGED, challenged),
        },
      },
      sent,
      turnedDown,
    );
    await keying.prove(
      { name: "home\nkey", scope: "read", purpose: "home-assistant" },
      false,
      { name: "yubikey", credential: credential },
    );
    expect(sent).toHaveLength(1);
    expect(keying.said).toBe(m.browser_unsignable());
  });

  it("says the device challenge's refusal in lemonfiber's words", async () => {
    const { keying } = keeping(
      {
        "POST /api/device-keys/yubikey/challenge": refused(
          "DEVICE-9",
          "No active device key goes by that name.",
        ),
      },
      [],
    );
    await keying.prove(
      { name: "home", scope: "read", purpose: "home-assistant" },
      false,
      { name: "yubikey", credential: credential },
    );
    expect(keying.said).toMatchObject({
      said: "No active device key goes by that name.",
    });
  });

  it("registers through the panel's asking", async () => {
    const sent: Sent[] = [];
    const { keying } = keeping(registering, sent);
    keying.keyer.onask({
      doing: "device-key-register",
      name: "yubikey",
      password,
    });
    await vi.waitFor(() => {
      expect(keying.browserSaid).toBe(
        m.browser_registered({ name: "yubikey" }),
      );
    });
  });
});
