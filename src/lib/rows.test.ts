import { describe, expect, it } from "vitest";
import { rowsOf } from "./rows";

const named = (one: { readonly id: string }): string => one.id;

describe("the rows a list is drawn by", () => {
  it("draws every one, told apart where two are named alike", () => {
    const list = [{ id: "a" }, { id: "b" }, { id: "a" }];
    const rows = rowsOf(list, named);

    expect(rows.map(({ row }) => row)).toEqual(list);
    expect(new Set(rows.map(({ key }) => key)).size).toBe(3);
  });

  it("keeps a row's key where others come and go", () => {
    const [first] = rowsOf([{ id: "b" }], named);
    const [, second] = rowsOf([{ id: "a" }, { id: "b" }], named);

    expect(second?.key).toBe(first?.key);
  });

  it("never takes one name for another's place among its own", () => {
    const rows = rowsOf([{ id: "a" }, { id: "a" }, { id: 'a",1' }], named);

    expect(new Set(rows.map(({ key }) => key)).size).toBe(3);
  });
});
