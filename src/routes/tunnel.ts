/**
 * The tunnel, as the dashboard's stream would describe it.
 *
 * Written against the generated contract rather than invented, so a field that
 * changes shape is a compiler error here before it is a blank line on the panel.
 */
import type { Tunnel } from "../lib/wire";

/** The port the provider forwards to the download client. */
const FORWARDED = 51_413;

/** The tunnel, carrying the downloading it is there to carry. */
export const tunnel: Tunnel = {
  country: "Iceland",
  egress_matches: true,
  exit_ip: "198.51.100.42",
  forwarded_port: FORWARDED,
};

/** The tunnel up, and the downloading going out past it. */
export const leaking: Tunnel = { ...tunnel, egress_matches: false };

/** The tunnel compared without the egress guard's answer on whether it is up. */
export const unasked: Tunnel = {
  ...tunnel,
  guard_unasked:
    "the egress guard could not be asked whether its tunnel is up: Gluetun did not answer",
};
