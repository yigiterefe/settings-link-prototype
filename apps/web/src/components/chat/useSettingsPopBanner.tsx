import { useRouter } from "@tanstack/react-router";
import {
  settingsRoutes,
  subscribeThreadSettingsPop,
} from "@t3tools/client-runtime/settingsRedirect";
import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import type { SettingsLink } from "@t3tools/contracts/settingsLink";
import { useGT, useMessages } from "gt-react";
import { SettingsIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { useOwnerWindow } from "~/lib/ownerWindow";
import { isThreadRoutePathname } from "~/threadRoutes";
import { SETTINGS_SECTION_LABELS } from "../settings/settingsSearch";
import { getAppModalReturnThreadTarget, isAppModalPage } from "../sidebar/mainAppLocation";
import { Button } from "../ui/button";
import type { ComposerBannerStackItem } from "./ComposerBannerStack";
import { settingsLinkDestination } from "./MarkdownSettingsLink";

export function useSettingsPopBanner(
  thread: ScopedThreadRef | null,
): ComposerBannerStackItem | null {
  const router = useRouter();
  const view = useOwnerWindow();
  const gt = useGT();
  const messages = useMessages();
  const [pending, setPending] = useState<{ thread: ScopedThreadRef; link: SettingsLink } | null>(
    null,
  );
  if (
    pending &&
    (thread?.threadId !== pending.thread.threadId ||
      thread.environmentId !== pending.thread.environmentId)
  ) {
    setPending(null);
  }

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- listen to live settings requests and recent input in this chat's window
  useEffect(() => {
    if (!thread) return;
    const doc = view.document;
    let lastInput = -Infinity;
    const recordInput = () => {
      lastInput = performance.now();
    };
    doc.addEventListener("beforeinput", recordInput, true);
    const unsubscribe = subscribeThreadSettingsPop(
      thread,
      () => {
        const { pathname } = router.state.location;
        const modal = isAppModalPage(pathname);
        const background = modal ? getAppModalReturnThreadTarget() : null;
        const behindModal =
          background?.kind === "server" &&
          background.threadRef.environmentId === thread.environmentId &&
          background.threadRef.threadId === thread.threadId;
        return {
          isTopLevelThread: true,
          isThreadActiveInClient:
            view !== window || behindModal || isThreadRoutePathname(pathname, thread),
          isWindowFocused: doc.visibilityState === "visible" && doc.hasFocus(),
          isUserActivelyTyping: performance.now() - lastInput < 2000,
          hasOpenModalOrDialog:
            modal ||
            doc.querySelector(
              'dialog[open], [role="dialog"]:not([hidden]), [role="alertdialog"]:not([hidden])',
            ) !== null,
        };
      },
      (link, action) => {
        if (action === "show-banner") {
          setPending({ thread, link });
          return;
        }
        setPending(null);
        void router.navigate(settingsLinkDestination(link));
      },
    );
    return () => {
      unsubscribe();
      doc.removeEventListener("beforeinput", recordInput, true);
    };
  }, [router, thread, view]);

  if (!pending) return null;
  return {
    id: "settings-link",
    variant: "info",
    icon: <SettingsIcon />,
    title: messages(SETTINGS_SECTION_LABELS[settingsRoutes[pending.link.section].web]),
    actions: (
      <Button
        size="xs"
        onClick={() => {
          setPending(null);
          void router.navigate(settingsLinkDestination(pending.link));
        }}
      >
        {gt`Open settings`}
      </Button>
    ),
    dismissLabel: gt`Dismiss`,
    onDismiss: () => setPending(null),
  };
}
