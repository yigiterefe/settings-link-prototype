import * as Schema from "effect/Schema";
import { EnvironmentId, ProjectId } from "./baseSchemas.ts";

export const SettingsSectionId = Schema.Literals([
  "projects",
  "general",
  "diagnostics",
  "voice",
  "appearance",
  "chat",
  "diffs",
  "keybindings",
  "snap-shot",
  "providers",
  "tools",
  "threads",
  "browser",
  "devices",
  "scheduled-tasks",
  "source-control",
  "worktrees",
  "connections",
  "access",
  "secrets",
  "maintenance",
  "labs",
  "about",
  "archived",
]);
export type SettingsSectionId = typeof SettingsSectionId.Type;

// Keyboard shortcut anchors include the original command name (e.g. workspace.focusNext).
export const SettingsTargetId = Schema.String.check(
  Schema.isPattern(/^[a-z][a-z0-9-]*$|^keybinding-[a-zA-Z0-9._-]+$/),
  Schema.isMaxLength(160),
);
export type SettingsTargetId = typeof SettingsTargetId.Type;

export const SettingsLinkScope = Schema.Struct({
  environmentId: Schema.optional(EnvironmentId),
  projectId: Schema.optional(ProjectId),
  checkout: Schema.optional(Schema.String.check(Schema.isMinLength(1), Schema.isMaxLength(4096))),
});
export type SettingsLinkScope = typeof SettingsLinkScope.Type;

export const SettingsLink = Schema.Struct({
  section: SettingsSectionId,
  targetId: Schema.optional(SettingsTargetId),
  scope: Schema.optional(SettingsLinkScope),
});
export type SettingsLink = typeof SettingsLink.Type;

export const SettingsLinkPresentation = Schema.Literals(["link", "pop"]);
export type SettingsLinkPresentation = typeof SettingsLinkPresentation.Type;

export const SettingsLinkResult = Schema.Struct({
  link: SettingsLink,
  href: Schema.String,
  markdown: Schema.String,
  presentation: SettingsLinkPresentation,
});
export type SettingsLinkResult = typeof SettingsLinkResult.Type;
