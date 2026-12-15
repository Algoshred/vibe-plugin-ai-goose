import { describe, expect, it } from "bun:test";
import type { HostServices } from "@vibecontrols/plugin-sdk";
import { createPlugin } from "../index.js";

function makeHostServices(): HostServices {
  return {
    logger: {
      info() {},
      warn() {},
      error() {},
      debug() {},
    },
  } as unknown as HostServices;
}

describe("vibe-plugin-ai-goose per-profile isolation (BOFF-17650)", () => {
  it("returns isolated provider instances and lifecycle hooks per createPlugin call", async () => {
    const pluginA = createPlugin({ name: "profile-a", dataDir: "/tmp/vc-a" });
    const pluginB = createPlugin({ name: "profile-b", dataDir: "/tmp/vc-b" });

    expect(pluginA.providers?.ai).toBeDefined();
    expect(pluginB.providers?.ai).toBeDefined();
    expect(pluginA.providers?.ai).not.toBe(pluginB.providers?.ai);
    expect(pluginA.onServerStart).not.toBe(pluginB.onServerStart);
    expect(pluginA.onServerStop).not.toBe(pluginB.onServerStop);

    const hsA = makeHostServices();
    const hsB = makeHostServices();
    await pluginA.onServerStart?.({}, hsA);
    await pluginB.onServerStart?.({}, hsB);

    const sessionA = await pluginA.providers!.ai!.createSession({
      name: "session-a",
      agentType: "goose",
      workingDirectory: "/tmp/vc-a",
    });
    const sessionB = await pluginB.providers!.ai!.createSession({
      name: "session-b",
      agentType: "goose",
      workingDirectory: "/tmp/vc-b",
    });

    const listA = await pluginA.providers!.ai!.listSessions();
    const listB = await pluginB.providers!.ai!.listSessions();
    expect(listA.map((s) => s.id)).toEqual([sessionA.id]);
    expect(listB.map((s) => s.id)).toEqual([sessionB.id]);

    await pluginA.onServerStop?.(hsA);

    const listAAfter = await pluginA.providers!.ai!.listSessions();
    const listBAfter = await pluginB.providers!.ai!.listSessions();
    expect(listAAfter).toHaveLength(0);
    expect(listBAfter.map((s) => s.id)).toEqual([sessionB.id]);

    await pluginB.onServerStop?.(hsB);
    expect(await pluginB.providers!.ai!.listSessions()).toHaveLength(0);
  });
});
