/**
 * The surface's service worker, built on its own and registered from
 * `main.ts`.
 */
import { sending } from "./api/browser";
import { serve, type Scope } from "./lib/worker";

serve(self as unknown as Scope, sending);
