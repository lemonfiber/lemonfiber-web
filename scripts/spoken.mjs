/**
 * Whether a template states words in place rather than taking them from a key.
 */
import { parse } from "svelte/compiler";

/**
 * The attributes whose value is read out to somebody who cannot see the screen.
 *
 * An accessible name is a sentence a person reads, and one written in the
 * template is a sentence no translator sees and `scripts/words.mjs` never
 * reads — which is the corpus that refuses an idiom, an undeclared acronym and
 * a fault named beside the reader. One word is enough here: none of these
 * carries anything but words, and `alt=""` carries none at all.
 */
const NAMES = new Set([
  "alt",
  "aria-description",
  "aria-label",
  "aria-placeholder",
  "aria-roledescription",
  "aria-valuetext",
  "placeholder",
  "title",
]);

/** How many words make a run of them a sentence rather than a name. */
const A_LABEL = 2;

/** The words a piece of text holds, with everything that is not one left out. */
function wordsIn(said) {
  return said
    .trim()
    .split(/\s+/)
    .filter((word) => /[A-Za-z]{2,}/.test(word));
}

/** What one attribute states in place, as against what it takes from a key. */
function stated(value) {
  if (!Array.isArray(value)) return "";
  return value
    .filter((part) => part.type === "Text" && typeof part.data === "string")
    .map((part) => part.data)
    .join("");
}

/** How many words make this attribute prose, or nothing where it holds none. */
function enoughFor(name, component) {
  if (NAMES.has(name)) return 1;
  return component ? A_LABEL : undefined;
}

/** The words one node states in place, attribute by attribute. */
function namesIn(node) {
  const found = [];
  const component =
    node.type === "Component" || node.type === "SvelteComponent";
  const attributes = Array.isArray(node.attributes) ? node.attributes : [];
  for (const attribute of attributes) {
    if (attribute.type !== "Attribute") continue;
    const wanted = enoughFor(attribute.name, component);
    if (wanted === undefined) continue;
    const words = wordsIn(stated(attribute.value));
    if (words.length >= wanted) {
      found.push(`${attribute.name}="${words.join(" ")}"`);
    }
  }
  return found;
}

/** The words one node states in place, without reading what it holds. */
function spokenBy(node) {
  if (node.type !== "Text") return namesIn(node);
  const words = typeof node.data === "string" ? wordsIn(node.data) : [];
  return words.length >= A_LABEL ? [words.join(" ")] : [];
}

/**
 * Every run of words a template states in place rather than taking from a key.
 *
 * Three places one can sit. A text node is the obvious one. An accessible name
 * lives in an attribute, and is read out to exactly the reader who has nothing
 * else to go on. An argument handed to a component is a sentence the component
 * draws, wherever the component happens to draw it.
 *
 * The whole tree is walked rather than a named few of its branches. What a
 * block holds is under `consequent`, `alternate`, `body` or `fallback`
 * depending on the block, and a walk that named its way down reached the markup
 * outside every one of them and none of the markup inside. Attributes are read
 * by name and not descended into: the text inside one is a class list as often
 * as it is a sentence.
 */
export function proseIn(tree) {
  const found = [];
  const visit = (node) => {
    if (node === null || typeof node !== "object") return;
    if (Array.isArray(node)) {
      for (const child of node) visit(child);
      return;
    }
    if (node.type === "Comment" || node.type === "Attribute") return;
    found.push(...spokenBy(node));
    for (const [key, child] of Object.entries(node)) {
      if (key !== "attributes" && key !== "metadata") visit(child);
    }
  };
  visit(tree);
  return found;
}

/** The rule, with what it must refuse and what it must let through. */
export const SPOKEN_IN_PLACE = {
  rule: "prose in the template",
  find: (markup) => proseIn(parse(markup, { modern: true }).fragment),
  refuses: [
    "<p>Every figure below is the last one confirmed</p>",
    '<button aria-label="Hide this record"></button>',
    '<img src={art} alt="A poster nobody wrote a key for" />',
    '<abbr title="What that word means"></abbr>',
    '<input placeholder="The key lemonfiber printed" />',
    '<Action label="Try again" />',
    "{#if lost}<p>Nothing is trying again</p>{/if}",
    '{#each rows as row}<button aria-label="Hide this row"></button>{/each}',
  ],
  allows: [
    "<p>{m.banner_contact_prose()}</p>",
    "<button aria-label={m.action_hide_record()}></button>",
    '<img src={art} alt="" />',
    '<Action label={m.action_try_again()} weight="firm" />',
    '<span class="tag alarm" role="status"></span>',
    "{#if lost}<p>{m.banner_contact_prose()}</p>{/if}",
  ],
};
