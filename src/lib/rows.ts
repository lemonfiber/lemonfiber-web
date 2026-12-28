/**
 * Rows a list is drawn by, each with a key no other row has.
 *
 * A list drawn from an answer is told apart by what each row names, and nothing
 * here can promise that an answer names no two rows alike. Two alike would stop
 * the list being drawn, so the second of them is told apart by its place among
 * those alike: both are drawn, and every other row keeps the key it had.
 */

/** One row, and the key it is told apart by. */
export interface Row<T> {
  readonly key: string;
  readonly row: T;
}

/** Each of `list` as a row, by what `named` answers for it. */
export function rowsOf<T>(
  list: readonly T[],
  named: (one: T) => string | number,
): readonly Row<T>[] {
  const alike = new Map<string, number>();
  return list.map((row) => {
    const name = String(named(row));
    const before = alike.get(name) ?? 0;
    alike.set(name, before + 1);
    return { key: JSON.stringify([name, before]), row };
  });
}
