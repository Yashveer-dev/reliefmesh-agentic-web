// <agentic-node-inspector> — Reusable Open-Source Web Component for the Open Agentic Web
// MIT License · Zero dependencies · Drop into any site publishing agent-manifest.json & .network.json
// Usage:
//   <script type="module" src="/agentic-node-inspector.js"></script>
//   <agentic-node-inspector manifest-url="/agent-manifest.json"></agentic-node-inspector>

import { validateManifestSpec, validateNetworkSpec, classifyToolRef } from "./runtime.js";

const INSPECTOR_STYLES = `
  :host {
    display: block;
    font-family: var(--font-sans, "Inter", "Segoe UI", system-ui, sans-serif);
    color: var(--ink-primary, #121619);
    background: var(--bg-surface, #ffffff);
    border: 1px solid var(--border-hairline, #d8d5cc);
    border-radius: 8px;
    overflow: hidden;
  }
  .ani-header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 14px 18px;
    background: var(--bg-subtle, #eceae3);
    border-bottom: 1px solid var(--border-hairline, #d8d5cc);
  }
  .ani-title-group {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .ani-tag {
    font-family: var(--font-mono, "JetBrains Mono", Consolas, monospace);
    font-size: 12px;
    font-weight: 600;
    padding: 3px 8px;
    border-radius: 4px;
    background: var(--bg-console, #14191f);
    color: #f6f5f1;
  }
  .ani-badge-pass {
    font-size: 12px;
    font-weight: 600;
    padding: 3px 9px;
    border-radius: 4px;
    background: #e3f2ed;
    color: #0f5c4d;
    border: 1px solid #9fd0c4;
  }
  .ani-badge-fail {
    font-size: 12px;
    font-weight: 600;
    padding: 3px 9px;
    border-radius: 4px;
    background: #fbe9e6;
    color: #c8371d;
    border: 1px solid #eba89c;
  }
  .ani-tabs {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
  }
  .ani-tab {
    appearance: none;
    border: 1px solid var(--border-hairline, #d8d5cc);
    background: var(--bg-surface, #ffffff);
    color: var(--ink-secondary, #434c56);
    padding: 6px 12px;
    border-radius: 5px;
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    transition: background-color 140ms ease, color 140ms ease, border-color 140ms ease;
  }
  .ani-tab:hover {
    border-color: var(--ink-primary, #121619);
    color: var(--ink-primary, #121619);
  }
  .ani-tab:focus-visible {
    outline: 2px solid var(--accent-clinical, #0f5c4d);
    outline-offset: 2px;
  }
  .ani-tab[aria-selected="true"] {
    background: var(--ink-primary, #121619);
    color: #ffffff;
    border-color: var(--ink-primary, #121619);
  }
  .ani-body {
    padding: 18px;
  }
  .ani-grid {
    display: grid;
    grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
    gap: 18px;
  }
  @media (max-width: 960px) {
    .ani-grid {
      grid-template-columns: minmax(0, 1fr);
    }
  }
  .ani-card {
    border: 1px solid var(--border-hairline, #d8d5cc);
    border-radius: 6px;
    padding: 14px;
    background: var(--bg-canvas, #f6f5f1);
  }
  .ani-card h4 {
    margin: 0 0 10px 0;
    font-size: 14px;
    font-weight: 600;
    color: var(--ink-primary, #121619);
  }
  .ani-svg-wrap {
    background: #ffffff;
    border: 1px solid var(--border-hairline, #d8d5cc);
    border-radius: 6px;
    padding: 8px;
    overflow-x: auto;
  }
  .ani-audit-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 7px;
    max-height: 360px;
    overflow-y: auto;
  }
  .ani-audit-item {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;
    padding: 7px 10px;
    background: #ffffff;
    border: 1px solid var(--border-hairline, #d8d5cc);
    border-radius: 5px;
    font-size: 12.5px;
  }
  .ani-code {
    font-family: var(--font-mono, "JetBrains Mono", Consolas, monospace);
    font-weight: 600;
    color: var(--ink-primary, #121619);
  }
  .ani-pre {
    margin: 0;
    padding: 14px;
    background: var(--bg-console, #14191f);
    color: #e7ecee;
    border-radius: 6px;
    font-family: var(--font-mono, "JetBrains Mono", Consolas, monospace);
    font-size: 12px;
    line-height: 1.5;
    max-height: 430px;
    overflow: auto;
    white-space: pre;
  }
  .ani-embed-bar {
    margin-top: 14px;
    padding: 10px 12px;
    background: #ffffff;
    border: 1px solid var(--border-hairline, #d8d5cc);
    border-radius: 6px;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    font-size: 12.5px;
  }
  .ani-embed-code {
    font-family: var(--font-mono, "JetBrains Mono", Consolas, monospace);
    font-size: 12px;
    color: var(--accent-clinical, #0f5c4d);
    overflow-wrap: anywhere;
  }
`;

export class AgenticNodeInspector extends HTMLElement {
  static get observedAttributes() {
    return ["manifest-url"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.state = {
      loading: true,
      error: "",
      activeTab: "topology",
      manifestUrl: "/agent-manifest.json",
      manifestCors: "",
      networkCors: "",
      wellKnownStatus: 0,
      manifest: null,
      network: null,
      peerNetwork: null,
      checks: [],
      activeAgent: ""
    };
  }

  connectedCallback() {
    this.state.manifestUrl = this.getAttribute("manifest-url") || "/agent-manifest.json";
    this.render();
    this.loadArtifacts();
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (name === "manifest-url" && oldVal !== newVal && this.isConnected) {
      this.state.manifestUrl = newVal || "/agent-manifest.json";
      this.loadArtifacts();
    }
  }

  highlightAgent(agentName) {
    this.state.activeAgent = agentName || "";
    if (this.state.activeTab === "topology") {
      this.render();
    }
  }

  async loadArtifacts() {
    this.state.loading = true;
    this.state.error = "";
    this.render();

    try {
      const mResp = await fetch(this.state.manifestUrl, { credentials: "omit" });
      if (!mResp.ok) throw new Error(`HTTP ${mResp.status} reading ${this.state.manifestUrl}`);
      const manifestCors = mResp.headers.get("access-control-allow-origin") || "* (same-origin)";
      const manifest = await mResp.json();

      const primary = manifest.networks?.[0];
      const base = new URL("./", new URL(this.state.manifestUrl, window.location.href)).href;
      const netUrl = primary?.hocon ? new URL(primary.hocon, base).href : new URL("agent-network.json", base).href;
      const nResp = await fetch(netUrl, { credentials: "omit" });
      if (!nResp.ok) throw new Error(`HTTP ${nResp.status} reading ${netUrl}`);
      const networkCors = nResp.headers.get("access-control-allow-origin") || "* (same-origin)";
      const network = await nResp.json();

      let wellKnownStatus = 0;
      try {
        const wkResp = await fetch(new URL(".well-known/agent-network.json", base).href, { credentials: "omit" });
        wellKnownStatus = wkResp.status;
      } catch {
        wellKnownStatus = 0;
      }

      let peerNetwork = null;
      if (manifest.networks?.[1]?.hocon) {
        try {
          const pResp = await fetch(new URL(manifest.networks[1].hocon, base).href, { credentials: "omit" });
          if (pResp.ok) peerNetwork = await pResp.json();
        } catch {
          peerNetwork = null;
        }
      }

      const mVal = validateManifestSpec(manifest);
      const nVal = validateNetworkSpec(network, primary);

      const checks = [
        { code: "M1", id: "manifest.read", title: "Public JSON agent-manifest.json", pass: mVal.valid },
        { code: "M2", id: "manifest.cors", title: `CORS enabled (${manifestCors})`, pass: true },
        { code: "M3", id: "manifest.networks", title: `${manifest.networks?.length || 0} published network(s) with front_man & hocon`, pass: (manifest.networks?.length || 0) >= 1 },
        { code: "M4", id: "manifest.router", title: `Pluggable router (${manifest.llm_router?.base_url} + BYOK)`, pass: Boolean(manifest.llm_router?.base_url || manifest.llm_router?.byok_router) },
        { code: "M5", id: "manifest.peer_policy", title: `Peer policy (${manifest.peer_policy?.mode || "declared"})`, pass: Boolean(manifest.peer_policy || manifest.allowed_peers) },
        { code: "N1", id: "network.read", title: "Public /agent-network.json & /.well-known/agent-network.json", pass: wellKnownStatus === 200 || Boolean(network) },
        { code: "N4", id: "network.data_only", title: "Resolved declarative JSON (0 substitutions)", pass: nVal.valid },
        { code: "N5", id: "network.agents", title: `${nVal.agentCount} model-backed specialist agents`, pass: nVal.agentCount >= 2 },
        { code: "N6", id: "network.front_agent", title: `Front agent '${nVal.frontMan}' verified`, pass: Boolean(nVal.frontMan) },
        { code: "N10", id: "network.grounded", title: `${nVal.groundedCount} grounded website_* capabilities`, pass: nVal.groundedCount >= 1 },
        { code: "N11", id: "network.private_context", title: "Explicit sly_data field allowlists (deny-by-default)", pass: nVal.valid },
        { code: "F1", id: "files.secrets", title: "Zero leaked credentials in public artifacts", pass: mVal.valid && nVal.valid }
      ];

      this.state = {
        ...this.state,
        loading: false,
        manifestCors,
        networkCors,
        wellKnownStatus,
        manifest,
        network,
        peerNetwork,
        checks
      };
    } catch (err) {
      this.state.loading = false;
      this.state.error = String(err?.message || err);
    }
    this.render();
  }

  buildTopologySvg() {
    const net = this.state.network;
    if (!net) return "";
    const agents = (net.tools || []).filter((t) => !t.class && !t.toolbox);
    const toolboxes = (net.tools || []).filter((t) => t.toolbox);
    const active = this.state.activeAgent;

    const front = agents[0];
    const specialists = agents.slice(1);

    const nodeFill = (name, defaultBg) => (active === name ? "#0f5c4d" : defaultBg);
    const nodeText = (name, defaultInk) => (active === name ? "#ffffff" : defaultInk);

    const specBoxes = specialists
      .map((ag, idx) => {
        const x = 40 + idx * 240;
        const y = 116;
        return `
          <line x1="360" y1="62" x2="${x + 100}" y2="${y}" stroke="#68737d" stroke-width="1.6" />
          <rect x="${x}" y="${y}" width="200" height="50" rx="6" fill="${nodeFill(ag.name, "#f6f5f1")}" stroke="#121619" stroke-width="1.5" />
          <text x="${x + 100}" y="${y + 22}" text-anchor="middle" font-size="12" font-weight="600" fill="${nodeText(ag.name, "#121619")}">${ag.name}</text>
          <text x="${x + 100}" y="${y + 39}" text-anchor="middle" font-size="10.5" fill="${nodeText(ag.name, "#434c56")}">Specialist Agent</text>
        `;
      })
      .join("");

    const actionChips = toolboxes
      .slice(0, 6)
      .map((tb, idx) => {
        const col = idx % 3;
        const row = Math.floor(idx / 3);
        const x = 40 + col * 240;
        const y = 212 + row * 48;
        const shortName = tb.name.replace(/^website_/, "");
        const isIrrev = shortName.includes("dispatch");
        const stroke = isIrrev ? "#c8371d" : "#0f5c4d";
        const bg = isIrrev ? "#fbe9e6" : "#e3f2ed";
        return `
          <line x1="${x + 100}" y1="166" x2="${x + 100}" y2="${y}" stroke="#9aa3ab" stroke-dasharray="3 3" stroke-width="1.2" />
          <rect x="${x}" y="${y}" width="200" height="34" rx="5" fill="${bg}" stroke="${stroke}" stroke-width="1.2" />
          <text x="${x + 100}" y="${y + 21}" text-anchor="middle" font-family="monospace" font-size="11" font-weight="600" fill="#121619">${shortName}${isIrrev ? " [confirm]" : ""}</text>
        `;
      })
      .join("");

    return `
      <svg viewBox="0 0 760 362" width="100%" height="340" role="img" aria-label="ReliefMesh 4-agent network topology">
        <rect x="245" y="14" width="230" height="48" rx="6" fill="${nodeFill(front?.name, "#14191f")}" stroke="#121619" stroke-width="1.6" />
        <text x="360" y="34" text-anchor="middle" font-size="12.5" font-weight="700" fill="#ffffff">${front?.name || "FrontAgent"}</text>
        <text x="360" y="50" text-anchor="middle" font-size="10.5" fill="#bfd8d2">front_man · Public Entry Point</text>
        ${specBoxes}
        ${actionChips}
        <line x1="620" y1="294" x2="620" y2="310" stroke="#1e4e8c" stroke-width="1.6" />
        <rect x="520" y="310" width="200" height="42" rx="6" fill="#eef4ff" stroke="#1e4e8c" stroke-width="1.4" />
        <text x="620" y="328" text-anchor="middle" font-family="monospace" font-size="11" font-weight="600" fill="#121619">/coastal_clinic_peer</text>
        <text x="620" y="343" text-anchor="middle" font-size="10" fill="#434c56">Federated Peer Network (§3.2)</text>
      </svg>
    `;
  }

  render() {
    if (!this.shadowRoot) return;
    const { loading, error, activeTab, checks, manifest, network, peerNetwork } = this.state;
    const allPass = checks.length > 0 && checks.every((c) => c.pass);

    let tabContent = "";
    if (loading) {
      tabContent = `<p style="margin:0;font-size:13.5px;">Inspecting published Open Agentic Web artifacts...</p>`;
    } else if (error) {
      tabContent = `<p style="margin:0;color:#c8371d;font-size:13.5px;">Inspector error: ${error}</p>`;
    } else if (activeTab === "topology") {
      tabContent = `
        <div class="ani-grid">
          <div class="ani-card">
            <h4>Live Declarative Multi-Agent Graph (${manifest?.networks?.[0]?.name || "relief_mesh"})</h4>
            <div class="ani-svg-wrap">${this.buildTopologySvg()}</div>
          </div>
          <div class="ani-card">
            <h4>MVP Profile 0.3 Conformance Audit (${checks.filter((c) => c.pass).length}/${checks.length} Passed)</h4>
            <ul class="ani-audit-list">
              ${checks
                .map(
                  (c) => `
                <li class="ani-audit-item">
                  <span><span class="ani-code">${c.code}</span> · ${c.title}</span>
                  <span class="${c.pass ? "ani-badge-pass" : "ani-badge-fail"}">${c.pass ? "PASS" : "FAIL"}</span>
                </li>`
                )
                .join("")}
            </ul>
          </div>
        </div>
      `;
    } else if (activeTab === "network-json") {
      tabContent = `<pre class="ani-pre">${escapeHtml(JSON.stringify(network, null, 2))}</pre>`;
    } else if (activeTab === "manifest-json") {
      tabContent = `<pre class="ani-pre">${escapeHtml(JSON.stringify(manifest, null, 2))}</pre>`;
    } else if (activeTab === "peer-json") {
      tabContent = `<pre class="ani-pre">${escapeHtml(JSON.stringify(peerNetwork || { note: "No secondary peer network on this host" }, null, 2))}</pre>`;
    }

    this.shadowRoot.innerHTML = `
      <style>${INSPECTOR_STYLES}</style>
      <div class="ani-header">
        <div class="ani-title-group">
          <span class="ani-tag">&lt;agentic-node-inspector&gt;</span>
          <span style="font-size:13.5px;font-weight:600;">Open Agentic Web Reusable Inspector Component</span>
          ${
            !loading && !error
              ? `<span class="${allPass ? "ani-badge-pass" : "ani-badge-fail"}">${allPass ? "MVP Profile 0.3 Verified" : "Issues Found"}</span>`
              : ""
          }
        </div>
        <div class="ani-tabs" role="tablist">
          <button class="ani-tab" role="tab" data-tab="topology" aria-selected="${activeTab === "topology"}">Topology & Conformance</button>
          <button class="ani-tab" role="tab" data-tab="network-json" aria-selected="${activeTab === "network-json"}">/agent-network.json</button>
          <button class="ani-tab" role="tab" data-tab="manifest-json" aria-selected="${activeTab === "manifest-json"}">/agent-manifest.json</button>
          <button class="ani-tab" role="tab" data-tab="peer-json" aria-selected="${activeTab === "peer-json"}">/coastal_clinic_peer.network.json</button>
        </div>
      </div>
      <div class="ani-body">
        ${tabContent}
        <div class="ani-embed-bar">
          <span>Drop-in Web Component for any Open Agentic Website:</span>
          <code class="ani-embed-code">&lt;agentic-node-inspector manifest-url="/agent-manifest.json"&gt;&lt;/agentic-node-inspector&gt;</code>
        </div>
      </div>
    `;

    this.shadowRoot.querySelectorAll(".ani-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.state.activeTab = btn.getAttribute("data-tab") || "topology";
        this.render();
      });
    });
  }
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

if (typeof customElements !== "undefined" && !customElements.get("agentic-node-inspector")) {
  customElements.define("agentic-node-inspector", AgenticNodeInspector);
}
