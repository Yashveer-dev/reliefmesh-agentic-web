# Devpost Submission Package — The Open Agentic Web Challenge

Ready-to-paste fields for `https://cognizant-agenticweb.devpost.com/` (Cognizant AI Lab + MIT Media Lab NANDA + Mozilla Otari + AWS · Due Jan 11, 2027).

---

## 1. Basic Details

- **Project Title:** ReliefMesh — Open Agentic Disaster & Clinical Supply Web
- **Tagline / Elevator Pitch (under 200 chars):** Browser-executed 4-agent humanitarian & clinical supply network on Open Agentic Web MVP 0.3—matching blood & cold-chain stock, verifying flood corridors, and federating across hospital websites.
- **Themes Selected:**
  - `Machine Learning/AI`
  - `Web`
  - `Social Good`
- **Built With Tags:** `javascript`, `typescript`, `vite`, `html5`, `css3`, `json-schema`, `web-components`, `neuro-san`, `mozilla-otari`, `gemini`, `openai`, `anthropic`, `webllm`, `nanda`
- **Open-Source License:** MIT (`LICENSE`)

---

## 2. Video & Media Assets

- **Walkthrough Video File:** `OpenAgenticWeb_Browser_Walkthrough_100s.mp4` (`100.00s` exact, `1920x1080`, `30 fps`, silent base ready for live human narration via `VOICEOVER-SCRIPT-100S.md` — strictly `< 2 minutes` and zero AI-generated voice).
- **Gallery Screenshots (`1920x1080` PNG):**
  1. `screenshots/01-live-4agent-dispatch-workbench.png` — Live 4-agent clinical supply workbench mutating DOM depot stock and verifying flood-safe corridors.
  2. `screenshots/02-agentic-node-inspector-and-spec.png` — Reusable `<agentic-node-inspector>` Web Component rendering live multi-agent SVG DAG and 12/12 MVP Profile 0.3 conformance audit.
  3. `screenshots/03-pluggable-llm-byok-configuration.png` — Pluggable inference & BYOK router configuration modal supporting Mozilla Otari, Gemini, OpenAI, Anthropic, OpenRouter, and WebLLM/Local Ollama.
  4. `screenshots/04-cross-site-federation-and-rpc-lab.png` — Cross-site `fetch-and-run-locally` peer federation with `sly_data` firewall + inbound `window.postMessage` JSON-RPC 2.0 caller lab.

---

## 3. Full Devpost Story (Copy & Paste Markdown)

### Inspiration
When cyclones, floods, or mass-casualty emergencies strike, regional trauma wards, NGO shelters, and blood banks publish critical updates across separate, siloed websites. A field coordinator looking for 18 units of O-Negative blood or 45 cold-chain insulin vials has to manually cross-check hospital portals, verify which bridges aren't submerged, and phone neighboring clinics for mutual-aid surplus. Meanwhile, today's AI agents are locked inside closed proprietary platforms that require centralized server backends and force site operators to subsidize every inference call.

We built **ReliefMesh** to prove how the **Open Agentic Web** solves both problems at once: any clinic, relief depot, or shelter can publish a declarative JSON agent network alongside ordinary static HTML, let visitors run coordinated multi-agent logistics directly in their own browser with their own choice of LLM (or zero-key local execution), and safely compose across partner hospital websites without surrendering credentials or private responder context.

### What it does
**ReliefMesh** is an open-source, 100% browser-executed disaster and clinical supply coordination website conforming to the **Worldwide Agentic Web Minimum Viable Specification (MVP Profile 0.3)**:

1. **Public Declarative 4-Agent Network (`/agent-manifest.json`, `/agent-network.json`, `/.well-known/agent-network.json`)**:
   - **`TriageIntakeAgent` (`front_man`)**: Parses emergency clinical requests, assigns P1–P3 urgency, reads live page state, orchestrates specialist agents, stages reversible allocation plans, and proposes human-confirmed convoy releases.
   - **`InventoryMatcherAgent`**: Searches live clinical SKUs (O-Negative RBC, IV Trauma Kits, Cold-Chain Insulin Glargine, Solar Water Filters, Neonatal Ventilator Circuits), checks 2°C–8°C thermal constraints and lot expiration windows, places reversible stock holds that update the live DOM table immediately, and calculates shortfalls.
   - **`RouteVerifierAgent`**: Evaluates live flood-gauge telemetry, bridge load status, and travel ETA against 90-minute active cold-chain limits—automatically rejecting flooded Corridor `C-2` (4.1m Riverfront Truss Bridge crest) in favor of verified open corridors (`C-1` Highland Ridge or `C-3` Eastern Causeway).
   - **`CrossSiteFederationAgent`**: Loads federated partner hospital networks (such as St. Jude Coastal Trauma Annex at `/coastal_clinic_peer` or any external HTTPS Open Agentic Web site) via **fetch-and-run-locally** to cover clinical shortfalls.
2. **Instant Zero-Key Browser Execution + Pluggable BYOK Inference (`/runtime.js`)**:
   - Works out of the box with **zero API keys** via a deterministic browser reasoning engine so judges and responders can test every multi-agent workflow immediately.
   - Offers a one-click **Configure LLM / BYOK** modal supporting **Mozilla Otari** (`https://api.otari.ai/api/v1` · `alibaba/qwen3.8-flash`), **Google Gemini**, **OpenAI**, **Anthropic Claude** (direct browser access), **OpenRouter**, and local **WebLLM / Ollama** endpoints—with strict Tenet 3 credential isolation so visitor keys never touch URLs, traces, prompts, or peer sites.
3. **Runtime-Owned Human Confirmation & `sly_data` Private-Context Firewall**:
   - Irreversible operations (`dispatch_relief_convoy`) trigger a browser-owned `<dialog>` confirmation modal showing exact destination, corridor, ETA, and lot allocations; declining cancels execution cleanly.
   - Cross-site peer composition enforces a **Visitor Origin Consent Gate** before contact and filters `sly_data` on explicit field allowlists (`incident_clearance_code` allowed downstream; `responder_session_secret` blocked by default).
4. **Reusable `<agentic-node-inspector>` Web Component & Cross-Site JSON-RPC Lab**:
   - Any Open Agentic Website builder can drop `<agentic-node-inspector manifest-url="/agent-manifest.json"></agentic-node-inspector>` onto their page to render a live SVG multi-agent topology DAG, run a 12-rule MVP Profile 0.3 conformance audit, and inspect published JSON artifacts.
   - Includes a live **Cross-Site Peer Simulator & Caller Lab** demonstrating both outbound `fetch-and-run-locally` peer execution and inbound cross-origin `window.postMessage` JSON-RPC 2.0 WebAgent calls (`agentic.discover`, `agentic.queryInventory`, `agentic.invokeNetwork`).

### How we built it
- **Specification-First Engineering**: Designed strictly around Cognizant AI Lab's `worldwide_agentic_web_mvp_spec.md` (MVP Profile 0.3) and Neuro SAN's declarative JSON data model (`agent-manifest.json`, resolved `/agent-network.json`, `/.well-known/agent-network.json`, `links.json`, `.well-known/nsdeploy.json`, `.well-known/agent-card.json`, and `/bridge/action-bridge.html`).
- **Self-Contained Browser Runtime (`public/runtime.js`)**: Implemented in clean, dependency-free browser ES Modules handling manifest/graph validation, JSON Schema action validation, OpenAI-compatible SSE + JSON + native Anthropic Messages wire translation, cycle/depth/budget enforcement, `sly_data` boundary redaction, and `postMessage` JSON-RPC 2.0 hosting.
- **Shared DOM & Agent State (`public/relief-store.js` + `public/site-actions.js`)**: Manual UI buttons and `website_*` agent tools call the exact same underlying humanitarian store methods, keeping manual usability and multi-agent automation 100% synchronized.
- **Reusable Web Component (`public/agentic-node-inspector.js`)**: Built as a zero-dependency Custom Element with an open Shadow DOM (`attachShadow({ mode: "open" })`) for maximum ecosystem portability and automated conformance compatibility.
- **Automated Verification (`Vitest` + `JSDOM` + Headless Browser E2E)**: Built 10 automated test suites verifying positive and negative MVP schema rules, CORS headers, 4-agent DOM mutations, irreversible dialog gating, BYOK non-disclosure across origins, cycle stopping, and full browser E2E execution.

### Challenges we ran into
- **Strict Trust Boundaries During Browser-Local Peer Execution**: Under MVP Profile 0.3 §3.2, loading a peer site means fetching its untrusted declarative agent instructions and executing them inside the caller's browser without ever letting the peer override the caller's LLM router, exhaust token budgets, or access private responder context. We solved this by binding peer sessions strictly to the caller's `LlmRouterClient`, pausing deadline clocks only during human consent dialogs, enforcing per-peer and total hop budgets, and filtering `sly_data` through explicit `to_downstream` / `to_upstream` / `from_downstream` field lists.
- **Dual-Mode Wire Compatibility Across Browser LLM Gateways**: Supporting zero-key deterministic evaluation alongside Mozilla Otari, Gemini, OpenAI, Anthropic's `/v1/messages` tool-use schema, and local Ollama/WebLLM required normalizing both streamed SSE `delta.tool_calls` chunks and non-streamed JSON tool-call payloads into one deterministic execution loop.

### Accomplishments that we're proud of
- **Zero-Backend, Zero-Cost Hosting with Real Multi-Agent Coordination**: Achieving genuine 4-agent + federated-peer orchestration, live DOM mutations, and human-in-the-loop safety gates in a static bundle that deploys in one click to any CDN or static host.
- **Shipping `<agentic-node-inspector>` for the Community**: Contributing a drop-in Custom Element that any team building on the Open Agentic Web can embed to inspect and audit their own `agent-manifest.json` and `.json` agent networks.
- **100% Automated Conformance & E2E Test Pass Rate**: Every spec rule—from CORS headers and secret scanning to negative cycle rejection and irreversible confirmation refusal—is verified automatically via `npm test`.

### What we learned
- Declarative JSON agent graphs (`agent-manifest.json` + resolved Neuro SAN `.json`) are remarkably powerful as a web primitive: just as HTML and CORS turned isolated documents into a hyperlinked web, browser-executed declarative networks turn isolated web apps into composable multi-site workflows without requiring a central broker or server-side agent host.
- Putting confirmation ownership in the browser runtime (`effect: "irreversible"`) rather than trusting prompt instructions is essential for high-stakes domains like clinical supply dispatch.

### What's next for ReliefMesh
- Registering ReliefMesh and regional clinic depot templates in the **MIT Media Lab NANDA Index** (`nandaindex.org`) for decentralized agent authenticity verification.
- Adding offline-first Service Worker caching + WebGPU **WebLLM** quantized clinical triage models so disaster field coordinators can run the entire 4-agent network over intermittent satellite links.
- Expanding cross-site authenticated MCP adapters for live hospital HL7 FHIR inventory feeds and automated PR contribution to `cognizant-ai-labs/agentic-web/docs/agentic_websites.md`.
