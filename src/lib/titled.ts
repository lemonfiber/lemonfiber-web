/**
 * What a record of a request is headed by, as the request is happening.
 *
 * The words live in `messages/`, so no screen holds one.
 */
import { titleOfMove } from "./moved";
import { titleOfPlug } from "./plugged";
import { titleOfTending } from "./invited";
import { titleOfTuning } from "./tuned";
import {
  isDoing,
  type Cleaning,
  type Doing,
  type Mending,
  type Requested,
  type Revoking,
  type Subtitling,
  type Valuing,
} from "./requested";
import * as m from "../paraglide/messages.js";

/**
 * What a record of it is headed by: what was asked for, as it is happening.
 */
export function titleOfDoing(doing: Requested, scoped: boolean): string {
  if (isDoing(doing)) return titleOfOverview(doing, scoped);
  switch (doing) {
    case "repair":
    case "diagnose":
    case "accept":
    case "undo":
    case "reset":
      return titleOfMending(doing);
    case "backup":
      return m.doing_backup_title();
    case "restore":
      return m.doing_restore_title();
    case "support":
      return m.doing_support_title();
    case "quality-set":
    case "quality-reapply":
    case "quality-upgrade":
    case "quality-sync":
      return titleOfTuning(doing);
    case "config-set":
      return m.doing_config_title();
    case "invite":
    case "reissue":
    case "household-allow":
    case "household-approve":
    case "household-decline":
    case "household-handoff":
    case "remove":
      return titleOfTending(doing);
    case "companion-pair":
      return m.doing_pair_title();
    case "companion-certificate":
      return m.doing_certificate_title();
    case "bandwidth":
      return m.doing_bandwidth_title();
    case "downloads-pause":
      return m.doing_pause_title();
    case "downloads-resume":
      return m.doing_resume_title();
    case "update":
      return m.doing_update_title();
    case "walkthrough":
      return m.doing_walk_title();
    case "search":
      return m.doing_search_title();
    case "hosting-install":
      return m.doing_host_title();
    case "hosting-remove":
      return m.doing_unhost_title();
    case "forget":
      return m.doing_forget_title();
    case "uninstall":
      return m.doing_uninstall_title();
    case "stop-seeding":
      return m.doing_let_go_title();
    case "space":
      return m.doing_reclaim_title();
    case "cleanup-plan":
    case "cleanup-apply":
    case "cleanup-prove":
      return titleOfCleaning(doing);
    case "wiring-fill":
      return m.doing_fill_title();
    case "migrate-adopt":
    case "migrate-import":
    case "migrate-beside":
    case "migrate-replace":
      return titleOfMove(doing);
    case "plugin-install":
    case "plugin-update":
    case "plugin-remove":
    case "plugin-prove":
    case "plugin-run":
      return titleOfPlug(doing);
    case "credentials-revoke":
    case "credentials-grant":
    case "internal-certificate-replace":
      return titleOfRevoking(doing);
    case "settings-set":
    case "settings-clear":
      return titleOfValuing(doing);
    case "settings-secret":
      return m.doing_secret_enter_title();
    case "run":
      return m.doing_run_title();
    case "subtitles-fetch":
    case "subtitles-prove":
      return titleOfSubtitling(doing);
  }
}

/** What a record of something the checks asked for is headed by. */
function titleOfMending(doing: Mending): string {
  switch (doing) {
    case "repair":
      return m.doing_repair_title();
    case "diagnose":
      return m.doing_diagnose_title();
    case "accept":
      return m.doing_accept_title();
    case "undo":
      return m.doing_undo_title();
    case "reset":
      return m.doing_reset_title();
  }
}

/** What a record of ending or giving a grant, or replacing the certificate, is headed by. */
function titleOfRevoking(doing: Revoking): string {
  switch (doing) {
    case "credentials-revoke":
      return m.doing_revoke_grant_title();
    case "credentials-grant":
      return m.doing_grant_title();
    case "internal-certificate-replace":
      return m.doing_replace_certificate_title();
  }
}

/** What a record of changing the settings the services read is headed by. */
function titleOfValuing(doing: Valuing): string {
  return doing === "settings-set"
    ? m.doing_values_set_title()
    : m.doing_values_clear_title();
}

/** What a record of drawing, applying or proving a cleanup plan is headed by. */
function titleOfCleaning(doing: Cleaning): string {
  switch (doing) {
    case "cleanup-plan":
      return m.doing_cleanup_plan_title();
    case "cleanup-apply":
      return m.doing_cleanup_apply_title();
    case "cleanup-prove":
      return m.doing_cleanup_prove_title();
  }
}

/** What a record of fetching subtitles or proving their wiring is headed by. */
function titleOfSubtitling(doing: Subtitling): string {
  return doing === "subtitles-fetch"
    ? m.doing_subtitles_fetch_title()
    : m.doing_subtitles_prove_title();
}

/** What a record of something the overview asked for is headed by. */
function titleOfOverview(doing: Doing, scoped: boolean): string {
  switch (doing) {
    case "up":
      return scoped ? m.doing_up_chosen_title() : m.doing_up_title();
    case "down":
      return scoped ? m.doing_down_chosen_title() : m.doing_down_title();
    case "switch":
      return m.doing_switch_title();
    case "restart":
      return m.doing_restart_title();
    case "pull":
      return m.doing_pull_title();
    case "watch":
      return m.doing_watch_title();
    case "seed":
      return m.doing_seed_title();
    case "adopt":
      return m.doing_adopt_title();
  }
}
