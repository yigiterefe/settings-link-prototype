import { Link, type NavigateOptions } from "@tanstack/react-router";
import { settingsRoutes } from "@t3tools/client-runtime/settingsRedirect";
import { derivePhysicalProjectKey } from "@t3tools/client-runtime/state/project-grouping";
import type { SettingsLink } from "@t3tools/contracts/settingsLink";
import { settingsLinkCopyMarkdown } from "@t3tools/shared/settingsLinks";
import * as Schema from "effect/Schema";
import { TYPOGRAPHY_ADVANCED_STORAGE_KEY } from "~/appearanceFonts";
import { readLocalStorageValue, useLocalStorage } from "~/hooks/useLocalStorage";
import { isAdvancedTypographyTarget } from "../settings/settingsSearch";
import { SettingsIcon } from "lucide-react";
import { getClientSettings } from "~/hooks/useSettings";
import { buildPhysicalToLogicalProjectKeyMap } from "~/sidebarProjectGrouping";
import { readProjects } from "~/state/entities";
import { readPrimaryEnvironmentId } from "~/state/environments";

import { ContextChip, ContextChipLabel } from "../ContextChip";

export function settingsLinkDestination(link: SettingsLink, separateFonts?: boolean) {
  const { environmentId: machine, projectId, checkout } = link.scope ?? {};
  let project: string | undefined = projectId;
  if (projectId) {
    const projects = readProjects();
    const member = projects.find(
      (candidate) =>
        candidate.id === projectId && (!machine || candidate.environmentId === machine),
    );
    if (member) {
      project =
        buildPhysicalToLogicalProjectKeyMap({
          projects,
          settings: getClientSettings(),
          primaryEnvironmentId: readPrimaryEnvironmentId(),
        }).get(derivePhysicalProjectKey(member)) ?? projectId;
    }
  }
  // Search normally enables separate fonts when a hidden font row is requested.
  // A chat link must leave that choice to the person opening it.
  const hash =
    link.targetId &&
    isAdvancedTypographyTarget(link.targetId) &&
    !(
      separateFonts ?? readLocalStorageValue(TYPOGRAPHY_ADVANCED_STORAGE_KEY, false, Schema.Boolean)
    )
      ? "separate-fonts"
      : (link.targetId ?? "");
  return {
    to: settingsRoutes[link.section].web,
    search: { machine, project, checkout },
    hash,
    hashScrollIntoView: false,
  } satisfies NavigateOptions;
}

export function MarkdownSettingsLink({ link, label }: { link: SettingsLink; label: string }) {
  const [separateFonts] = useLocalStorage(TYPOGRAPHY_ADVANCED_STORAGE_KEY, false, Schema.Boolean);
  return (
    <ContextChip
      kind="environment"
      data-markdown-copy={settingsLinkCopyMarkdown(link)}
      render={<Link {...settingsLinkDestination(link, separateFonts)} />}
    >
      <SettingsIcon aria-hidden />
      <ContextChipLabel>{label}</ContextChipLabel>
    </ContextChip>
  );
}
