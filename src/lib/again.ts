/**
 * The containers a start creates again before they run, in lines a record can
 * carry: each whose network is gone or was made anew, with what it stores left
 * as it is, and each that still runs without a network and is interrupted.
 */
import type { CreatedAgain } from "@lemonfiber/sdk-ts/contract";
import { listed } from "./listed";
import * as m from "../paraglide/messages.js";

/** Each container created again, said as what would be done where `would`. */
export function againLines(
  created: readonly CreatedAgain[] | undefined,
  would: boolean,
): readonly string[] {
  if (created === undefined || created.length === 0) return [];
  const services = listed(created.map((one) => one.service));
  const running = created.filter((one) => one.running);
  return [
    would ? m.again_would({ services }) : m.again_did({ services }),
    ...(running.length > 0
      ? [
          m.again_interrupted({
            services: listed(running.map((one) => one.service)),
          }),
        ]
      : []),
  ];
}
