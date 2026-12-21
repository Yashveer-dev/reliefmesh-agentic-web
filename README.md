# ReliefMesh — Open Agentic Disaster & Clinical Supply Coordination Web

[![License: MIT](https://img.shields.io/badge/License-MIT-0f5c4d.svg)](./LICENSE)
[![Spec: Worldwide Agentic Web MVP 0.3](https://img.shields.io/badge/Agentic_Web-MVP_Profile_0.3-14191f.svg)](https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md)
[![Runtime: Pure Browser ES Modules](https://img.shields.io/badge/Execution-100%25_In--Browser-c8371d.svg)](./public/runtime.js)

**ReliefMesh** is an open-source, browser-executed multi-agent clinical and disaster supply coordination website built for **The Open Agentic Web Challenge** (Cognizant AI Lab · MIT Media Lab NANDA · Mozilla Otari · AWS).

During floods, earthquakes, and mass-casualty surges, regional clinics and NGO shelters run on disconnected websites that cannot coordinate critical medical inventory (O-Negative packed red blood cells, 2°C–8°C cold-chain insulin, surgical trauma kits, neonatal ventilator circuits) or verify which transit bridges are passable. **ReliefMesh** turns a standard static web deployment into an interoperable **Open Agentic Website**:

- **Declarative Multi-Agent JSON Graph (`/agent-network.json` & `/.well-known/agent-network.json`)**: Publishes a resolved Neuro SAN 4-agent network (`TriageIntakeAgent`, `InventoryMatcherAgent`, `RouteVerifierAgent`, `CrossSiteFederationAgent`) plus a federated peer clinical depot network (`coastal_clinic_peer`) indexed by `/agent-manifest.json` with CORS (`Access-Control-Allow-Origin: *`).
- **100% Browser-Executed Runtime (`/runtime.js`)**: Runs the entire multi-agent delegation loop, JSON Schema tool validation, and cross-site peer loading directly in the visitor's browser with **zero backend agent servers**.
- **Instant Zero-Key Mode + Multi-Provider BYOK Inference**: Works immediately out of the box with a deterministic browser reasoning engine (so judges and emergency responders need **zero API keys** to test), and upgrades seamlessly to **Mozilla Otari** (`alibaba/qwen3.8-flash`), **Google Gemini**, **OpenAI**, **Anthropic Claude**, **OpenRouter**, or local **WebLLM / Ollama** endpoints.
- **Reusable `<agentic-node-inspector>` Web Component**: A zero-dependency Custom Element (`/agentic-node-inspector.js`) that any developer in the Open Agentic Web ecosystem can drop into their site to visualize multi-agent topology and run a 12-point MVP Profile 0.3 conformance self-audit live.

---

## Screenshots

| Live 4-Agent Dispatch Workbench | Reusable `<agentic-node-inspector>` Component |
| --- | --- |
| ![Live Dispatch Workbench](./screenshots/01-live-4agent-dispatch-workbench.png) | ![Agentic Node Inspector](./screenshots/02-agentic-node-inspector-and-spec.png) |

| Pluggable LLM & BYOK Router Modal | Cross-Site Federation & JSON-RPC 2.0 Lab |
| --- | --- |
| ![BYOK LLM Configuration](./screenshots/03-pluggable-llm-byok-configuration.png) | ![Cross-Site Federation Lab](./screenshots/04-cross-site-federation-and-rpc-lab.png) |

---

## Conformance to Worldwide Agentic Web MVP Profile 0.3

| MVP Profile 0.3 Tenet / Section | ReliefMesh Implementation | Artifact / Source |
| --- | --- | --- |
| **Tenet 1: Common Multi-Agent Representation (§2)** | Resolved Neuro SAN declarative JSON with `metadata`, `llm_config`, `max_steps`, `link_labels`, `tools` (4 LLM agents + 6 `website_*` toolboxes), JSON Schema parameters, and zero `${...}` unresolved substitutions. | [`public/agent-network.json`](./public/agent-network.json), [`public/.well-known/agent-network.json`](./public/.well-known/agent-network.json) |
| **Public Site Manifest & CORS (§3.3)** | Lists `relief_mesh` (`front_man: "TriageIntakeAgent"`) and `coastal_clinic_peer` (`front_man: "CoastalClinicDepotAgent"`), `llm_router`, `allowed_peers`, `peer_policy`, and `actions.agentTools`, served with `Access-Control-Allow-Origin: *`. | [`public/agent-manifest.json`](./public/agent-manifest.json), [`vercel.json`](./vercel.json) |
| **Tenet 2: Browser Execution & Grounded Actions (§3.1)** | Validates manifests and graphs before execution; exposes 6 live DOM-grounded site actions (`read`, `write`, `irreversible`); enforces **runtime-owned `<dialog>` human confirmation** before `dispatch_relief_convoy` and reports thrown errors as `status: "unknown"` without unsafe retries. | [`public/runtime.js`](./public/runtime.js), [`public/site-actions.js`](./public/site-actions.js) |
| **Peer Network Composition (§3.2)** | Implements **fetch-and-run-locally**: checks `peer_policy`, prompts visitor on the **Origin Consent Card** before cross-origin contact, fetches `<peer>/agent-manifest.json` & `.json` graph with `credentials: "omit"`, stops cycles and over-budget hops, and runs the peer graph on the caller's router. | [`public/runtime.js`](./public/runtime.js), [`public/coastal_clinic_peer.network.json`](./public/coastal_clinic_peer.network.json) |
| **Tenet 3: Pluggable Inference & Key Isolation (§4)** | Supports default Zero-Key Browser Engine (`browser://mock`) + BYOK profiles in origin-scoped `localStorage`. BYOK keys go **exclusively** in HTTP headers to the visitor's chosen LLM router—never into URLs, prompts, traces, tool args, or peer requests. | [`public/runtime.js`](./public/runtime.js) |
| **Private Context (`sly_data`) Firewall (§2.1, §5)** | Deny-by-default across boundaries. `CrossSiteFederationAgent` explicitly forwards only `["incident_clearance_code"]` and accepts only `["mutual_aid_transfer_token"]`; `responder_session_secret` is blocked and trace logs redact all `sly_data` values. | [`public/agent-network.json`](./public/agent-network.json), [`public/runtime.js`](./public/runtime.js) |

---

## Multi-Agent Network Architecture

1. **`TriageIntakeAgent` (`front_man`)**: Public entry point. Reads live field triage queue and depot state (`website_get_relief_state`), assigns P1–P3 clinical urgency, delegates stock matching and corridor verification, triggers peer federation on local shortfalls, stages reversible allocation plans (`website_stage_allocation_plan`), and proposes human-confirmed convoy releases (`website_dispatch_relief_convoy`).
2. **`InventoryMatcherAgent`**: Searches clinical SKUs (`website_query_depot_inventory`), verifies 2°C–8°C cold-chain requirements and lot shelf-life, places reversible stock holds (`website_reserve_stock_hold`) that mutate the visible DOM table immediately, and computes exact shortfall quantities.
3. **`RouteVerifierAgent`**: Evaluates flood gauges, bridge structural status, vehicle classes, and travel ETA against 90-minute active cold-chain thermal limits (`website_verify_corridor_route`), automatically excluding flooded Corridor `C-2` (Riverfront Truss Bridge, 4.1m flood crest).
4. **`CrossSiteFederationAgent`**: Queries federated Open Agentic Web partner hospital depots (such as St. Jude Coastal Trauma Annex at `/coastal_clinic_peer` or any external HTTPS peer URL) via browser-local execution to source mutual-aid surplus stock without exposing responder credentials or LLM API keys.

---

## Reusable `<agentic-node-inspector>` Web Component

Any developer building an Open Agentic Website can embed our standalone zero-dependency inspector in two lines of HTML:

```html
<script type="module" src="https://your-site.example/agentic-node-inspector.js"></script>
<agentic-node-inspector manifest-url="/agent-manifest.json"></agentic-node-inspector>
```

It mounts an accessible `mode: "open"` Shadow DOM panel displaying:
- Live interactive SVG DAG of `front_man`, specialist agents, `website_*` tools (color-coded by `read` / `write` / `irreversible`), and federated peer links.
- 12-rule MVP Profile 0.3 conformance audit (`M1–M5`, `N1`, `N4–N6`, `N10–N11`, `F1`).
- Built-in JSON artifact inspector for `/agent-network.json` and `/agent-manifest.json`.

---

## Cross-Origin `postMessage` JSON-RPC 2.0 WebAgent Endpoint

External agentic websites and browser frames can discover and invoke ReliefMesh via standard `window.postMessage` JSON-RPC 2.0:

```javascript
window.postMessage(
  {
    jsonrpc: "2.0",
    id: "req-101",
    method: "agentic.invokeNetwork", // or "agentic.discover" | "agentic.queryInventory"
    params: {
      request: "Need 12 units O-Negative RBC and verified flood-safe route to District Trauma Ward 4.",
      sly_data: { incident_clearance_code: "ICC-EOC-2027" }
    }
  },
  "https://your-reliefmesh-host.example"
);
```

---

## Quickstart, Testing & One-Click Static Deployment

### Requirements
- Node.js 20+ (tested on Node.js 22 / 26)

### Install & Run Locally (with CORS headers on all public agent artifacts)
```bash
npm install
npm run build
npm run preview
# Open http://127.0.0.1:4173
```

For hot-reload development:
```bash
npm run dev
```

### Run Automated Conformance, Runtime & Browser E2E Tests
```bash
npm test
```
Runs 10 automated test suites covering:
- Byte-for-byte parity across `/agent-network.json`, `/.well-known/agent-network.json`, and `/relief_mesh.network.json`
- Positive & negative MVP Profile 0.3 manifest/network validation (`M1–M5`, `N1–N11`, `F1`)
- CORS header verification (`Access-Control-Allow-Origin: *`)
- 4-agent Zero-Key execution, live depot stock holds, and flooded corridor rejection
- Cross-site peer federation, visitor consent gate before contact, BYOK key non-disclosure, cycle stopping, and `sly_data` allowlist filtering
- Runtime-owned human confirmation gate on `irreversible` convoy dispatches
- `window.postMessage` JSON-RPC 2.0 WebAgent discovery & invocation
- Full Headless Microsoft Edge E2E DOM verification on the production `dist/` bundle

### One-Click Static Deployment (Vercel / GitHub Pages / Netlify / Cloudflare Pages)
`npm run build` outputs a pure static `dist/` folder with zero server-side runtime dependencies. [`vercel.json`](./vercel.json) pre-configures `Access-Control-Allow-Origin: *` headers on `/agent-manifest.json`, `/agent-network.json`, `/.well-known/*`, `/coastal_clinic_peer.network.json`, `/links.json`, `/runtime.js`, and `/bridge/*` so external agentic websites can discover and compose ReliefMesh immediately.

---

## License

Released under the [MIT License](./LICENSE).
