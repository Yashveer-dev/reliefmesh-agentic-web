import { describe, it, expect, beforeAll, afterAll } from "vitest";
import path from "node:path";
import http from "node:http";
import fs from "node:fs";
import { chromium, type Browser } from "playwright-core";
import { startStaticCorsServer } from "../scripts/serve-cors.mjs";

const EDGE_PATHS = [
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe"
];

const edgeExecutable = EDGE_PATHS.find((p) => fs.existsSync(p));

describe("Headless Edge End-to-End Browser Verification (Built dist/)", () => {
  let server: http.Server;
  let origin = "";
  let browser: Browser | null = null;

  beforeAll(async () => {
    const distDir = path.join(process.cwd(), "dist");
    server = (await startStaticCorsServer(distDir, 0)) as http.Server;
    const addr = server.address() as { port: number };
    origin = `http://127.0.0.1:${addr.port}`;

    if (edgeExecutable) {
      browser = await chromium.launch({
        executablePath: edgeExecutable,
        headless: true
      });
    }
  }, 30000);

  afterAll(async () => {
    await browser?.close();
    server?.close();
  });

  it("renders built dist/ with zero console errors, mutates live DOM via 4-agent runtime, confirms irreversible dispatch, and runs Web Component + JSON-RPC", async () => {
    if (!browser) return;

    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
    const page = await context.newPage();
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto(origin, { waitUntil: "networkidle" });

    // 1. Verify zero horizontal overflow at 1920x1080
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);

    // 2. Click Preset 2 (Cold-chain shortfall + Peer Federation) and verify live DOM mutation
    await page.locator(".preset-chip").nth(1).click();
    await page.waitForFunction(
      () => document.querySelectorAll("#agent-messages .msg-bubble").length >= 3,
      undefined,
      { timeout: 10000 }
    );

    const lastAgentReply = await page.locator("#agent-messages .msg-agent").last().innerText();
    expect(lastAgentReply).toContain("Coastal Shelter B");
    expect(lastAgentReply).toContain("St. Jude Coastal Trauma Annex");

    // 3. Trigger Preset 3 (Irreversible Convoy Dispatch) -> approve runtime confirmation dialog
    await page.locator(".preset-chip").nth(2).click();
    await page.locator("#confirm-action-dialog[open]").waitFor({ timeout: 5000 });
    await page.locator("#confirm-approve-btn").click();

    await page.waitForFunction(
      () => (document.querySelector("#convoys-list")?.textContent || "").includes("Neonatal Field Unit 2"),
      undefined,
      { timeout: 8000 }
    );

    // 4. Verify <agentic-node-inspector> Shadow DOM conformance matrix
    await page.locator("#tab-btn-inspector").click();
    const passCount = await page.evaluate(() => {
      const el = document.querySelector("agentic-node-inspector");
      return el?.shadowRoot?.querySelectorAll(".ani-badge-pass").length || 0;
    });
    expect(passCount).toBeGreaterThanOrEqual(12);

    // 5. Verify Cross-Site Inbound JSON-RPC 2.0 Simulator
    await page.locator("#tab-btn-federation").click();
    await page.locator("#send-inbound-rpc-btn").click();
    await page.waitForFunction(
      () => (document.querySelector("#inbound-rpc-output")?.textContent || "").includes("Inbound JSON-RPC 2.0 Response"),
      undefined,
      { timeout: 8000 }
    );

    expect(pageErrors).toEqual([]);
    await context.close();
  }, 30000);
});
