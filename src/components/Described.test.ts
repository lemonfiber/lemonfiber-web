import { render, screen } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import Described from "./Described.svelte";

const entries = [
  {
    name: "wireguard",
    description: "A key from `wg`, as www.example.com/keys gives.",
  },
  { name: "openvpn", description: "Your account's password." },
];

describe("Described", () => {
  it("puts each name beside what it is for", () => {
    render(Described, { entries });
    const terms = screen.getAllByRole("term");
    const definitions = screen.getAllByRole("definition");
    expect(terms.map((one) => one.textContent)).toStrictEqual([
      "wireguard",
      "openvpn",
    ]);
    expect(definitions.map((one) => one.textContent)).toStrictEqual(
      entries.map((one) => one.description),
    );
  });

  it("reads no markup in a description and makes no link of an address", () => {
    const { container } = render(Described, { entries });
    expect(container.querySelector("code")).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("draws nothing where nothing says what it is for", () => {
    const { container } = render(Described, { entries: [] });
    expect(container.querySelector("dl")).toBeNull();
  });
});
