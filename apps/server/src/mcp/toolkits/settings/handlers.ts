import * as Effect from "effect/Effect";

import * as McpToolAccess from "../../McpToolAccess.ts";
import { settingsLinkResult, SettingsToolkit } from "./tools.ts";

export const layer = McpToolAccess.toLayer(SettingsToolkit, {
  t3_settings_open: McpToolAccess.readsAsCaller((input) => {
    const result = settingsLinkResult(input);
    return "message" in result ? Effect.fail(result) : Effect.succeed(result);
  }),
});
