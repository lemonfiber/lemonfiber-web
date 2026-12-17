/**
 * Where the metrics pipeline stands: whether what it gathers is kept, how much
 * it holds and is projected to, and each service as it is scraped.
 *
 * A service with no exporter is said as unmonitored, never as covered, and a
 * store that cannot be written is said as nothing kept, never as healthy.
 */
import type { ByKind } from "@lemonfiber/sdk-ts";
import { bytes } from "./figures";
import { stamped, whenOf } from "./instant";
import { listed } from "./listed";
import { given, type Entry, type Readout } from "./readout";
import * as m from "../paraglide/messages.js";

/** Where the metrics pipeline stands. */
export type Metrics = ByKind["metrics"]["data"];

/** One service, as the pipeline holds it. */
export type Target = Metrics["targets"][number];

/** Where the pipeline stands, in a sentence. */
function stateLine(state: Metrics["state"]): string {
  switch (state) {
    case "healthy":
      return m.metrics_healthy();
    case "partial":
      return m.metrics_partial();
    case "stale":
      return m.metrics_stale();
    case "unconfigured":
      return m.metrics_unconfigured();
    case "unconfigured-store":
      return m.metrics_unconfigured_store();
    default:
      return m.metrics_state_other();
  }
}

/** Whether a service answered its last scrape, in a sentence. */
function targetLine(state: Target["state"]): string {
  switch (state) {
    case "up":
      return m.metrics_target_up();
    case "down":
      return m.metrics_target_down();
    case "unmonitored":
      return m.metrics_target_unmonitored();
    default:
      return m.metrics_target_other();
  }
}

/** One service, as the entry a reading lists. */
export function targetEntry(target: Target): Entry {
  const lines = [targetLine(target.state)];
  if (stamped(target.last_scrape)) {
    lines.push(m.metrics_scraped({ when: whenOf(target.last_scrape) }));
  } else if (target.state !== "unmonitored") {
    lines.push(m.metrics_never_scraped());
  }
  if (given(target.why)) lines.push(target.why);
  const missing = target.missing ?? [];
  if (missing.length > 0) {
    lines.push(m.metrics_missing({ series: listed(missing) }));
  }
  if (target.dropped > 0) {
    lines.push(m.metrics_dropped({ count: target.dropped }));
  }
  return { head: target.service, lines };
}

/** Where the metrics pipeline stands, told. */
export function metricsReadout(metrics: Metrics): Readout {
  const lines = [stateLine(metrics.state)];
  if (!metrics.hosted) lines.push(m.metrics_not_hosted());
  lines.push(
    m.metrics_kept({
      held: bytes(metrics.bytes),
      days: metrics.keep_days,
      projected: bytes(metrics.projected_bytes),
    }),
  );
  return { lines, entries: metrics.targets.map(targetEntry) };
}
