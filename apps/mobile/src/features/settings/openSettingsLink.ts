import {
  mobileRoutesForLink,
  resolveMobileLinkScope,
} from "@t3tools/client-runtime/settingsRedirect";
import { buildProjectGroups } from "@t3tools/client-runtime/state/project-grouping";
import type { SettingsLink } from "@t3tools/contracts/settingsLink";
import { getMessages, msg } from "gt-react-native";

import * as Dialog from "../../components/ui/Dialog";
import { resetRootStack, type RootStackNavigation } from "../../lib/root-stack-reset";
import { appAtomRegistry } from "../../state/atom-registry";
import { environmentPresentations } from "../../state/presentation";
import { readMobileProjectGroupingSettings } from "../../state/project-grouping";
import { environmentProjects } from "../../state/projects";
import { openSettings, settingsNavigationState } from "./settings-navigation";

export function openSettingsLink(navigation: RootStackNavigation, link: SettingsLink) {
  const page = mobileRoutesForLink(link).mobile;
  if (!link.scope) {
    if (page) openSettings(navigation, page);
    else resetRootStack(navigation, (state) => settingsNavigationState(state, undefined));
    return;
  }
  const groups = link.scope.projectId
    ? buildProjectGroups({
        projects: appAtomRegistry.get(environmentProjects.projectsAtom),
        settings: readMobileProjectGroupingSettings(),
      })
    : [];
  const selection = resolveMobileLinkScope(
    link,
    "mobile",
    appAtomRegistry.get(environmentPresentations.presentationsAtom),
    groups,
  );
  if (!selection || !page) {
    void getMessages().then((m) =>
      Dialog.alert(m(msg("Settings")), m(msg("Not available on this environment"))),
    );
    return;
  }
  if (link.section === "connections") {
    openSettings(navigation, "SettingsEnvironmentDetail", {
      environmentId: selection.environmentId,
    });
    return;
  }
  // Put the selection on the list so it reaches the filter before the detail page mounts.
  resetRootStack(navigation, (state) => {
    const next = settingsNavigationState(state, page);
    return {
      ...next,
      routes: next.routes.map((route) =>
        route.name === "Settings"
          ? { name: "Settings", params: { initialSelection: selection } }
          : route,
      ),
    };
  });
}
