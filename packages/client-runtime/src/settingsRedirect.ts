import type { EnvironmentId, ProjectId } from "@t3tools/contracts/baseSchemas";
import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import type { OrchestrationV2TurnItem } from "@t3tools/contracts/orchestrationV2";
import type { SettingsLink, SettingsSectionId } from "@t3tools/contracts/settingsLink";
import { parseSettingsLinkHref, SETTINGS_OPEN_TOOL_NAME } from "@t3tools/shared/settingsLinks";
import { resolveT3McpToolId } from "@t3tools/shared/t3McpToolPresentation";
import { compactDynamicToolOutput } from "@t3tools/shared/toolOutput";

export const settingsRoutes = {
  projects: { web: "/settings/projects", mobile: "SettingsProjectOverview", nitro: "project" },
  general: { web: "/settings/general", mobile: "SettingsOrganization", nitro: "organization" },
  diagnostics: {
    web: "/settings/diagnostics",
    mobile: "SettingsDiagnostics",
    nitro: "diagnostics",
  },
  voice: { web: "/settings/voice", mobile: "SettingsVoice", nitro: "voice" },
  appearance: { web: "/settings/appearance", mobile: "SettingsAppearance", nitro: "appearance" },
  chat: { web: "/settings/chat", mobile: "SettingsFollowUp", nitro: "follow-ups" },
  diffs: { web: "/settings/diffs", mobile: null, nitro: null },
  keybindings: { web: "/settings/keybindings", mobile: "SettingsKeyboard", nitro: "keyboard" },
  "snap-shot": { web: "/settings/snap-shot", mobile: null, nitro: null },
  providers: {
    web: "/settings/providers",
    mobile: "SettingsProviderAccounts",
    nitro: "provider-accounts",
  },
  tools: { web: "/settings/tools", mobile: "SettingsTools", nitro: "tools" },
  threads: { web: "/settings/threads", mobile: "SettingsThreads", nitro: "new-threads" },
  browser: { web: "/settings/browser", mobile: null, nitro: null },
  devices: { web: "/settings/devices", mobile: null, nitro: null },
  "scheduled-tasks": {
    web: "/settings/scheduled-tasks",
    mobile: "SettingsScheduledTasks",
    nitro: "scheduled-tasks",
  },
  "source-control": {
    web: "/settings/source-control",
    mobile: "SettingsEnvironmentSourceControl",
    nitro: "source-control",
  },
  worktrees: { web: "/settings/worktrees", mobile: "SettingsWorktrees", nitro: "worktrees" },
  connections: {
    web: "/settings/connections",
    mobile: "SettingsEnvironments",
    nitro: "environments",
  },
  access: { web: "/settings/access", mobile: "SettingsAccess", nitro: "access" },
  secrets: { web: "/settings/secrets", mobile: null, nitro: null },
  maintenance: {
    web: "/settings/maintenance",
    mobile: "SettingsEnvironmentMaintenance",
    nitro: "maintenance",
  },
  labs: { web: "/settings/labs", mobile: "SettingsLabs", nitro: "labs" },
  about: { web: "/settings/about", mobile: "SettingsAbout", nitro: "about" },
  archived: { web: "/settings/archived", mobile: "SettingsArchive", nitro: "archive" },
} as const satisfies {
  [K in SettingsSectionId]: { web: `/settings/${K}`; mobile: string | null; nitro: string | null };
};

/** Mobile clients split a few web settings rows into separate pages. */
export function mobileRoutesForLink(link: SettingsLink) {
  switch (link.targetId) {
    case "language":
      return { mobile: "SettingsLanguage", nitro: "language" } as const;
    case "thread-notifications":
    case "notifications-only-when-needed":
    case "in-app-notifications":
      return { mobile: "SettingsNotifications", nitro: "notifications" } as const;
    case "navigation-entries":
      return { mobile: "SettingsNavigation", nitro: "navigation" } as const;
    case "sidebar-row-layout":
      return { mobile: "SettingsThreadRows", nitro: "thread-rows" } as const;
    case "open-source-licenses":
      return { mobile: "SettingsOpenSourceLicenses", nitro: "open-source-licenses" } as const;
    default:
      return settingsRoutes[link.section];
  }
}

export interface MobileSettingsSelection {
  readonly environmentId: EnvironmentId;
  readonly projectKey: string | null;
}

interface MobileProjectGroup {
  readonly key: string;
  readonly members: readonly {
    readonly physicalProjectKey: string;
    readonly project: { readonly id: ProjectId; readonly environmentId: EnvironmentId };
  }[];
}

/** A project group may contain several checkouts on one machine. Never broaden a link to all of them. */
export function resolveMobileLinkScope(
  link: SettingsLink,
  client: "mobile" | "nitro",
  presentations: ReadonlyMap<
    EnvironmentId,
    { readonly connection: { readonly phase: string }; readonly serverConfig: unknown }
  >,
  groups: readonly MobileProjectGroup[],
): MobileSettingsSelection | null {
  const { section, scope } = link;
  if (!scope) return null;
  const { projectId, checkout } = scope;
  let { environmentId } = scope;
  const serverPage = [
    "providers",
    "tools",
    "threads",
    "source-control",
    "worktrees",
    "maintenance",
  ].includes(section);
  if (
    !serverPage &&
    !(client === "mobile" && section === "scheduled-tasks") &&
    !(section === "projects" && projectId) &&
    !((section === "connections" || section === "access") && !projectId)
  )
    return null;

  let projectKey: string | null = null;
  if (projectId) {
    for (const group of groups) {
      const matches = group.members.filter(
        ({ project, physicalProjectKey }) =>
          project.id === projectId &&
          (!scope.environmentId || scope.environmentId === project.environmentId) &&
          (!checkout || checkout === physicalProjectKey),
      );
      if (matches.length === 0) continue;
      const match = matches[0];
      if (projectKey !== null || !match || matches.length !== 1) return null;
      environmentId = match.project.environmentId;
      // Nitro's project details screen displays the whole group, regardless of the machine filter.
      if (
        group.members.some(
          (member) =>
            member !== match &&
            (member.project.environmentId === environmentId ||
              (client === "nitro" && section === "projects")),
        )
      )
        return null;
      projectKey = group.key;
    }
    if (projectKey === null) return null;
  }
  if (!environmentId) return null;
  const target = presentations.get(environmentId);
  return target?.connection.phase === "connected" && target.serverConfig != null
    ? { environmentId, projectKey }
    : null;
}

interface ClientState {
  readonly isTopLevelThread: boolean;
  readonly isThreadActiveInClient: boolean;
  readonly isWindowFocused: boolean;
  readonly isUserActivelyTyping: boolean;
  readonly hasOpenModalOrDialog: boolean;
}

export function evaluateSettingsPop(
  input: ClientState & {
    readonly isLiveTurn: boolean;
    readonly alreadyConsumed: boolean;
    readonly turnPopCount: number;
  },
) {
  if (
    !input.isLiveTurn ||
    input.alreadyConsumed ||
    !input.isTopLevelThread ||
    !input.isThreadActiveInClient ||
    !input.isWindowFocused ||
    input.turnPopCount >= 1
  )
    return "inline-only";
  return input.isUserActivelyTyping || input.hasOpenModalOrDialog ? "show-banner" : "pop-now";
}

type Request = ScopedThreadRef & { readonly turnId: string; readonly link: SettingsLink };
const listeners = new Set<(event: Request) => void>();
const consumed = new Set<string>();

export function subscribeThreadSettingsPop(
  thread: ScopedThreadRef,
  getState: () => ClientState,
  listener: (link: SettingsLink, action: "pop-now" | "show-banner") => void,
) {
  const receive = (event: Request) => {
    if (event.threadId !== thread.threadId || event.environmentId !== thread.environmentId) return;
    const action = evaluateSettingsPop({
      ...getState(),
      isLiveTurn: true,
      alreadyConsumed: false,
      turnPopCount: 0,
    });
    if (action !== "inline-only") listener(event.link, action);
  };
  listeners.add(receive);
  return () => {
    listeners.delete(receive);
  };
}

function settingsResult(item: OrchestrationV2TurnItem | undefined) {
  if (
    item?.type !== "dynamic_tool" ||
    item.status !== "completed" ||
    resolveT3McpToolId(item.toolName) !== SETTINGS_OPEN_TOOL_NAME
  )
    return null;
  const output = compactDynamicToolOutput(item.output, item.toolName);
  if (!output?.href || output.isError) return null;
  const link = parseSettingsLinkHref(output.href);
  return link ? { link, presentation: output.presentation } : null;
}

export function settingsLinkForItem(
  item: OrchestrationV2TurnItem | undefined,
): SettingsLink | null {
  return settingsResult(item)?.link ?? null;
}

// A synchronized snapshot can contain an earlier request from a still-running turn.
// Remember it without notifying the UI, even when the app just restarted.
export function receiveSettingsItem(
  thread: ScopedThreadRef,
  item: OrchestrationV2TurnItem,
  live: boolean,
) {
  if (item.parentItemId !== null || item.threadId !== thread.threadId) return;
  const turnId = item.runId ?? item.providerTurnId;
  if (!turnId) return;
  const result = settingsResult(item);
  if (result?.presentation !== "pop") return;
  const { link } = result;
  const key = JSON.stringify([thread.environmentId, thread.threadId, turnId]);
  if (consumed.has(key)) return;
  consumed.add(key);
  if (consumed.size > 256) {
    const oldest = consumed.values().next().value;
    if (oldest !== undefined) consumed.delete(oldest);
  }
  if (!live) return;
  for (const receive of listeners) receive({ ...thread, turnId, link });
}
