import type { Meta, StoryObj } from "@storybook/svelte-vite";
import Ways from "./Ways.svelte";
import { Approving } from "./approving.svelte";
import { Hearing, type Asker } from "./hearing.svelte";
import { Live } from "./live.svelte";
import { kitsChannels, ON_AIR } from "../api/channels";
import { kitsDoor } from "../api/hearings";
import { markedToMembers } from "../api/obstacles";
import { actedAt } from "../lib/able";
import type { MemberAct } from "../lib/stalled";

/** A request that is never answered, so a story asks lemonfiber for nothing. */
const waiting = <T>(): Promise<T> => new Promise<T>(() => undefined);

const asker = (): Asker => ({
  reaching: {
    at: "http://127.0.0.1:7777",
    token: "",
    sending: waiting,
    fetching: waiting,
  },
  member: "kit",
});

const ignored = (): void => undefined;

/** Kit's ways to watch, with channels and the door answered, and each act in `acts` not working right now. */
function kitsWays(acts: readonly MemberAct[]) {
  const hearing = new Hearing(asker, ignored, undefined);
  hearing.channels = { at: "answered", value: kitsChannels };
  hearing.door = { at: "answered", value: kitsDoor };
  const approving = new Approving(asker, ignored);
  approving.able = {
    scope: "member",
    capabilities: { [actedAt("device-approve")]: "available" },
    stalled: acts.map((act) => ({ act, obstacle: markedToMembers })),
  };
  return {
    hearing,
    live: new Live(asker, ignored, undefined),
    approving,
    now: ON_AIR,
  };
}

const meta = {
  title: "Surfaces/Ways",
  component: Ways,
  args: kitsWays([]),
} satisfies Meta<typeof Ways>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Live TV, the places the house answers at, and letting another device in. */
export const EveryWay: Story = {};

/** Live TV and letting a device in not working right now, each said where it is offered. */
export const TwoNotWorkingRightNow: Story = {
  args: kitsWays(["live-tv", "sign-in"]),
};
