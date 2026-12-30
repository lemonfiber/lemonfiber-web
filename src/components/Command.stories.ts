import type { Meta, StoryObj } from "@storybook/svelte-vite";
import Command from "./Command.svelte";
import * as m from "../paraglide/messages.js";

const meta = {
  title: "Foundations/Command",
  component: Command,
} satisfies Meta<typeof Command>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The words that start the stack without lemonfiber, selected whole on one press. */
export const StartWithoutLemonfiber: Story = {
  args: {
    label: m.stack_up(),
    text: "docker compose --project-name lemonfiber --project-directory /srv/lemonfiber --file /srv/lemonfiber/compose.generated.yml --file /srv/lemonfiber/compose.labels.yml --profile media --profile usenet up --detach --no-recreate",
    runs: "stack",
  },
};
