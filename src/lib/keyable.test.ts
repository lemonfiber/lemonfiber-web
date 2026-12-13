import { describe, expect, it } from "vitest";
import { keyableHost } from "./keyable";

/** The address a console is reached at, by its scheme and its host. */
const reached = (scheme: string, host: string): string => `${scheme}://${host}`;

describe("where a browser's key can be made", () => {
  it.each([
    ["https", "lemonfiber.home.arpa:8443", "lemonfiber.home.arpa"],
    ["https", "den.example", "den.example"],
    ["http", "localhost:8080", "localhost"],
    ["http", "console.localhost", "console.localhost"],
  ])("is %s at %s, reached by its name", (scheme, host, name) => {
    expect(keyableHost(reached(scheme, host))).toBe(name);
  });

  it.each([
    ["an IP address over https", "https", "198.51.100.20:8443"],
    ["an IPv6 address", "https", "[fd00::20]:8443"],
    ["loopback by its address", "http", "127.0.0.1:8080"],
    ["a name over plain http", "http", "lemonfiber.home.arpa"],
    ["a name over anything else", "ftp", "den.example"],
  ])("is not %s", (_, scheme, host) => {
    expect(keyableHost(reached(scheme, host))).toBeUndefined();
  });

  it("is not where there is no address at all", () => {
    expect(keyableHost("not an address")).toBeUndefined();
  });
});
