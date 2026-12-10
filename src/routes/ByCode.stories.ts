import type { Meta, StoryObj } from "@storybook/svelte-vite";
import ByCode from "./ByCode.svelte";
import { codeAsked } from "../api/signings";

const meta = {
  title: "Surfaces/ByCode",
  component: ByCode,
  args: {
    onask: () => Promise.resolve({ at: "waiting", code: codeAsked }),
    onopen: () => undefined,
    pausing: () => new Promise(() => undefined),
  },
} satisfies Meta<typeof ByCode>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Signing in by a code, before one is asked for: what it is for, and the one
 * press that asks. The code, where it is approved and when it lapses follow
 * the press.
 */
export const BeforeAsking: Story = {};

/**
 * A house whose members sign in with a password, asked for a code. The press
 * answers with the house's own sentence and offers a new code.
 */
export const AHouseOfPasswords: Story = {
  args: {
    onask: () =>
      Promise.resolve({
        at: "declined",
        said: "This house signs its members in with a password.",
      }),
  },
};
