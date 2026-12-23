import type { Meta, StoryObj } from "@storybook/svelte-vite";
import LetIn from "./LetIn.svelte";
import { markedToMembers } from "../api/obstacles";
import * as m from "../paraglide/messages.js";

const meta = {
  title: "Surfaces/LetIn",
  component: LetIn,
  args: { onapprove: () => Promise.resolve(m.member_device_in()) },
} satisfies Meta<typeof LetIn>;

export default meta;
type Story = StoryObj<typeof meta>;

/** One box for the code another device shows, and the press that lets it in. */
export const ReadyForACode: Story = {};

/** A code that let no device in, said in the household's words. */
export const NotLetIn: Story = {
  args: {
    onapprove: () => Promise.resolve("That code didn't let a device in."),
  },
};

/** Letting a device in is not working right now, said above the box in lemonfiber's words. */
export const NotWorkingRightNow: Story = {
  args: { stalled: markedToMembers },
};
