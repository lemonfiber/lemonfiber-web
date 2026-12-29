import type { Meta, StoryObj } from "@storybook/svelte-vite";
import WayOut from "./WayOut.svelte";

const meta = {
  title: "Foundations/WayOut",
  component: WayOut,
} satisfies Meta<typeof WayOut>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Two ways out, the second with the command that takes it. */
export const TwoWaysOut: Story = {
  args: {
    told: {
      said: "The data location /Volumes/Media is not on the drive it was on",
      meaning:
        "Nothing was started. At the last good start it was on /Volumes/Media, and it is now on /.",
      detail: "/Volumes/Media",
      remedies: [
        { action: "Connect the drive, then start again" },
        {
          action:
            "Name the location again, where you moved the data there on purpose",
          detail: "lemonfiber config set DATA_ROOT /Volumes/Media",
        },
      ],
      own: true,
    },
  },
};
