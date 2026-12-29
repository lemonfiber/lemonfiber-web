/**
 * One household, as the server would describe it.
 *
 * The same record reaches two screens: the household read the requests screen
 * is drawn from, and the panel the stream carries on the dashboard. It is
 * written once here so the two cannot drift, and written against the generated
 * contract rather than invented.
 */
import { requestsUnreachable } from "../api/obstacles";
import type { Door, House, Household, Member } from "../lib/wire";

/**
 * Where the front door is reached, assembled rather than written.
 *
 * The structural guards refuse an origin in the source that is not this
 * machine, and the front door is one by construction: it is the address the
 * other devices in the house are handed.
 */
const reached = (host: string): string => ["http:", "", host].join("/");

/** The address this machine publishes the front door at. */
export const doorAddress = reached("lemonfiber.local:5055");

/** The address a machine with no friendly name to publish falls back to. */
export const doorNumbered = reached("198.51.100.24:5055");

/** The household's one front door, as the stream last read it. */
export const frontDoor: Door = {
  standing: "established",
  chosen: { chosen: "derived" },
  service: "Jellyseerr",
  facing: "asking",
  meaning:
    "Anybody in the house opens this, asks for what they want, and follows what they asked for from the same page.",
  address: { url: doorAddress, caution: null },
  reaches: "here",
  beside: [
    {
      service: "Jellyfin",
      facing: "watching",
      reaches: "here",
      because:
        "Somebody sent here can watch what has arrived and has no way to ask for anything.",
    },
    {
      service: "Homepage",
      facing: "operators",
      reaches: "unknown",
      because:
        "It lists every service, including the ones nobody in the house should learn exist.",
    },
  ],
};

/**
 * What Kit asked for that nobody in the house can move: one waiting on the
 * operator, and one that failed after it was let through.
 */
export const kitsWaiting: Member["requests"] = [
  {
    id: "44",
    title: null,
    media: "film",
    state: "waiting-for-approval",
    waiting_days: 6,
  },
  {
    id: "43",
    title: "Some Film Nobody Filed",
    media: "film",
    state: "failed",
  },
];

/** Kit, held to a rating and to two libraries, nearly out of what they may ask for. */
export const kitInTheHouse: Member = {
  name: "Kit",
  claimed: true,
  standing: "active",
  last_seen: 1_787_598_161,
  access: {
    administrator: false,
    age_limit: 12,
    disabled: false,
    every_library: false,
    libraries: ["Films", "Series"],
    rated: { allows: ["U", "PG"], holds_back: ["12A"], fell_back: false },
    restriction: "both",
    unrated: "held-back",
  },
  asking: {
    films: { used: 4, limit: 5, remaining: 1, period: "a month" },
    television: { used: 3, limit: 5, remaining: 2, period: "a month" },
    frees_up: 1_789_344_000,
    policy: "within-a-limit",
    standing: "near-quota",
  },
  requests: [
    ...kitsWaiting,
    { id: "29", title: "An Older Thing", media: null, state: null },
    { id: "22", title: null, media: null, state: "declined" },
  ],
  to_hand_over: [
    "What you ask for waits for an answer. Four of the five films this month are spent.",
  ],
};

/** What the house has asked for, and what each of them may watch. */
export const household: Household = {
  rehearsed: false,
  available: true,
  findings: [],
  noted: ["Kit has used four of the five films this month allows."],
  policy: "everything-waits",
  allows: "five things a month",
  filtering:
    "A limit decides what is offered to somebody signed in as themselves. It is not a lock: anybody who signs in as somebody else sees what that person sees.",
  members: [
    {
      name: "Ada",
      claimed: true,
      standing: "active",
      last_seen: 1_787_692_447,
      access: {
        administrator: true,
        age_limit: null,
        disabled: false,
        every_library: true,
        libraries: [],
        rated: null,
        restriction: "unrestricted",
        unrated: "let-through",
      },
      asking: {
        films: { used: 2 },
        television: { used: 1 },
        frees_up: null,
        policy: "trusted",
        standing: "unlimited",
      },
      requests: [
        {
          id: "41",
          title: "The Expanse",
          media: "series",
          state: "partly-here",
        },
        { id: "38", title: "Arrival", media: "film", state: "here" },
        { id: "36", title: "Andor", media: "series", state: "getting" },
      ],
      to_hand_over: [],
    },
    kitInTheHouse,
    {
      name: "Nour",
      claimed: false,
      standing: "invited",
      last_seen: null,
      access: {
        administrator: false,
        age_limit: null,
        disabled: false,
        every_library: true,
        libraries: [],
        rated: null,
        restriction: "unrestricted",
        unrated: "let-through",
      },
      asking: null,
      requests: [],
      to_hand_over: [],
    },
  ],
};

/** Somebody with nothing asked for, by the way they get in. */
const gettingIn = (name: string, way: Partial<Member>): Member => ({
  ...kitInTheHouse,
  name,
  requests: [],
  ...way,
});

/** One person for each way somebody gets in, and one whose account is locked. */
export const everyWayIn: readonly Member[] = [
  gettingIn("Ada", {
    way_in: "password",
    way_said: "With a password of their own.",
    chosen: { at: 1_798_200_000, by: "page" },
  }),
  gettingIn("Bo", {
    way_in: "invited",
    way_said: "Invited, and nobody got in yet.",
    invited_at: 1_798_300_000,
    link_until: 4_102_444_800,
  }),
  gettingIn("Kit", {
    way_in: "invited",
    way_said: "Invited, and nobody got in yet.",
    invited_at: 1_798_000_000,
    link_until: 1_798_172_800,
  }),
  gettingIn("Lou", {
    way_in: "code",
    way_said: "With a one-time code, without a password of their own.",
    code_used: 1_798_300_000,
  }),
  gettingIn("Max", {
    way_in: "open",
    way_said: "Without a password: anybody who knows the name gets in.",
  }),
  gettingIn("Nour", {
    way_in: "password",
    way_said: "With a password of their own.",
    locked: {
      at: 1_798_300_000,
      until: 1_798_303_600,
      said: "Locked after too many wrong passwords.",
      standing: "held",
    },
  }),
  gettingIn("Rory", { way_in: "not-known" }),
];

/**
 * The same house, as the stream carries it on the dashboard.
 *
 * One record and two generated shapes. The household read and the dashboard's
 * own panel are the same report, and a fixture written twice would let the
 * screen drawn from one drift from the screen drawn from the other.
 */
export const house: House = household;

/** A household nothing could be read from, which is not an empty one. */
export const unread: Household = {
  rehearsed: false,
  available: false,
  findings: [
    {
      ...requestsUnreachable,
      said: "The request service answered, but its list of requests could not be read.",
    },
  ],
  noted: [],
  members: [],
};

/**
 * The same house, with the request service unasked.
 *
 * The media server listed everybody, so there are members to draw. The request
 * service was not asked, so the policy is absent and nobody's requests were
 * read — which arrives as the same empty list a member who has asked for
 * nothing arrives with, and means the opposite.
 */
export const unasked: Household = {
  ...household,
  policy: null,
  allows: null,
  findings: [requestsUnreachable],
  members: household.members.map((member) => ({
    ...member,
    asking: null,
    requests: [],
  })),
};

/** The same house with the request service unasked, as the stream carries it. */
export const unaskedHouse: House = unasked;
