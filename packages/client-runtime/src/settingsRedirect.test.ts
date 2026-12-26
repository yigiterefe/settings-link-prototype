import {
  EnvironmentId,
  ProjectId,
  RunId,
  ThreadId,
  TurnItemId,
} from "@t3tools/contracts/baseSchemas";
import type { OrchestrationV2TurnItem } from "@t3tools/contracts/orchestrationV2";
import { compactT3McpToolOutput } from "@t3tools/shared/toolOutput";
import * as DateTime from "effect/DateTime";
import { expect, it } from "vite-plus/test";
import {
  evaluateSettingsPop,
  resolveMobileLinkScope,
  receiveSettingsItem,
  subscribeThreadSettingsPop,
  settingsLinkForItem,
} from "./settingsRedirect.ts";

it("never widens a mobile settings link to other machines or checkouts", () => {
  const environmentId = EnvironmentId.make("office");
  const home = EnvironmentId.make("home");
  const projectId = ProjectId.make("app");
  const connected = { connection: { phase: "connected" }, serverConfig: {} };
  const targets = new Map([
    [environmentId, connected],
    [home, connected],
  ]);
  const member = { physicalProjectKey: "checkout", project: { id: projectId, environmentId } };
  const group = {
    key: "repo",
    members: [member, { ...member, project: { id: projectId, environmentId: home } }],
  };
  const scope = { environmentId, projectId };
  for (const client of ["mobile", "nitro"] as const) {
    const resolve = (link: Parameters<typeof resolveMobileLinkScope>[0]) =>
      resolveMobileLinkScope(link, client, targets, [group]);
    expect(resolve({ section: "tools", scope: { environmentId } })).toEqual({
      environmentId,
      projectKey: null,
    });
    expect(resolve({ section: "threads", scope })).toEqual({
      environmentId,
      projectKey: group.key,
    });
    expect(resolve({ section: "threads", scope: { projectId } })).toBeNull();
    expect(resolve({ section: "threads", scope: { ...scope, checkout: "other" } })).toBeNull();
    expect(resolve({ section: "appearance", scope })).toBeNull();
    expect(
      resolve({ section: "tools", scope: { environmentId: EnvironmentId.make("missing") } }),
    ).toBeNull();
    const second = {
      physicalProjectKey: "other",
      project: { id: ProjectId.make("clone"), environmentId },
    };
    expect(
      resolveMobileLinkScope({ section: "tools", scope }, client, targets, [
        { ...group, members: [member, second] },
      ]),
    ).toBeNull();
  }
});

const active = {
  isTopLevelThread: true,
  isThreadActiveInClient: true,
  isWindowFocused: true,
  isUserActivelyTyping: false,
  hasOpenModalOrDialog: false,
};
it("never interrupts inactive threads, replay, typing or dialogs", () => {
  const request = { ...active, isLiveTurn: true, alreadyConsumed: false, turnPopCount: 0 };
  for (const override of [
    { isTopLevelThread: false },
    { isLiveTurn: false },
    { isWindowFocused: false },
    { isThreadActiveInClient: false },
    { alreadyConsumed: true },
    { turnPopCount: 1 },
  ])
    expect(evaluateSettingsPop({ ...request, ...override })).toBe("inline-only");
  for (const override of [{ isUserActivelyTyping: true }, { hasOpenModalOrDialog: true }])
    expect(evaluateSettingsPop({ ...request, ...override })).toBe("show-banner");
});

it("opens a completed settings request once per run, even after tool output compaction", () => {
  const thread = { environmentId: EnvironmentId.make("local"), threadId: ThreadId.make("thread") };
  const toolName = "mcp__t3_code__t3_settings_open";
  const href = "t3-settings://v1/appearance#interface-font";
  const output = compactT3McpToolOutput(toolName, {
    structuredContent: { href, presentation: "pop" },
  });
  const item: OrchestrationV2TurnItem = {
    type: "dynamic_tool",
    toolName,
    output,
    input: {},
    id: TurnItemId.make("settings"),
    threadId: thread.threadId,
    runId: RunId.make("run"),
    nodeId: null,
    providerThreadId: null,
    providerTurnId: null,
    nativeItemRef: null,
    parentItemId: null,
    ordinal: 1,
    status: "completed",
    title: null,
    startedAt: null,
    completedAt: null,
    updatedAt: DateTime.makeUnsafe(0),
  };
  const deliver = (value: OrchestrationV2TurnItem) => receiveSettingsItem(thread, value, true);
  const actions: string[] = [];
  const stop = subscribeThreadSettingsPop(
    thread,
    () => active,
    (_, action) => actions.push(action),
  );
  try {
    expect(settingsLinkForItem(item)).toEqual({
      section: "appearance",
      targetId: "interface-font",
    });
    deliver({ ...item, toolName: "mcp__other__t3_settings_open" });
    deliver({ ...item, status: "failed" });
    deliver({ ...item, output: { href, presentation: "link" } });
    deliver({
      ...item,
      output: { href, presentation: "pop", isError: true },
    });
    const reloaded = { ...item, runId: RunId.make("reloaded") };
    receiveSettingsItem(thread, reloaded, false);
    deliver({ ...reloaded, id: TurnItemId.make("after-reload") });
    expect(actions).toEqual([]);
    deliver(item);
    deliver({ ...item, id: TurnItemId.make("second") });
    expect(actions).toEqual(["pop-now"]);
  } finally {
    stop();
  }
});
