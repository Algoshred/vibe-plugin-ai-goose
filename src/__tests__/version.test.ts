import { describe, expect, it } from "bun:test";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createPlugin } from "../index.js";

describe("BOFF-25807: plugin version", () => {
  it("reports the exact package.json version instead of a hardcoded string", () => {
    const pkg = JSON.parse(
      readFileSync(new URL("../../package.json", import.meta.url), "utf-8"),
    ) as { version: string };
    const dataDir = mkdtempSync(join(tmpdir(), "vibe-plugin-ver-"));
    try {
      const plugin = createPlugin({
        name: "default",
        dataDir,
      });
      expect(plugin.version).toBe(pkg.version);
    } finally {
      rmSync(dataDir, { recursive: true, force: true });
    }
  });
});
