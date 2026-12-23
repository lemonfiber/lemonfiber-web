import { render, screen } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import Stalled from "./Stalled.svelte";
import { markedToMembers } from "../api/obstacles";

describe("an act that is not working right now", () => {
  it("is said in lemonfiber's words, what is in the way and then what to do", () => {
    render(Stalled, { obstacle: markedToMembers });

    const note = screen.getByRole("note");
    expect(note).toHaveTextContent(
      `${markedToMembers.said} ${markedToMembers.remedy}`,
    );
    expect(note).not.toHaveTextContent(markedToMembers.code);
  });

  it("says nothing while the act works", () => {
    render(Stalled, { obstacle: undefined });

    expect(screen.queryByRole("note")).toBeNull();
  });
});
