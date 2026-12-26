import { SettingsLink, type SettingsSectionId } from "@t3tools/contracts/settingsLink";
import { STATIC_KEYBINDING_COMMANDS } from "@t3tools/contracts/keybindings";
import * as Schema from "effect/Schema";
import { parseUrl } from "./url.ts";

export const SETTINGS_LINK_PROTOCOL = "t3-settings";
export const SETTINGS_OPEN_TOOL_NAME = "t3_settings_open";

// Only actual anchors may be linked. Search synonyms resolve to their row first.
export const settingsTargets = {
  projects: ["project-overview", "project-actions", "project-repositories"],
  general: [
    "project-grouping",
    "navigation-entries",
    "project-order",
    "working-shelf",
    "thread-notifications",
    "notifications-only-when-needed",
    "host-request-notifications",
    "in-app-notifications",
    "telemetry",
    "language",
    "usage-limits-show-used",
    "time-format",
    "unpin-confirmation",
    "archive-confirmation",
    "delete-confirmation",
    "terminal-close-confirmation",
    "quit-confirmation",
  ],
  diagnostics: ["telemetry-export"],
  voice: [
    "voice-transcription-destination",
    "read-aloud",
    "voice-microphone",
    "dictation-shortcut-mode",
    "speech-language",
    "speech-translate-to-english",
    "speech-dictionary",
    "speech-project-dictionary",
    "speech-post-processing-model",
    "speech-correction-word",
    "speech-silence-filtering",
    "remove-filler-words",
    "speech-post-processing",
    "voice-raw-audio",
    "speech-models",
    "speech-hardware",
    "speech-streaming",
    "microphone-test",
    "transcription-test",
  ],
  appearance: [
    "appearance",
    "setting-appearance-contrast",
    "setting-glass-opacity",
    "chat-width",
    "html-preview-width",
    "thread-details-items",
    "sidebar-row-layout",
    "effort-display",
    "math-rendering",
    "panel-animations",
    "environment-identification",
    "interface-font",
    "prompt-font",
    "code-font",
    "terminal-font",
    "separate-fonts",
    "font-smoothing",
    "word-wrap",
    "composer-context",
    "shared-panel-width",
  ],
  chat: [
    "open-threads-at-last-user-message",
    "tool-call-visibility",
    "screen-reader-announcements",
    "screen-reader-window-title",
    "skills-in-slash-menu",
    "composer-rich-text",
    "send-shortcut",
    "resize-image-attachments",
    "follow-up-behavior",
    "side-thread-open-target",
    "file-link-open-target",
  ],
  diffs: [
    "diff-color-scheme",
    "hide-whitespace-changes",
    "default-diff-file-state",
    "diff-layout",
    "proactive-panels",
    "pull-request-links-open-in-app",
  ],
  keybindings: [
    "keybindings",
    ...STATIC_KEYBINDING_COMMANDS.map((command) => "keybinding-" + command),
  ],
  "snap-shot": ["snap-shot-enabled"],
  providers: [
    "compact-idle-threads",
    "providers",
    "usage-providers",
    "text-generators",
    "provider-auto-update",
    "provider-health-check-interval",
  ],
  tools: ["mcp-servers"],
  threads: [
    "project-defaults",
    "default-model",
    "fallback-model",
    "default-permissions",
    "snooze-options",
    "snooze-limited-threads",
    "auto-resume-limited-threads",
    "auto-settle-inactive-threads",
    "auto-settle-merged-threads",
    "response-streaming",
    "new-threads",
    "add-project-starts-in",
    "ghq-clone-layout",
    "text-generation-model",
    "prompt-suggestions",
    "thread-title-instructions",
    "text-generation",
  ],
  browser: [
    "agent-browser-access",
    "browser-profiles",
    "browser",
    "browser-default-viewport",
    "browser-default-zoom",
    "browser-default-appearance",
    "browser-recording-frame-rate",
    "browser-recording-key-presses",
    "browser-recording-mouse-presses",
    "browser-link-target",
    "browser-search-engine",
    "browser-auto-show-floating-preview",
  ],
  devices: ["device-sources", "devices"],
  "scheduled-tasks": ["scheduled-tasks"],
  "source-control": [
    "automatic-pull",
    "remove-agent-credits-on-merge",
    "pull-request-merge-method",
    "issue-trackers",
    "source-control",
    "source-control-writing-style",
    "follow-change-request-templates",
    "source-control-writer-model",
    "review-guides",
    "source-control-host-github",
    "source-control-host-tanstack-source",
    "source-control-host-gitcafe",
    "source-control-host-bitbucket",
    "source-control-host-bitbucket-data-center",
  ],
  worktrees: [
    "storage-worktrees",
    "storage-worktrees-location",
    "worktree-submodules",
    "start-from-origin",
    "worktree-branch-naming",
  ],
  connections: [
    "local-environment",
    "linked-environments",
    "remote-environments",
    "load-balancing",
    "pull-request-routing",
  ],
  access: [
    "all-clients",
    "connections-environment",
    "wsl-backend",
    "access-settings",
    "authorized-clients",
  ],
  secrets: ["secret-providers"],
  maintenance: [
    "storage-delete-now",
    "storage-artifacts",
    "provider-update-checks",
    "continue-threads-after-server-update",
    "keep-awake-while-agents-work",
    "background-activity",
    "diagnostics",
    "agent-feedback",
  ],
  labs: [
    "boring-sidebar",
    "thread-groups",
    "thread-group-tint",
    "broadcast-mode",
    "thread-popout-windows",
    "guest-links",
    "workflows-beta",
    "background-compaction-beta",
    "worktree-fast-checkout",
    "delete-old-tool-calls",
    "keep-running-in-tray",
  ],
  about: [
    "app-version",
    "update-track",
    "cli-command",
    "mobile-app",
    "welcome-page",
    "privacy-policy",
    "open-source-licenses",
    "about",
  ],
  archived: ["archive"],
} satisfies Record<SettingsSectionId, readonly string[]>;

const searchAliases = new Map<string, string>(
  Object.entries({
    "color-scheme": "appearance",
    theme: "appearance",
    "snap-shot-accessibility": "snap-shot-enabled",
    "snap-shot-shortcut": "snap-shot-enabled",
    "snap-shot-sound": "snap-shot-enabled",
    "snap-shot-flash": "snap-shot-enabled",
    "snap-shot-animations": "snap-shot-enabled",
    "keep-threads-with-pull-requests": "auto-settle-inactive-threads",
    "days-before-auto-settle": "auto-settle-inactive-threads",
    "browser-default-profile": "browser-profiles",
    "agent-device-access": "devices",
    "device-hub": "devices",
    "device-platform-support": "device-sources",
    "review-guide-model": "review-guides",
    "review-guide-instructions": "review-guides",
    "storage-worktree-keep-when": "storage-worktrees",
    "environment-icon": "connections-environment",
    "network-access": "connections-environment",
    "tailscale-https": "connections-environment",
    "t3-connect": "access-settings",
    "mcp-url": "connections-environment",
    "connect-device-approval": "access-settings",
    "hold-webhooks-while-offline": "access-settings",
    "publish-agent-activity": "access-settings",
    "preview-tunnel": "access-settings",
    "secret-providers-add": "secret-providers",
    "git-fetch-interval": "background-activity",
    "boring-sidebar-multiline": "boring-sidebar",
    "workflow-skipped-runs": "workflows-beta",
  }),
);
const renamed = new Map<string, SettingsSectionId>([
  ["integrations", "browser"],
  ["storage", "maintenance"],
  ["beta", "labs"],
]);
const split = new Set([
  "general",
  "appearance",
  "source-control",
  "connections",
  ...renamed.keys(),
]);
const owners = new Map<string, SettingsSectionId>();
for (const [section, ids] of Object.entries(settingsTargets)) {
  for (const id of ids) owners.set(id, section as SettingsSectionId);
}

export function movedSettingsPath(
  pathname: string,
  hash: string,
): `/settings/${SettingsSectionId}` | null {
  const section = /^\/settings\/([a-z-]+)$/.exec(pathname)?.[1];
  if (!section || !split.has(section)) return null;
  const to = owners.get(searchAliases.get(hash) ?? hash) ?? renamed.get(section);
  return to && to !== section ? `/settings/${to}` : null;
}

export const MAX_SETTINGS_HREF_LENGTH = 4096;
const valid = Schema.is(SettingsLink);
export function isSettingsLink(value: unknown): value is SettingsLink {
  if (!valid(value)) return false;
  const { section, targetId, scope } = value;
  if (targetId !== undefined && owners.get(targetId) !== section) return false;
  if (!scope) return true;
  if (scope.checkout !== undefined && !scope.projectId) return false;
  return (
    encodeSettingsLink(value).length <= MAX_SETTINGS_HREF_LENGTH &&
    Object.values(scope).every(
      (v) =>
        v === undefined ||
        (typeof v === "string" &&
          v.length <= MAX_SETTINGS_HREF_LENGTH &&
          v.trim() === v &&
          !/[\p{Cc}]/u.test(v)),
    )
  );
}

export function formatSettingsLink(link: SettingsLink): string {
  if (!isSettingsLink(link)) throw new TypeError("Invalid settings destination");
  return encodeSettingsLink(link);
}

function encodeSettingsLink(link: SettingsLink) {
  const { section, targetId, scope } = link;
  const params = new URLSearchParams();
  if (scope?.environmentId) params.set("machine", scope.environmentId);
  if (scope?.projectId) params.set("project", scope.projectId);
  if (scope?.checkout) params.set("checkout", scope.checkout);
  const query = params.toString();
  return (
    SETTINGS_LINK_PROTOCOL +
    "://v1/" +
    section +
    (query ? "?" + query : "") +
    (targetId ? "#" + targetId : "")
  );
}

export function parseSettingsLinkHref(href: string): SettingsLink | null {
  // Match the raw grammar too. URL normalizes dot segments and drops empty credentials.
  if (href.length > MAX_SETTINGS_HREF_LENGTH) return null;
  const parts = /^t3-settings:\/\/v1\/([a-z-]+)(?:\?([^#\s]+))?(?:#([\w.-]+))?$/.exec(href);
  if (!parts?.[1] || href.trim() !== href) return null;
  const url = parseUrl(href);
  if (!url || url.protocol !== "t3-settings:" || url.host !== "v1" || url.username || url.password)
    return null;
  const scope: Record<string, string> = {};
  for (const pair of parts[2]?.split("&") ?? []) {
    const match = /^(machine|project|checkout)=([^&]+)$/.exec(pair);
    if (!match?.[2]) return null;
    const key =
      match[1] === "machine" ? "environmentId" : match[1] === "project" ? "projectId" : "checkout";
    if (Object.hasOwn(scope, key)) return null;
    try {
      scope[key] = decodeURIComponent(match[2].replaceAll("+", " "));
    } catch {
      return null;
    }
  }
  const targetId = searchAliases.get(url.hash.slice(1)) ?? parts[3];
  const section =
    movedSettingsPath("/settings" + url.pathname, targetId ?? "")?.slice("/settings/".length) ??
    parts[1];
  const link = { section, ...(targetId ? { targetId } : {}), ...(parts[2] ? { scope } : {}) };
  return isSettingsLink(link) ? link : null;
}

export function settingsLinkCopyMarkdown(link: SettingsLink): string {
  const label = (link.targetId ?? link.section).replaceAll("-", " ");
  return "[" + label[0]?.toUpperCase() + label.slice(1) + "](" + formatSettingsLink(link) + ")";
}
