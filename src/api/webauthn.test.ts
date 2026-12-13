import { describe, expect, it, vi } from "vitest";
import { asserted, bytesOf, made, type Authenticating } from "./webauthn";

const text = (bytes: BufferSource | undefined): string =>
  new TextDecoder().decode(bytes);

/** An authenticator that notes what it was asked and gives nothing. */
function noting(): Authenticating & {
  readonly created: CredentialCreationOptions[];
  readonly got: CredentialRequestOptions[];
} {
  const created: CredentialCreationOptions[] = [];
  const got: CredentialRequestOptions[] = [];
  return {
    created,
    got,
    create: vi.fn((options: CredentialCreationOptions) => {
      created.push(options);
      return Promise.resolve(null);
    }),
    get: vi.fn((options: CredentialRequestOptions) => {
      got.push(options);
      return Promise.resolve(null);
    }),
  };
}

describe("asking this browser's authenticator", () => {
  it("reads base64url with and without the padding it leaves off", () => {
    expect(text(bytesOf("Y2hhbGxlbmdl"))).toBe("challenge");
    expect(text(bytesOf("aGk"))).toBe("hi");
    expect([...bytesOf("-_8")]).toEqual([251, 255]);
  });

  it("makes a key for the console's host with the core's challenge, verified and not discoverable", async () => {
    const authenticator = noting();
    await made(
      authenticator,
      "lemonfiber.home.arpa",
      "Y2hhbGxlbmdl",
      "yubikey",
    );
    const asked = authenticator.created[0]?.publicKey;
    expect(text(asked?.challenge)).toBe("challenge");
    expect(asked?.rp).toEqual({
      id: "lemonfiber.home.arpa",
      name: "lemonfiber",
    });
    expect(asked?.user.name).toBe("yubikey");
    expect(asked?.pubKeyCredParams).toEqual([{ type: "public-key", alg: -7 }]);
    expect(asked?.attestation).toBe("direct");
    expect(asked?.authenticatorSelection).toEqual({
      userVerification: "required",
      residentKey: "discouraged",
    });
  });

  it("asserts over the mint's digest with the registered credential, for the console's host", async () => {
    const authenticator = noting();
    const digest = new TextEncoder().encode("digest");
    await asserted(authenticator, "lemonfiber.home.arpa", "Y3JlZA", digest);
    const asked = authenticator.got[0]?.publicKey;
    expect(text(asked?.challenge)).toBe("digest");
    expect(asked?.rpId).toBe("lemonfiber.home.arpa");
    expect(text(asked?.allowCredentials?.[0]?.id)).toBe("cred");
    expect(asked?.userVerification).toBe("required");
  });
});
