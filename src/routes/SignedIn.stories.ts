import type { Meta, StoryObj } from "@storybook/svelte-vite";
import { createRawSnippet } from "svelte";
import SignedIn from "./SignedIn.svelte";
import { kitsShelf, kit } from "./mine";
import { shelving, signedIn } from "../../.storybook/snippets";
import { memberMenu } from "../lib/rooms";

const answered = { kind: "answered", secondsAgo: 4 } as const;

const house = createRawSnippet(() => ({
  render: () => `<span>The house</span>`,
}));

const signingOut = (): Promise<void> => Promise.resolve();

const meta = {
  title: "Surfaces/SignedIn",
  component: SignedIn,
  args: {
    token: ["a", "session"].join("-"),
    onsignout: signingOut,
    children: signedIn(
      {
        place: "held",
        menu: memberMenu,
        brand: house,
        children: shelving({
          access: { at: "answered", value: [kit.access] },
          watched: answered,
          shelf: { at: "answered", value: kitsShelf },
          freshness: answered,
        }),
      },
      signingOut,
    ),
  },
} satisfies Meta<typeof SignedIn>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * A household member's shelf with signing out at the end of the header, which
 * every signed-in screen offers and the sweep reads with the rest of the page.
 */
export const AMembersShelf: Story = {};
