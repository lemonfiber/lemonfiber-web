import type { Meta, StoryObj } from "@storybook/svelte-vite";
import Described from "./Described.svelte";

const meta = {
  title: "Surfaces/Described",
  component: Described,
  args: {
    entries: [
      { name: "wireguard", description: "A key from your provider." },
      { name: "openvpn", description: "Your account's password." },
    ],
  },
} satisfies Meta<typeof Described>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Each value of a setting beside what choosing it means. */
export const EachValue: Story = { args: {} };

/** A description written with backticks and an address, shown as written. */
export const AsWritten: Story = {
  args: {
    entries: [
      {
        name: "gluetun:vpn-type",
        description: "Which tunnel `VPN_TYPE` names, as www.example.com says.",
      },
    ],
  },
};
