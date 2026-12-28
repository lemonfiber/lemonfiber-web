/**
 * Where a component tells a state by colour alone.
 *
 * A component draws a state through a class it switches on, an attribute it
 * sets or a style it binds. Where every rule its own stylesheet writes for
 * that hook paints and lays nothing out, the state is told by colour, and the
 * element must also tell it another way: by drawing a mark, the glyph of a
 * state or of a severity, or by drawing something else under the very
 * condition that chose the colour, which is where its words change with it.
 */
import { parse } from "svelte/compiler";

/** The components that are the glyphs: a shape for each state or severity. */
export const GLYPHS = new Set(["StateMark", "ToneMark"]);

/** The edges a border names, the bare shorthand among them. */
export const EDGES = [
  "",
  "-top",
  "-right",
  "-bottom",
  "-left",
  "-block",
  "-block-start",
  "-block-end",
  "-inline",
  "-inline-start",
  "-inline-end",
];

/** The properties that paint and lay nothing out. */
const PAINT = new Set([
  "color",
  "background",
  "background-color",
  "outline-color",
  "fill",
  "stroke",
  "text-decoration-color",
  "column-rule-color",
  ...EDGES.map((edge) => `border${edge}-color`),
]);

/** A reference to a custom property. */
const READS_A_TOKEN = /var\(\s*(--[\w-]+)/g;

/** One character of a custom property's name. */
const NAMES = /[\w-]/;

/** One character of white space. */
const SPACE = /\s/;

/** Where a run of characters that `kind` matches, starting at `from`, ends. */
function past(css, from, kind) {
  let at = from;
  while (at < css.length && kind.test(css[at])) at += 1;
  return at;
}

/**
 * The declaration whose name starts at `at`, where one does, and where to
 * look for the next.
 */
function declarationAt(css, at) {
  const end = past(css, at + 2, NAMES);
  const colon = past(css, end, SPACE);
  if (end === at + 2 || css[colon] !== ":") return { next: end };
  const value = past(css, colon + 1, SPACE);
  const close = css.indexOf(";", value);
  if (close <= value) return { next: end };
  return {
    declared: [css.slice(at, end), css.slice(value, close)],
    next: close + 1,
  };
}

/**
 * Every custom property a stylesheet declares, with the value it is given,
 * read in one pass: a name, a colon, and a value up to its semicolon.
 */
function declarations(css) {
  const found = [];
  let at = css.indexOf("--");
  while (at !== -1) {
    const { declared, next } = declarationAt(css, at);
    if (declared !== undefined) found.push(declared);
    at = css.indexOf("--", next);
  }
  return found;
}

/**
 * The custom properties a stylesheet declares that carry a colour.
 *
 * One carries a colour where its value reads a brand colour, `--lf-color-*`,
 * or another that carries one. Read to a fixed point, so `--text`, which reads
 * `--ink`, which reads a brand colour, is one.
 */
export function colourTokens(css) {
  const declared = new Map();
  for (const [name, value] of declarations(css)) {
    const read = declared.get(name) ?? new Set();
    for (const [, token] of value.matchAll(READS_A_TOKEN)) read.add(token);
    declared.set(name, read);
  }
  const colours = new Set();
  const carries = (token) =>
    token.startsWith("--lf-color-") || colours.has(token);
  let grew = true;
  while (grew) {
    grew = false;
    for (const [name, read] of declared) {
      if (!colours.has(name) && [...read].some(carries)) {
        colours.add(name);
        grew = true;
      }
    }
  }
  return colours;
}

/** Whether a declaration paints and lays nothing out. */
const paints = (property, colours) => {
  const named = property.toLowerCase();
  return PAINT.has(named) || colours.has(named);
};

/** Every rule a stylesheet holds, under the selectors it is nested in. */
function rulesOf(css, source) {
  const found = [];
  const visit = (nodes, within) => {
    for (const node of nodes ?? []) {
      if (node.type === "Rule") {
        const selector = `${within} ${source.slice(node.prelude.start, node.prelude.end)}`;
        const children = node.block?.children ?? [];
        found.push({
          selector,
          declarations: children.filter((one) => one.type === "Declaration"),
        });
        visit(children, selector);
      } else if (node.type === "Atrule") {
        visit(node.block?.children, within);
      }
    }
  };
  visit(css?.children, "");
  return found;
}

/** Whether a selector names a class. */
const namesClass = (name) => (selector) =>
  new RegExp(String.raw`\.${name}(?![\w-])`).test(selector);

/** Whether a selector names an attribute. */
const namesAttribute = (name) => (selector) =>
  new RegExp(String.raw`\[\s*${name}(?![\w-])`).test(selector);

/** Whether the rules naming a hook paint and lay nothing out, there being some. */
function paintsOnly(rules, names, colours) {
  const declared = rules
    .filter((rule) => names(rule.selector))
    .flatMap((rule) => rule.declarations);
  return (
    declared.length > 0 &&
    declared.every((declaration) => paints(declaration.property, colours))
  );
}

/** The source a node is written as, its spacing dropped. */
const written = (source, node) =>
  source.slice(node.start, node.end).replaceAll(/\s+/g, "");

/** The kind of hook one class of a bound `class` is, beside Svelte's own kinds. */
const SWITCHED_CLASS = "SwitchedClass";

/** The parts an expression binding `class` is written as, an array's each. */
const partsOf = (expression) =>
  expression.type === "ArrayExpression" ? expression.elements : [expression];

/** Whether an object names every class it switches, none of them computed. */
const namesEach = (expression) =>
  expression.type === "ObjectExpression" &&
  expression.properties.every(
    (property) => property.type === "Property" && !property.computed,
  );

/**
 * The hooks an attribute is. A `class` bound to an object, alone or in an array
 * beside the classes always worn, is one hook for each class it switches; any
 * other attribute, and a `class` bound to anything else, is one hook whole.
 */
function hooksIn(attribute) {
  const bound = attribute.value?.expression;
  if (attribute.name !== "class" || bound === undefined) return [attribute];
  const switched = partsOf(bound).filter((part) => part?.type !== "Literal");
  if (!switched.every((part) => part !== null && namesEach(part)))
    return [attribute];
  return switched.flatMap((part) =>
    part.properties.map(({ key, value }) => ({
      type: SWITCHED_CLASS,
      name: key.type === "Literal" ? String(key.value) : key.name,
      expression: value,
    })),
  );
}

/**
 * The condition a hook is chosen by, as it is written, where it is chosen. A
 * style directive written without a value is chosen by its own name.
 */
function chosenBy(attribute, source) {
  if (attribute.type === SWITCHED_CLASS)
    return written(source, attribute.expression);
  if (attribute.type !== "Attribute" && attribute.type !== "StyleDirective")
    return undefined;
  if (attribute.value === true)
    return attribute.type === "StyleDirective" ? attribute.name : undefined;
  const parts = Array.isArray(attribute.value)
    ? attribute.value
    : [attribute.value];
  const tag = parts.find((part) => part.type === "ExpressionTag");
  return tag === undefined ? undefined : written(source, tag.expression);
}

/** What a hook is named after, before its own name. */
const WRITTEN_AFTER = { [SWITCHED_CLASS]: "class:", StyleDirective: "style:" };

/**
 * Whether an attribute paints by what it is handed and lays nothing out. A
 * class or a style bound whole is judged as painting, since its rules cannot
 * be read from its name.
 */
function paintsBy(attribute, rules, colours) {
  switch (attribute.type) {
    case SWITCHED_CLASS:
      return paintsOnly(rules, namesClass(attribute.name), colours);
    case "StyleDirective":
      return paints(attribute.name, colours);
    default:
      return (
        ["class", "style"].includes(attribute.name) ||
        paintsOnly(rules, namesAttribute(attribute.name), colours)
      );
  }
}

/** The ways an element is handed a colour by a state, each with its condition. */
function hooksOf(element, rules, colours, source) {
  const found = [];
  for (const attribute of (element.attributes ?? []).flatMap(hooksIn)) {
    const condition = chosenBy(attribute, source);
    if (condition === undefined || !paintsBy(attribute, rules, colours))
      continue;
    const after = WRITTEN_AFTER[attribute.type] ?? "";
    found.push({ hook: `${after}${attribute.name}`, condition });
  }
  return found;
}

/** Every node of a subtree, depth first. */
function* nodesOf(node) {
  if (node === null || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (const child of node) yield* nodesOf(child);
    return;
  }
  if (typeof node.type === "string") yield node;
  for (const [key, child] of Object.entries(node)) {
    if (key !== "metadata" && key !== "attributes") yield* nodesOf(child);
  }
}

/** The file each component a source imports is drawn from, by the name it is given. */
function importsOf(source) {
  return new Map(
    [...source.matchAll(/import\s+(\w+)\s+from\s+"[^"]*\/(\w+)\.svelte"/g)].map(
      ([, local, file]) => [local, file],
    ),
  );
}

/** The file a component in the markup is drawn from. */
const drawnFrom = (node, imported) => imported.get(node.name) ?? node.name;

/**
 * The components a source's markup draws outside every block, so they are
 * drawn whatever the component is handed.
 */
function drawnAlways(source) {
  const imported = importsOf(source);
  const found = new Set();
  const visit = (nodes) => {
    for (const node of nodes ?? []) {
      if (node.type === "Component") found.add(drawnFrom(node, imported));
      if (node.type === "RegularElement" || node.type === "Component")
        visit(node.fragment?.nodes);
    }
  };
  visit(parse(source, { modern: true }).fragment.nodes);
  return found;
}

/**
 * The components that draw a mark: the glyphs, and every component that draws
 * one of them whatever it is handed, to a fixed point.
 */
export function marksAmong(components) {
  const drawn = new Map(
    [...components].map(([name, source]) => [name, drawnAlways(source)]),
  );
  const marks = new Set(GLYPHS);
  let grew = true;
  while (grew) {
    grew = false;
    for (const [name, draws] of drawn) {
      if (!marks.has(name) && [...draws].some((one) => marks.has(one))) {
        marks.add(name);
        grew = true;
      }
    }
  }
  return marks;
}

/**
 * Every element in a component whose state is told by paint, and whether it
 * is told another way too.
 *
 * `told` is every such hook; `bare` is the ones told by nothing else. A glyph's
 * own colour sits on its shape, so a glyph is told by what it is.
 */
export function coloured(source, colours, marks, name) {
  const tree = parse(source, { modern: true });
  const imported = importsOf(source);
  const rules = rulesOf(tree.css, source);
  const lineAt = (offset) => source.slice(0, offset).split("\n").length;
  const told = [];
  for (const node of nodesOf(tree.fragment)) {
    if (node.type !== "RegularElement" && node.type !== "SvelteElement")
      continue;
    const hooks = hooksOf(node, rules, colours, source);
    if (hooks.length === 0) continue;
    const inside = [...nodesOf(node.fragment)];
    const marked =
      GLYPHS.has(name) ||
      inside.some(
        (one) =>
          one.type === "Component" && marks.has(drawnFrom(one, imported)),
      );
    const branches = new Set(
      inside
        .filter((one) => one.type === "IfBlock")
        .map((one) => written(source, one.test)),
    );
    for (const { hook, condition } of hooks)
      told.push({
        line: lineAt(node.start),
        hook,
        said: marked || branches.has(condition),
      });
  }
  return { told, bare: told.filter((one) => !one.said) };
}
