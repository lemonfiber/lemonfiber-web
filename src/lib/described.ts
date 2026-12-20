/**
 * What a setting, or one of its values, is for, as lemonfiber's settings read,
 * setup's questions and a service held back for a setting carry it.
 *
 * A description is lemonfiber's text and is shown as written: no markup is
 * read in it, no address in it is made a link and nothing it names is fetched.
 */

/** A setting or one of its values, with what it is for. */
export interface Described {
  /** The setting or the value. */
  readonly name: string;
  /** What it is for. */
  readonly description: string;
}

/** Anything a description may be carried on. */
interface Describing {
  readonly description?: string | null | undefined;
}

/** What it is for, where lemonfiber says. */
export function descriptionOf(item: Describing): string | undefined {
  const { description } = item;
  return description === undefined || description === null || description === ""
    ? undefined
    : description;
}

/** Each of these values that says what it is for, in their order. */
export function describedOf(
  choices: readonly (Describing & { readonly value: string })[],
): readonly Described[] {
  return choices.flatMap((one) => {
    const description = descriptionOf(one);
    return description === undefined ? [] : [{ name: one.value, description }];
  });
}
