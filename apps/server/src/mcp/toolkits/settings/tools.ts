import { OrchestratorMcpFailure } from "@t3tools/contracts/orchestratorMcp";
import {
  SettingsLink,
  SettingsLinkPresentation,
  SettingsLinkResult,
} from "@t3tools/contracts/settingsLink";
import {
  formatSettingsLink,
  isSettingsLink,
  SETTINGS_OPEN_TOOL_NAME,
  settingsLinkCopyMarkdown,
  settingsTargets,
} from "@t3tools/shared/settingsLinks";
import * as Schema from "effect/Schema";
import * as McpSchema from "effect/ai/McpSchema";
import * as Tool from "effect/ai/Tool";
import * as Toolkit from "effect/ai/Toolkit";

import * as McpInvocationContext from "../../McpInvocationContext.ts";

const SettingsOpenInput = Schema.Struct({
  ...SettingsLink.fields,
  presentation: Schema.optional(SettingsLinkPresentation),
});

export function settingsLinkResult({
  presentation = "link",
  ...link
}: typeof SettingsOpenInput.Type): SettingsLinkResult | OrchestratorMcpFailure {
  const { section } = link;
  if (!isSettingsLink(link)) {
    return new OrchestratorMcpFailure({
      code: "invalid_request",
      message: `Check scope (checkout needs projectId). Omit targetId or choose one for ${section}: ${settingsTargets[section].join(", ")}.`,
    });
  }
  return {
    link,
    href: formatSettingsLink(link),
    markdown: settingsLinkCopyMarkdown(link),
    presentation,
  };
}

const SettingsOpenTool = Tool.make(SETTINGS_OPEN_TOOL_NAME, {
  description:
    "Return an inline Markdown link to T3 Code settings. For worktree cleanup use section 'worktrees', targetId 'storage-worktrees'. Omit targetId for a whole section. Scope is optional. A checkout needs projectId. Use 'pop' only on explicit request to open settings now. Never changes settings.",
  parameters: SettingsOpenInput,
  success: SettingsLinkResult,
  failure: OrchestratorMcpFailure,
  failureMode: "return",
  dependencies: [McpInvocationContext.McpInvocationContext],
})
  .annotate(Tool.Title, "Link to T3 Code settings")
  .annotate(Tool.Readonly, true)
  .annotate(Tool.Destructive, false)
  .annotate(Tool.Idempotent, true)
  .annotate(Tool.OpenWorld, false)
  .annotate(McpSchema.EnabledWhen, McpInvocationContext.hiddenFromOutsideClients);

export const SettingsToolkit = Toolkit.make(SettingsOpenTool);
