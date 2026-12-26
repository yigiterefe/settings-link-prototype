import { getMessages, msg } from "gt-react-native";
import { Alert, type AlertButton } from "react-native";

import type { ConfirmDialogRequest, TextInputDialogRequest } from "./Dialog.types";

export type { ConfirmDialogRequest, TextInputDialogRequest } from "./Dialog.types";

// UIKit alerts leave the underlying route focused until a button is pressed.
let openDialogs = 0;

export function isOpen() {
  return openDialogs > 0;
}

function trackButtons(buttons: readonly AlertButton[]): AlertButton[] {
  openDialogs += 1;
  // An untitled final button keeps UIKit's localized default OK action.
  return (buttons.length ? buttons : [{} as AlertButton]).map((button) => ({
    ...button,
    onPress: (value?: string) => {
      openDialogs -= 1;
      button.onPress?.(value);
    },
  }));
}

export function alert(...[title, message, buttons, options]: Parameters<typeof Alert.alert>): void {
  Alert.alert(title, message, trackButtons(buttons ?? []), options);
}

export async function choose(title: string, choices: readonly AlertButton[]): Promise<void> {
  const m = await getMessages();
  alert(title, undefined, [...choices, { text: m(msg("Cancel")), style: "cancel" }]);
}

export async function confirm(request: ConfirmDialogRequest): Promise<void> {
  const m = await getMessages();
  alert(request.title, request.message, [
    { text: request.cancelText ?? m(msg("Cancel")), style: "cancel", onPress: request.onCancel },
    {
      text: request.confirmText,
      style: request.destructive ? "destructive" : "default",
      onPress: request.onConfirm,
    },
  ]);
}

export async function prompt(request: TextInputDialogRequest): Promise<void> {
  const m = await getMessages();
  Alert.prompt(
    request.title,
    request.message,
    trackButtons([
      { text: request.cancelText ?? m(msg("Cancel")), style: "cancel", onPress: request.onCancel },
      { text: request.confirmText, onPress: (value) => request.onConfirm(value ?? "") },
    ]),
    "plain-text",
    request.initialValue,
  );
}

export function Host() {
  return null;
}
