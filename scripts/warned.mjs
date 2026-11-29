/**
 * The Svelte compiler warnings this surface refuses to build.
 *
 * The compiler reads the markup it is given and says so when a control only a
 * pointer can reach — a `<div>` carrying a click handler, with no keyboard
 * handler, no role and no place in the tab order. Nothing was reading what it
 * said, so the warning was printed and the build went on.
 *
 * The whole `a11y_` family is refused rather than a list of codes, so a code a
 * later Svelte adds arrives already refused.
 */

/** Every accessibility warning the compiler emits, the ones not yet written included. */
const FAMILY = "a11y_";

/** The directory holding a dependency's own markup, which is not this repository's to change. */
const THEIRS = "node_modules";

/** What stands between one segment of a path and the next, on either kind of host. */
const SEPARATOR = /[/\\]/u;

/**
 * Whether a warning was raised in a dependency's own markup.
 *
 * Read as a segment of the path rather than as text inside it: a directory named
 * `node_modules_cache` is this repository's, and a file under it is markup this
 * repository writes and answers for.
 */
function theirs(filename) {
  return filename.split(SEPARATOR).includes(THEIRS);
}

/**
 * The last line of a warning's message, which is the documentation link. The
 * code is printed beside the message and the link is that code appended to
 * `https://svelte.dev/e/`, so the refusal keeps one line per warning.
 */
const LINK = /\n[^\n]*$/;

/**
 * The one warning one file answers in another way, with where and why.
 *
 * The player plays a stream whose subtitles travel inside it: the browser, or
 * hls.js, reads each subtitle the stream carries into the element's own text
 * tracks, where its controls offer them. There is no separate captions file to
 * name in a `<track>`, and one naming nothing would be a caption that is not
 * there. Answered here, by file and code, so no other video is let off.
 */
const ANSWERED = [
  {
    code: "a11y_media_has_caption",
    file: ["src", "routes", "Player.svelte"],
  },
];

/** Whether a warning is the one a file answers in another way. */
function answered(warning) {
  const path = (warning.filename ?? "").split(SEPARATOR);
  return ANSWERED.some(
    ({ code, file }) =>
      warning.code === code &&
      file.every((part, at) => path.at(at - file.length) === part),
  );
}

/** Whether a compiler warning is one this surface refuses to build. */
export function refuses(warning) {
  return (
    warning.code.startsWith(FAMILY) &&
    !theirs(warning.filename ?? "") &&
    !answered(warning)
  );
}

/** Where a refused warning was raised, as a path and a line. */
export function raisedAt(warning) {
  const where = warning.filename ?? "unknown";
  return warning.start === undefined
    ? where
    : `${where}:${String(warning.start.line)}`;
}

/** What a refused warning says: its code, and the sentence behind it. */
export function refusal(warning) {
  return `${warning.code}: ${warning.message.replace(LINK, "")}`;
}
