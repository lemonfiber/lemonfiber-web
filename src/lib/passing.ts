/**
 * What an invitation or a new way in gives the operator to pass on.
 *
 * Each is one thing somebody else opens or types: the link the companion app
 * takes, the personal link that opens a page in any browser, a one-time code,
 * and the address to sign in at afterwards. Where there is no personal link,
 * the address that declines the offer comes last, and is said to do that alone.
 * Every one is shown exactly as the stack gave it. A link and an address are
 * also a code to scan; a one-time code is letters to type, and is never drawn
 * as one.
 *
 * Whoever holds a link or the one-time code can use it, so none of them is kept
 * or written anywhere but on the screen that shows it.
 */
import { stamped, whenOf } from "./instant";
import type { Invited } from "./invited";
import { said } from "./said";
import * as m from "../paraglide/messages.js";

/** One thing to pass on, or why there is none. */
export interface Passed {
  /** What it is for. */
  readonly head: string;
  /** The link, address or code, exactly as the stack gave it. */
  readonly text?: string | undefined;
  /** What it is as a code to scan, for a reader who cannot see it. */
  readonly scanned?: string | undefined;
  /** What to know of it. */
  readonly lines: readonly string[];
}

/** Whether what is typed on the link's page is encrypted on its way, in a sentence. */
function encryptedLine(encrypted: Invited["encrypted"]): string {
  if (encrypted === true) return m.pass_encrypted();
  if (encrypted === false) return m.pass_in_the_clear();
  return m.pass_encryption_unknown();
}

/** The link the companion app opens, or the stack's reason why there is none. */
function forTheApp({ join, unjoinable }: Invited): readonly Passed[] {
  if (said(join)) {
    return [
      {
        head: m.pass_app(),
        text: join,
        scanned: m.pass_app_code(),
        lines: [m.pass_app_said()],
      },
    ];
  }
  return said(unjoinable) ? [{ head: m.pass_app(), lines: [unjoinable] }] : [];
}

/** The personal link, with until when it is good and how its page is reached. */
function forABrowser(report: Invited): readonly Passed[] {
  const { link, link_until: until, encrypted } = report;
  if (!said(link)) return [];
  return [
    {
      head: m.pass_link(),
      text: link,
      scanned: m.pass_link_code(),
      lines: [
        m.pass_link_said(),
        stamped(until)
          ? m.pass_link_until({ when: whenOf(until) })
          : m.pass_link_until_unknown(),
        encryptedLine(encrypted),
      ],
    },
  ];
}

/** Where the offer is declined, where no personal link's page does it. */
function toDecline({ link, decline }: Invited): readonly Passed[] {
  if (said(link) || !said(decline)) return [];
  return [
    {
      head: m.pass_decline(),
      text: decline,
      scanned: m.pass_decline_code(),
      lines: [m.pass_decline_said()],
    },
  ];
}

/** The one-time code, where one was asked for. */
function toType({ code }: Invited): readonly Passed[] {
  return said(code)
    ? [{ head: m.pass_code(), text: code, lines: [m.pass_code_said()] }]
    : [];
}

/** Everything there is to pass on, in the order it is used. */
export function passedOn(report: Invited): readonly Passed[] {
  return [
    ...forTheApp(report),
    ...forABrowser(report),
    ...toType(report),
    {
      head: m.pass_address(),
      text: report.address,
      scanned: m.pass_address_code(),
      lines: [
        m.pass_address_said({ name: report.name }),
        ...(said(report.caution) ? [report.caution] : []),
      ],
    },
    ...toDecline(report),
  ];
}
