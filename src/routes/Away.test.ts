import { render, screen } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import Away from "./Away.svelte";
import * as m from "../paraglide/messages.js";

describe("a household member at an address that is not theirs", () => {
  it("says it is not theirs, and where what is theirs is", () => {
    render(Away);

    expect(screen.getByRole("status")).toHaveTextContent(m.member_away_lead());
    expect(screen.getByText(m.member_away_nothing())).toBeInTheDocument();
  });
});
