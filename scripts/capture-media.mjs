// Captures 4 high-craft 1920x1080 PNG screenshots + exact 100-second silent 1920x1080 30fps MP4 walkthrough
// Strictly uses headless Microsoft Edge (msedge.exe) — never touches Chrome.

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright-core";
import { startStaticCorsServer } from "./serve-cors.mjs";

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, "dist");
const SCREENSHOTS_DIR = path.join(ROOT, "screenshots");
const TEMP_VIDEO_DIR = path.join(process.env.LOCALAPPDATA || ROOT, "Temp", "opencode", "reliefmesh-video-tmp");
const OUTPUT_MP4 = path.join(ROOT, "OpenAgenticWeb_Browser_Walkthrough_100s.mp4");

const EDGE_PATHS = [
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe"
];

const edgeExecutable = EDGE_PATHS.find((p) => fs.existsSync(p));
if (!edgeExecutable) {
  throw new Error("Microsoft Edge (msedge.exe) not found.");
}

fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
fs.mkdirSync(TEMP_VIDEO_DIR, { recursive: true });

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, Math.max(0, ms)));
}

async function waitUntilElapsed(startMs, targetSeconds) {
  const remaining = startMs + targetSeconds * 1000 - Date.now();
  if (remaining > 0) {
    await sleep(remaining);
  }
}

async function moveCursorTo(page, selector, { click = false, pauseAfter = 400 } = {}) {
  const loc = typeof selector === "string" ? page.locator(selector).first() : selector;
  await loc.scrollIntoViewIfNeeded().catch(() => {});
  const box = await loc.boundingBox();
  if (box) {
    const cx = Math.round(box.x + Math.min(box.width * 0.45, 140));
    const cy = Math.round(box.y + box.height * 0.5);
    await page.evaluate(
      ({ x, y }) => {
        const el = document.getElementById("__demo_cursor__");
        if (el) {
          el.style.transform = `translate3d(${x - 11}px, ${y - 11}px, 0)`;
        }
      },
      { x: cx, y: cy }
    );
    await page.mouse.move(cx, cy, { steps: 14 });
    await sleep(320);
    if (click) {
      await page.evaluate(() => {
        const el = document.getElementById("__demo_cursor__");
        if (el) {
          el.style.backgroundColor = "rgba(200, 55, 29, 0.38)";
          setTimeout(() => {
            el.style.backgroundColor = "rgba(15, 92, 77, 0.22)";
          }, 220);
        }
      });
      await loc.click();
    }
  } else if (click) {
    await loc.click();
  }
  if (pauseAfter > 0) await sleep(pauseAfter);
}

async function captureScreenshots(browser, origin) {
  console.log("Capturing 4 1920x1080 PNG screenshots...");
  const ctx = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1
  });
  const page = await ctx.newPage();
  await page.goto(origin, { waitUntil: "networkidle" });

  // Screenshot 1: Live 4-Agent Dispatch Workbench after multi-agent Trauma + Route match
  await page.locator(".preset-chip").nth(0).click();
  await page.waitForFunction(() => document.querySelectorAll("#agent-messages .msg-bubble").length >= 3);
  await sleep(350);
  await page.screenshot({
    path: path.join(SCREENSHOTS_DIR, "01-live-4agent-dispatch-workbench.png"),
    fullPage: false
  });

  // Screenshot 2: Reusable <agentic-node-inspector> Web Component & Conformance Matrix
  await page.locator("#tab-btn-inspector").click();
  await sleep(450);
  await page.screenshot({
    path: path.join(SCREENSHOTS_DIR, "02-agentic-node-inspector-and-spec.png"),
    fullPage: false
  });

  // Screenshot 3: Configure LLM / BYOK Modal open over live workbench
  await page.locator("#tab-btn-operations").click();
  await page.locator("#open-llm-modal-btn").click();
  await page.locator("#llm-provider-select").selectOption("otari");
  await page.locator("#llm-provider-select").dispatchEvent("change");
  await sleep(350);
  await page.screenshot({
    path: path.join(SCREENSHOTS_DIR, "03-pluggable-llm-byok-configuration.png"),
    fullPage: false
  });
  await page.locator("#clear-byok-btn").click();
  await page.locator("#close-llm-modal-btn").click();

  // Screenshot 4: Cross-Site Peer Federation & External JSON-RPC Caller Lab
  await page.locator("#tab-btn-federation").click();
  await page.locator("#force-consent-checkbox").uncheck();
  await page.locator("#run-outbound-peer-btn").click();
  await page.waitForFunction(() =>
    (document.querySelector("#outbound-peer-output")?.textContent || "").includes("peerAgentResponse")
  );
  await page.locator("#send-inbound-rpc-btn").click();
  await page.waitForFunction(() =>
    (document.querySelector("#inbound-rpc-output")?.textContent || "").includes("Inbound JSON-RPC 2.0 Response")
  );
  await sleep(350);
  await page.screenshot({
    path: path.join(SCREENSHOTS_DIR, "04-cross-site-federation-and-rpc-lab.png"),
    fullPage: false
  });

  await ctx.close();
  console.log("4 screenshots saved in screenshots/.");
}

async function recordWalkthrough100s(browser, origin) {
  console.log("Recording 100-second 1920x1080 browser walkthrough...");
  // Clean previous temp webm files
  for (const f of fs.readdirSync(TEMP_VIDEO_DIR)) {
    fs.unlinkSync(path.join(TEMP_VIDEO_DIR, f));
  }

  const ctx = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    recordVideo: {
      dir: TEMP_VIDEO_DIR,
      size: { width: 1920, height: 1080 }
    }
  });

  const page = await ctx.newPage();
  const t0 = Date.now();

  await page.goto(origin, { waitUntil: "networkidle" });

  // Inject smooth visible pointer ring for crisp demo readability
  await page.evaluate(() => {
    const cursor = document.createElement("div");
    cursor.id = "__demo_cursor__";
    cursor.style.cssText = [
      "position:fixed",
      "top:0",
      "left:0",
      "width:22px",
      "height:22px",
      "border-radius:50%",
      "border:2.5px solid #c8371d",
      "background:rgba(15, 92, 77, 0.22)",
      "pointer-events:none",
      "z-index:999999",
      "transition:transform 260ms cubic-bezier(0.22, 1, 0.36, 1), background-color 160ms ease",
      "transform:translate3d(960px, 540px, 0)"
    ].join(";");
    document.body.appendChild(cursor);
  });

  // [0:00 - 0:15] Segment 1: ReliefMesh Live Workbench Overview (Depot Stock, Corridors SVG, 4-Agent Console)
  await moveCursorTo(page, ".brand-name", { pauseAfter: 1800 });
  await moveCursorTo(page, "#inventory-table", { pauseAfter: 2800 });
  await moveCursorTo(page, "#corridor-svg-container", { pauseAfter: 3000 });
  await moveCursorTo(page, ".agent-console-card", { pauseAfter: 2200 });
  await waitUntilElapsed(t0, 15);

  // [0:15 - 0:35] Segment 2: <agentic-node-inspector> Web Component & /agent-network.json Spec Inspection
  await moveCursorTo(page, "#tab-btn-inspector", { click: true, pauseAfter: 4200 });
  // Switch inside Shadow DOM to /agent-network.json tab
  await page.evaluate(() => {
    const el = document.querySelector("agentic-node-inspector");
    const btn = el?.shadowRoot?.querySelector('[data-tab="network-json"]');
    if (btn) btn.click();
  });
  await sleep(3200);
  await page.evaluate(() => {
    const el = document.querySelector("agentic-node-inspector");
    const pre = el?.shadowRoot?.querySelector(".ani-pre");
    if (pre) pre.scrollTo({ top: 420, behavior: "smooth" });
  });
  await sleep(3500);
  await page.evaluate(() => {
    const el = document.querySelector("agentic-node-inspector");
    const btn = el?.shadowRoot?.querySelector('[data-tab="manifest-json"]');
    if (btn) btn.click();
  });
  await sleep(3200);
  await page.evaluate(() => {
    const el = document.querySelector("agentic-node-inspector");
    const btn = el?.shadowRoot?.querySelector('[data-tab="topology"]');
    if (btn) btn.click();
  });
  await waitUntilElapsed(t0, 35);

  // [0:35 - 1:05] Segment 3: Live In-Browser 4-Agent Execution, DOM Stock Mutation & Runtime Confirmation Dialog
  await moveCursorTo(page, "#tab-btn-operations", { click: true, pauseAfter: 1400 });
  await moveCursorTo(page, page.locator(".preset-chip").nth(0), { click: true, pauseAfter: 4200 });
  await moveCursorTo(page, "#inventory-tbody tr", { pauseAfter: 2500 });
  await moveCursorTo(page, "#trace-log-list", { pauseAfter: 2500 });

  // Run Cold-Chain Shortfall + Peer Federation turn
  await moveCursorTo(page, page.locator(".preset-chip").nth(1), { click: true, pauseAfter: 4500 });

  // Run Irreversible Convoy Dispatch -> pause on runtime-owned confirmation dialog -> approve!
  await moveCursorTo(page, page.locator(".preset-chip").nth(2), { click: true, pauseAfter: 1200 });
  await page.locator("#confirm-action-dialog[open]").waitFor({ timeout: 5000 });
  await sleep(4200); // Let viewer read Destination, Corridor, ETA, and runtime-owned irreversible notice
  await moveCursorTo(page, "#confirm-approve-btn", { click: true, pauseAfter: 2800 });
  await moveCursorTo(page, "#convoys-list", { pauseAfter: 2200 });
  await waitUntilElapsed(t0, 65);

  // [1:05 - 1:20] Segment 4: Pluggable Inference & BYOK Configuration Modal (Otari, Gemini, Anthropic, WebLLM)
  await moveCursorTo(page, "#open-llm-modal-btn", { click: true, pauseAfter: 1800 });
  await page.locator("#llm-provider-select").selectOption("otari");
  await page.locator("#llm-provider-select").dispatchEvent("change");
  await sleep(2500);
  await page.locator("#llm-provider-select").selectOption("gemini");
  await page.locator("#llm-provider-select").dispatchEvent("change");
  await sleep(2200);
  await page.locator("#llm-provider-select").selectOption("anthropic");
  await page.locator("#llm-provider-select").dispatchEvent("change");
  await sleep(2200);
  await page.locator("#llm-provider-select").selectOption("webllm");
  await page.locator("#llm-provider-select").dispatchEvent("change");
  await sleep(2200);
  await page.locator("#llm-provider-select").selectOption("zero-key");
  await page.locator("#llm-provider-select").dispatchEvent("change");
  await sleep(1200);
  await moveCursorTo(page, "#save-llm-btn", { click: true, pauseAfter: 1000 });
  await waitUntilElapsed(t0, 80);

  // [1:20 - 1:40 (100s)] Segment 5: Cross-Site Peer Discovery, Consent Gate, sly_data Firewall & External JSON-RPC Caller
  await moveCursorTo(page, "#tab-btn-federation", { click: true, pauseAfter: 1600 });
  await moveCursorTo(page, "#run-outbound-peer-btn", { click: true, pauseAfter: 1000 });
  await page.locator("#consent-peer-dialog[open]").waitFor({ timeout: 5000 });
  await sleep(4200); // Showcase Visitor Origin Consent Card + sly_data firewall + BYOK Key NEVER SENT
  await moveCursorTo(page, "#consent-allow-btn", { click: true, pauseAfter: 3500 });

  await moveCursorTo(page, "#send-inbound-rpc-btn", { click: true, pauseAfter: 4500 });
  await waitUntilElapsed(t0, 100.4);

  const videoObj = page.video();
  await ctx.close();
  const rawWebmPath = await videoObj.path();
  console.log("Raw recording completed:", rawWebmPath);

  // Transcode to exact 100.0s, 1920x1080, 30fps, H.264 yuv420p, SILENT (-an: zero audio track!)
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-i",
      rawWebmPath,
      "-t",
      "100",
      "-vf",
      "scale=1920:1080:flags=lanczos,fps=30,format=yuv420p",
      "-c:v",
      "libx264",
      "-preset",
      "slow",
      "-crf",
      "18",
      "-movflags",
      "+faststart",
      "-an",
      OUTPUT_MP4
    ],
    { stdio: "inherit" }
  );

  console.log("Encoded MP4:", OUTPUT_MP4);
}

async function main() {
  const server = await startStaticCorsServer(DIST_DIR, 0);
  const port = server.address().port;
  const origin = `http://127.0.0.1:${port}`;
  console.log(`Capture server started at ${origin}`);

  const browser = await chromium.launch({
    executablePath: edgeExecutable,
    headless: true
  });

  try {
    await captureScreenshots(browser, origin);
    await recordWalkthrough100s(browser, origin);
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
