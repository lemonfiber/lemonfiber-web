/**
 * Whether this browser's key can be registered from where the console is
 * reached.
 *
 * `WebAuthn` binds a key to a name, so a console reached by an IP address
 * offers none, and a key made over plain `http` other than on loopback would
 * be made where anything on the way could read the asking. The page's own
 * address is all this reads.
 */

/** The names that are this machine's own, which a browser treats as secure over `http`. */
const LOOPBACK = "localhost";

/** Whether a host as an address writes it is an IP address rather than a name. */
function isAddress(host: string): boolean {
  return host.startsWith("[") || /^\d+(?:\.\d+){3}$/u.test(host);
}

/** Whether a host is this machine's own name. */
function isLoopback(host: string): boolean {
  return host === LOOPBACK || host.endsWith(`.${LOOPBACK}`);
}

/** The host a browser's key is made for, where the console reached at `at` may make one. */
export function keyableHost(at: string): string | undefined {
  const reached = URL.parse(at);
  if (reached === null || isAddress(reached.hostname)) return undefined;
  if (reached.protocol === "https:") return reached.hostname;
  return reached.protocol === "http:" && isLoopback(reached.hostname)
    ? reached.hostname
    : undefined;
}
