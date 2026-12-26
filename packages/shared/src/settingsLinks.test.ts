import { EnvironmentId, ProjectId } from "@t3tools/contracts/baseSchemas";
import { SettingsSectionId } from "@t3tools/contracts/settingsLink";
import { expect, it } from "vite-plus/test";
import {
  formatSettingsLink,
  parseSettingsLinkHref,
  settingsTargets,
  settingsLinkCopyMarkdown,
} from "./settingsLinks.ts";

it("round-trips every settings anchor and keeps the scope out of the fragment", () => {
  const scope = {
    environmentId: EnvironmentId.make("machine-1"),
    projectId: ProjectId.make("project-1"),
    checkout: "src/a+b & #2",
  };
  for (const section of SettingsSectionId.literals) {
    for (const targetId of settingsTargets[section]) {
      const link = { section, targetId, scope };
      const href = formatSettingsLink(link);
      expect(href).toContain("?machine=machine-1&project=project-1&checkout=src%2Fa%2Bb+%26+%232#");
      expect(parseSettingsLinkHref(href)).toEqual(link);
    }
  }
  expect(settingsLinkCopyMarkdown({ section: "appearance" })).toBe(
    "[Appearance](t3-settings://v1/appearance)",
  );
});

it("resolves renamed settings and moved search aliases to their current row", () => {
  expect(parseSettingsLinkHref("t3-settings://v1/storage#storage-worktree-keep-when")).toEqual({
    section: "worktrees",
    targetId: "storage-worktrees",
  });
  expect(parseSettingsLinkHref("t3-settings://v1/beta")).toEqual({ section: "labs" });
});

it("rejects external authorities, normalized paths, unknown targets and mutation parameters", () => {
  for (const raw of [
    "user@v1/general",
    "@v1/general",
    "v1.evil/general",
    "v1:80/general",
    "v1/../general",
    "v1/%2e%2e/general",
    "v1/unknown",
    "v1/chat#interface-font",
    "v1/chat#unknown",
    "v1/chat?set=true",
    "v1/chat?machine=m&machine=b",
    "v1/chat?machine=%00",
    "v1/chat?project=%ff",
    "v1/chat?checkout=orphan",
    "v1/chat?machine=",
  ]) {
    expect(parseSettingsLinkHref("t3-settings://" + raw), raw).toBeNull();
  }
  expect(
    parseSettingsLinkHref("t3-settings://v1/chat?project=p&checkout=" + "a%2F".repeat(1100)),
  ).toBeNull();
  expect(parseSettingsLinkHref("https://v1/appearance")).toBeNull();
});
