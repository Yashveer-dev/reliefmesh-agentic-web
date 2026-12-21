import "./styles.css";
import type { RuntimeModule, StoreModule, ActionsModule, TraceEvent } from "./types.ts";

function escapeHtml(text: string): string {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function renderSimpleMarkdown(md: string): string {
  const lines = escapeHtml(md).split("\n");
  const html: string[] = [];
  let inList = false;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      if (inList) {
        html.push("</ul>");
        inList = false;
      }
      continue;
    }
    const formatted = line.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/`([^`]+)`/g, "<code>$1</code>");
    if (formatted.startsWith("### ")) {
      if (inList) {
        html.push("</ul>");
        inList = false;
      }
      html.push(`<h4>${formatted.slice(4)}</h4>`);
    } else if (formatted.startsWith("- ")) {
      if (!inList) {
        html.push("<ul>");
        inList = true;
      }
      html.push(`<li>${formatted.slice(2)}</li>`);
    } else {
      if (inList) {
        html.push("</ul>");
        inList = false;
      }
      html.push(`<p style="margin:0 0 6px 0;">${formatted}</p>`);
    }
  }
  if (inList) html.push("</ul>");
  return html.join("");
}

function renderCorridorMapSvg(corridors: Array<any>): string {
  const c1 = corridors.find((c) => c.id === "C-1");
  const c2 = corridors.find((c) => c.id === "C-2");
  const c3 = corridors.find((c) => c.id === "C-3");

  return `
    <svg viewBox="0 0 680 148" width="100%" height="142" role="img" aria-label="Tactical Humanitarian Corridor Telemetry Map">
      <!-- Depot Node -->
      <rect x="16" y="50" width="132" height="48" rx="6" fill="#14191f" />
      <text x="82" y="71" text-anchor="middle" font-size="11.5" font-weight="700" fill="#ffffff">RM-CENTRAL-01</text>
      <text x="82" y="86" text-anchor="middle" font-size="10" fill="#9bcbbd">Central Clinical Depot</text>

      <!-- C-1 Highland Ridge (OPEN) -->
      <path d="M 148 60 C 260 18, 390 18, 512 34" fill="none" stroke="#0f5c4d" stroke-width="3" />
      <rect x="255" y="8" width="174" height="22" rx="4" fill="#e3f2ed" stroke="#0f5c4d" stroke-width="1" />
      <text x="342" y="23" text-anchor="middle" font-family="monospace" font-size="10.5" font-weight="700" fill="#0f5c4d">
        C-1 Highland · ${c1?.etaMinutes ?? 38}m OPEN
      </text>

      <!-- C-2 Riverfront Bridge (FLOODED_CLOSED) -->
      <path d="M 148 74 L 512 74" fill="none" stroke="#c8371d" stroke-width="2.6" stroke-dasharray="6 5" />
      <rect x="246" y="63" width="192" height="22" rx="4" fill="#fbe9e6" stroke="#c8371d" stroke-width="1" />
      <text x="342" y="78" text-anchor="middle" font-family="monospace" font-size="10.5" font-weight="700" fill="#c8371d">
        C-2 Riverfront · ${c2?.floodGaugeMeters ?? 4.1}m FLOODED
      </text>

      <!-- C-3 Eastern Causeway (ADVISORY_OPEN) -->
      <path d="M 148 88 C 260 130, 390 130, 512 114" fill="none" stroke="#8c5200" stroke-width="2.6" />
      <rect x="242" y="116" width="200" height="22" rx="4" fill="#fdf2df" stroke="#8c5200" stroke-width="1" />
      <text x="342" y="131" text-anchor="middle" font-family="monospace" font-size="10.5" font-weight="700" fill="#8c5200">
        C-3 Causeway · ${c3?.etaMinutes ?? 54}m COLD-SAFE
      </text>

      <!-- Destination Sectors -->
      <rect x="512" y="14" width="152" height="40" rx="5" fill="#ffffff" stroke="#121619" stroke-width="1.3" />
      <text x="588" y="31" text-anchor="middle" font-size="11" font-weight="700" fill="#121619">Trauma Ward 4 / Neo 2</text>
      <text x="588" y="45" text-anchor="middle" font-size="9.5" fill="#3e4750">Northern Medical Sector</text>

      <rect x="512" y="94" width="152" height="40" rx="5" fill="#ffffff" stroke="#1b4b82" stroke-width="1.3" />
      <text x="588" y="111" text-anchor="middle" font-size="11" font-weight="700" fill="#121619">Coastal Shelter B</text>
      <text x="588" y="125" text-anchor="middle" font-size="9.5" fill="#1b4b82">+ St. Jude Peer Depot</text>
    </svg>
  `;
}

async function bootstrapApp() {
  const baseUrl = new URL("./", window.location.href).href.replace(/\/$/, "");
  const runtimeUrl = `${baseUrl}/runtime.js`;
  const storeUrl = `${baseUrl}/relief-store.js`;
  const actionsUrl = `${baseUrl}/site-actions.js`;
  const inspectorUrl = `${baseUrl}/agentic-node-inspector.js`;

  const [runtimeMod, storeMod, actionsMod] = (await Promise.all([
    import(/* @vite-ignore */ runtimeUrl),
    import(/* @vite-ignore */ storeUrl),
    import(/* @vite-ignore */ actionsUrl),
    import(/* @vite-ignore */ inspectorUrl)
  ])) as [RuntimeModule, StoreModule, ActionsModule, unknown];

  const store = storeMod.getReliefStore();

  // DOM References
  const inventoryTbody = document.querySelector<HTMLTableSectionElement>("#inventory-tbody")!;
  const corridorSvgBox = document.querySelector<HTMLDivElement>("#corridor-svg-container")!;
  const corridorList = document.querySelector<HTMLDivElement>("#corridor-list")!;
  const requestsList = document.querySelector<HTMLUListElement>("#requests-list")!;
  const convoysList = document.querySelector<HTMLUListElement>("#convoys-list")!;
  const kpiOpenCorridors = document.querySelector<HTMLElement>("#kpi-open-corridors")!;
  const kpiActiveConvoys = document.querySelector<HTMLElement>("#kpi-active-convoys")!;

  const messagesEl = document.querySelector<HTMLDivElement>("#agent-messages")!;
  const chatForm = document.querySelector<HTMLFormElement>("#agent-chat-form")!;
  const promptInput = document.querySelector<HTMLTextAreaElement>("#agent-prompt-input")!;
  const sendBtn = document.querySelector<HTMLButtonElement>("#agent-send-btn")!;
  const traceLogEl = document.querySelector<HTMLDivElement>("#trace-log-list")!;
  const traceCountBadge = document.querySelector<HTMLElement>("#trace-count-badge")!;

  const routerStatusLabel = document.querySelector<HTMLElement>("#router-status-label")!;
  const routerStatusDot = document.querySelector<HTMLElement>("#router-status-dot")!;
  const composerModeNote = document.querySelector<HTMLElement>("#composer-mode-note")!;

  const confirmDialog = document.querySelector<HTMLDialogElement>("#confirm-action-dialog")!;
  const confirmDetails = document.querySelector<HTMLDListElement>("#confirm-dialog-details")!;
  const confirmRaw = document.querySelector<HTMLPreElement>("#confirm-dialog-raw")!;
  const confirmApproveBtn = document.querySelector<HTMLButtonElement>("#confirm-approve-btn")!;
  const confirmDeclineBtn = document.querySelector<HTMLButtonElement>("#confirm-decline-btn")!;

  const consentDialog = document.querySelector<HTMLDialogElement>("#consent-peer-dialog")!;
  const consentDetails = document.querySelector<HTMLDListElement>("#consent-dialog-details")!;
  const consentAllowBtn = document.querySelector<HTMLButtonElement>("#consent-allow-btn")!;
  const consentAlwaysBtn = document.querySelector<HTMLButtonElement>("#consent-always-btn")!;
  const consentDeclineBtn = document.querySelector<HTMLButtonElement>("#consent-decline-btn")!;

  const inspectorEl = document.querySelector<any>("#live-node-inspector");

  // Runtime-owned Confirmation Modal Handler (§3.1, §5)
  const handleIrreversibleConfirm = (proposal: {
    action: string;
    origin: string;
    effect: string;
    arguments: Record<string, unknown>;
  }): Promise<boolean> => {
    const check = store.checkConvoyDispatch(proposal.arguments);
    if (!check.ok) {
      throw new Error(check.reason);
    }
    const p = check.preview;
    const rows: Array<[string, string]> = [
      ["Destination", p.destination],
      ["Verified Corridor", `${p.corridorId} · ${p.corridorName}`],
      ["Vehicle & ETA", `${p.vehicleClass} (${p.etaMinutes} min ETA)`],
      ["Clinical Priority", p.priority],
      ["Payload Allocation", p.itemsSummary],
      ["Peer Mutual Aid", p.peerMutualAidSummary]
    ];
    confirmDetails.innerHTML = rows
      .map(([dt, dd]) => `<dt>${escapeHtml(dt)}</dt><dd>${escapeHtml(dd)}</dd>`)
      .join("");
    confirmRaw.textContent = `${proposal.action} on ${proposal.origin} (${proposal.effect})\n${JSON.stringify(
      proposal.arguments,
      null,
      2
    )}`;

    return new Promise<boolean>((resolve) => {
      const finish = (approved: boolean) => {
        confirmApproveBtn.onclick = null;
        confirmDeclineBtn.onclick = null;
        confirmDialog.oncancel = null;
        if (confirmDialog.open) confirmDialog.close();
        resolve(approved);
      };
      confirmApproveBtn.onclick = () => finish(true);
      confirmDeclineBtn.onclick = () => finish(false);
      confirmDialog.oncancel = () => finish(false);
      confirmDialog.showModal();
    });
  };

  // Visitor Peer Origin Consent Gate Handler (§3.2, §5)
  const handlePeerConsent = (info: {
    peerLabel: string;
    peerOrigin: string;
    networkUrl: string;
    requestPreview: string;
    forwardedSlyKeys: string[];
    blockedSlyKeys: string[];
  }): Promise<"allow" | "always" | "decline"> => {
    const rows: Array<[string, string]> = [
      ["Peer Network", info.peerLabel],
      ["Destination Origin", info.peerOrigin],
      ["Artifact URL", info.networkUrl],
      ["Request Preview", info.requestPreview],
      ["sly_data Allowed", info.forwardedSlyKeys.join(", ") || "none"],
      ["sly_data Blocked", info.blockedSlyKeys.join(", ") || "none"],
      ["BYOK API Key", "NEVER SENT TO PEER (§4)"]
    ];
    consentDetails.innerHTML = rows
      .map(([dt, dd]) => `<dt>${escapeHtml(dt)}</dt><dd>${escapeHtml(dd)}</dd>`)
      .join("");

    return new Promise((resolve) => {
      const finish = (choice: "allow" | "always" | "decline") => {
        consentAllowBtn.onclick = null;
        consentAlwaysBtn.onclick = null;
        consentDeclineBtn.onclick = null;
        consentDialog.oncancel = null;
        if (consentDialog.open) consentDialog.close();
        resolve(choice);
      };
      consentAllowBtn.onclick = () => finish("allow");
      consentAlwaysBtn.onclick = () => finish("always");
      consentDeclineBtn.onclick = () => finish("decline");
      consentDialog.oncancel = () => finish("decline");
      consentDialog.showModal();
    });
  };

  // Initialize Open Agentic Web Browser Runtime
  const runtime = new runtimeMod.AgenticWebRuntime({
    originUrl: baseUrl,
    onActionConfirm: handleIrreversibleConfirm,
    onConsent: handlePeerConsent
  });
  actionsMod.registerActions(runtime.actions);

  // Expose runtime for browser devtools & automated tests
  (window as any).__RELIEFMESH_RUNTIME__ = runtime;

  // Subscribe to Observable Execution Trace
  let spanCount = 0;
  runtime.trace.subscribe((evt: TraceEvent) => {
    spanCount += 1;
    traceCountBadge.textContent = `${spanCount} spans`;
    if (evt.kind === "agent" && evt.phase === "start" && typeof evt.agent === "string") {
      inspectorEl?.highlightAgent?.(evt.agent);
    }
    const row = document.createElement("div");
    row.className = "trace-row";
    const title = evt.kind ? `${evt.kind} (${evt.phase})` : `${evt.id} (${evt.phase})`;
    const detail =
      evt.agent ||
      evt.tool ||
      evt.network ||
      evt.router ||
      evt.resultPreview ||
      evt.error ||
      (evt.keys ? `sly_data keys: ${(evt.keys as string[]).join(",")}` : "");
    row.innerHTML = `<span class="trace-kind">${escapeHtml(String(title))}</span><span class="trace-meta">${escapeHtml(
      String(detail).slice(0, 95)
    )}</span>`;
    traceLogEl.prepend(row);
    while (traceLogEl.children.length > 45) {
      traceLogEl.lastElementChild?.remove();
    }
  });

  // Render Live DOM State
  const renderLiveDom = (state: any) => {
    const mutatedSet = new Set<string>(state.mutatedSkus || []);

    inventoryTbody.innerHTML = state.inventory
      .map(
        (item: any) => `
        <tr class="${mutatedSet.has(item.sku) ? "row-mutated" : ""}">
          <td>
            <span class="sku-code">${escapeHtml(item.sku)}</span>
            <span class="item-title">${escapeHtml(item.name)}</span>
          </td>
          <td>
            <span>${escapeHtml(item.storageBand)}</span>
            <span class="lot-sub">${escapeHtml(item.lotNumber)} · ${item.expiresInDays}d shelf</span>
          </td>
          <td class="num-cell">${item.availableUnits}</td>
          <td class="num-cell">${item.heldUnits}</td>
          <td>
            <button type="button" class="btn btn-small btn-ghost manual-hold-btn" data-sku="${escapeHtml(item.sku)}">
              Hold 2
            </button>
          </td>
        </tr>
      `
      )
      .join("");

    inventoryTbody.querySelectorAll<HTMLButtonElement>(".manual-hold-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sku = btn.dataset.sku || "BLD-ONEG-01";
        store.reserveStockHold({ sku, quantity: 2, facility: "Manual Dispatcher Hold" });
      });
    });

    corridorSvgBox.innerHTML = renderCorridorMapSvg(state.corridors);
    corridorList.innerHTML = state.corridors
      .map((c: any) => {
        const badgeClass =
          c.status === "OPEN" ? "badge-open" : c.status === "FLOODED_CLOSED" ? "badge-closed" : "badge-advisory";
        return `
          <div class="corridor-tile">
            <div class="corridor-tile-head">
              <span>${escapeHtml(c.id)}</span>
              <span class="badge ${badgeClass}">${escapeHtml(c.status)}</span>
            </div>
            <div style="font-weight:600;margin-bottom:4px;">${escapeHtml(c.name)}</div>
            <div style="color:var(--ink-muted);">
              Flood: ${c.floodGaugeMeters}m · ${c.etaMinutes ? `ETA ${c.etaMinutes}m` : "Impassable"}
            </div>
          </div>
        `;
      })
      .join("");

    requestsList.innerHTML = state.activeRequests
      .map((r: any) => {
        const bClass =
          r.status === "DISPATCHED"
            ? "badge-open"
            : r.status === "STAGED_READY"
            ? "badge-advisory"
            : "badge-closed";
        return `
          <li class="compact-item">
            <div class="compact-top">
              <span>${escapeHtml(r.id)} · ${escapeHtml(r.facility)}</span>
              <span class="badge ${bClass}">${escapeHtml(r.status)}</span>
            </div>
            <div>${escapeHtml(r.requestedSummary)}</div>
            <div style="color:var(--ink-muted);margin-top:3px;">${escapeHtml(r.priority)} · ${r.patientsAffected} patients</div>
          </li>
        `;
      })
      .join("");

    const planItems = state.stagedPlans.map(
      (p: any) => `
        <li class="compact-item">
          <div class="compact-top">
            <span>${escapeHtml(p.planId)} → ${escapeHtml(p.facility)}</span>
            <span class="badge badge-advisory">STAGED (${escapeHtml(p.corridorId)})</span>
          </div>
          <div>${escapeHtml(p.itemsSummary)}</div>
          <div style="color:var(--ink-muted);margin-top:3px;">Peer: ${escapeHtml(p.peerSupplementSummary)}</div>
        </li>
      `
    );

    const convoyItems = state.dispatchedConvoys.map(
      (cv: any) => `
        <li class="compact-item">
          <div class="compact-top">
            <span>${escapeHtml(cv.convoyId)} → ${escapeHtml(cv.destination)}</span>
            <span class="badge badge-open">ACTIVE (${escapeHtml(cv.corridorId)})</span>
          </div>
          <div>${escapeHtml(cv.itemsSummary)}</div>
          <div style="color:var(--ink-muted);margin-top:3px;">ETA ${cv.etaMinutes} min · Dispatched ${escapeHtml(cv.dispatchedAt)}</div>
        </li>
      `
    );

    convoysList.innerHTML = [...planItems, ...convoyItems].join("");

    const openCount = state.corridors.filter((c: any) => c.status !== "FLOODED_CLOSED").length;
    kpiOpenCorridors.textContent = `${openCount} / ${state.corridors.length}`;
    kpiActiveConvoys.textContent = String(state.dispatchedConvoys.length);
  };

  store.subscribe(renderLiveDom);
  renderLiveDom(store.getState());

  // Update Router Indicator UI
  const syncRouterPill = () => {
    const cfg = runtime.llmConfig;
    const isZero = cfg.baseUrl === "browser://mock";
    const preset = runtimeMod.PROVIDER_PRESETS[cfg.providerId];
    routerStatusDot.className = isZero ? "status-square" : "status-square byok";
    routerStatusLabel.textContent = isZero
      ? "Zero-Key Browser Engine"
      : `${preset?.label.split(" ")[0] || cfg.providerId} · ${cfg.model}`;
    composerModeNote.textContent = isZero
      ? "Zero-Key Deterministic Browser Engine active · Instant execution without API key"
      : `BYOK Router active: ${cfg.baseUrl} (${cfg.model})`;
  };
  syncRouterPill();

  // Boot published agent network
  const appendMessage = (role: "user" | "agent", label: string, markdown: string) => {
    const div = document.createElement("div");
    div.className = `msg-bubble ${role === "user" ? "msg-user" : "msg-agent"}`;
    div.innerHTML = `
      <div class="msg-role">${escapeHtml(label)}</div>
      <div class="msg-body">${role === "user" ? `<p style="margin:0;">${escapeHtml(markdown)}</p>` : renderSimpleMarkdown(markdown)}</div>
    `;
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return div;
  };

  await runtime.loadTopNetwork();
  appendMessage(
    "agent",
    "TriageIntakeAgent · relief_mesh (Ready)",
    "ReliefMesh 4-agent browser runtime initialized from `/agent-manifest.json` and `/agent-network.json`. Select any emergency scenario above or type a clinical supply request to run `TriageIntakeAgent`, `InventoryMatcherAgent`, `RouteVerifierAgent`, and `CrossSiteFederationAgent` directly in your browser."
  );

  // Run a user turn
  const executeUserPrompt = async (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    appendMessage("user", "Field Coordinator", clean);
    promptInput.value = "";
    sendBtn.disabled = true;
    sendBtn.textContent = "Running 4 Agents...";

    try {
      const result = await runtime.runTurn(clean);
      appendMessage(
        "agent",
        `TriageIntakeAgent (${result.agentCalls} agent hop${result.agentCalls === 1 ? "" : "s"}${
          result.remoteCalls ? ` · ${result.remoteCalls} peer hop` : ""
        })`,
        result.text
      );
    } catch (err: any) {
      appendMessage("agent", "Runtime Notice", `Execution error: ${err?.message || String(err)}`);
    } finally {
      sendBtn.disabled = false;
      sendBtn.textContent = "Run Agent Network";
      inspectorEl?.highlightAgent?.("");
    }
  };

  chatForm.addEventListener("submit", (e) => {
    e.preventDefault();
    void executeUserPrompt(promptInput.value);
  });

  promptInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      void executeUserPrompt(promptInput.value);
    }
  });

  document.querySelectorAll<HTMLButtonElement>(".preset-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const prompt = chip.dataset.prompt || "";
      promptInput.value = prompt;
      void executeUserPrompt(prompt);
    });
  });

  document.querySelector<HTMLButtonElement>("#clear-chat-btn")?.addEventListener("click", () => {
    runtime.resetConversation();
    messagesEl.innerHTML = "";
    appendMessage(
      "agent",
      "TriageIntakeAgent · New Session",
      "Conversation history cleared. Live depot state remains active."
    );
  });

  document.querySelector<HTMLButtonElement>("#reset-state-btn")?.addEventListener("click", () => {
    store.reset();
  });

  // Manual Field Request Form
  const manualForm = document.querySelector<HTMLFormElement>("#manual-request-form")!;
  document.querySelector<HTMLButtonElement>("#toggle-new-req-btn")?.addEventListener("click", () => {
    manualForm.hidden = !manualForm.hidden;
  });

  manualForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const facility = document.querySelector<HTMLInputElement>("#req-facility-input")!.value;
    const priority = document.querySelector<HTMLSelectElement>("#req-priority-select")!.value;
    const summary = document.querySelector<HTMLInputElement>("#req-summary-input")!.value;
    const res = store.submitManualTriageRequest({ facility, priority, requestedSummary: summary });
    if (res.ok) {
      manualForm.reset();
      manualForm.hidden = true;
    }
  });

  // Workspace Tab Navigation
  const tabs = document.querySelectorAll<HTMLButtonElement>(".nav-tab");
  const panels: Record<string, HTMLElement> = {
    operations: document.querySelector<HTMLElement>("#panel-operations")!,
    inspector: document.querySelector<HTMLElement>("#panel-inspector")!,
    federation: document.querySelector<HTMLElement>("#panel-federation")!
  };

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.panel || "operations";
      tabs.forEach((t) => t.setAttribute("aria-selected", String(t === tab)));
      Object.entries(panels).forEach(([key, el]) => {
        el.hidden = key !== target;
      });
    });
  });

  // Configure LLM / BYOK Modal Wiring
  const llmModal = document.querySelector<HTMLDialogElement>("#llm-modal")!;
  const providerSelect = document.querySelector<HTMLSelectElement>("#llm-provider-select")!;
  const baseUrlInput = document.querySelector<HTMLInputElement>("#llm-baseurl-input")!;
  const modelInput = document.querySelector<HTMLInputElement>("#llm-model-input")!;
  const apiKeyInput = document.querySelector<HTMLInputElement>("#llm-apikey-input")!;

  const populateLlmForm = () => {
    const cfg = runtime.llmConfig;
    if (runtimeMod.PROVIDER_PRESETS[cfg.providerId]) {
      providerSelect.value = cfg.providerId;
    }
    baseUrlInput.value = cfg.baseUrl;
    modelInput.value = cfg.model;
    apiKeyInput.value = cfg.apiKey;
  };

  document.querySelector<HTMLButtonElement>("#open-llm-modal-btn")?.addEventListener("click", () => {
    populateLlmForm();
    llmModal.showModal();
  });

  document.querySelector<HTMLButtonElement>("#close-llm-modal-btn")?.addEventListener("click", () => {
    llmModal.close();
  });

  providerSelect.addEventListener("change", () => {
    const preset = runtimeMod.PROVIDER_PRESETS[providerSelect.value];
    if (preset) {
      baseUrlInput.value = preset.baseUrl;
      modelInput.value = preset.defaultModel;
    }
  });

  document.querySelector<HTMLFormElement>("#llm-config-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    runtime.configureLlm({
      providerId: providerSelect.value,
      baseUrl: baseUrlInput.value,
      model: modelInput.value,
      apiKey: apiKeyInput.value,
      persist: true
    });
    syncRouterPill();
    llmModal.close();
  });

  document.querySelector<HTMLButtonElement>("#clear-byok-btn")?.addEventListener("click", () => {
    runtime.clearLlmCredentials();
    populateLlmForm();
    syncRouterPill();
  });

  // --- Tab 3: Outbound Peer Discovery & Local Execution ---
  const peerUrlInput = document.querySelector<HTMLInputElement>("#peer-url-input")!;
  const peerQueryInput = document.querySelector<HTMLInputElement>("#peer-query-input")!;
  const forceConsentCheck = document.querySelector<HTMLInputElement>("#force-consent-checkbox")!;
  const outboundOutput = document.querySelector<HTMLPreElement>("#outbound-peer-output")!;
  const runOutboundBtn = document.querySelector<HTMLButtonElement>("#run-outbound-peer-btn")!;

  runOutboundBtn.addEventListener("click", async () => {
    runOutboundBtn.disabled = true;
    outboundOutput.textContent = "Resolving peer manifest and verifying origin policy + visitor consent...";
    try {
      const fedSpec = runtime.topNetwork.tools.find((t: any) => t.name === "CrossSiteFederationAgent");
      const slySnapshot = { ...runtime.slyData };
      const answer = await runtime.invokePeerNetwork({
        ref: peerUrlInput.value.trim(),
        label: "Federated Peer Clinical Network",
        requestText: peerQueryInput.value.trim(),
        callerSpec: fedSpec,
        callerManifest: runtime.manifest,
        callerBaseOrigin: runtime.originUrl,
        slyData: slySnapshot,
        requireConsentEvenSameOrigin: forceConsentCheck.checked
      });
      outboundOutput.textContent = JSON.stringify(
        {
          protocol: "worldwide-agentic-web-mvp/0.3 (§3.2 fetch-and-run-locally)",
          peerNetworkRef: peerUrlInput.value.trim(),
          executedInCallerBrowser: true,
          callerRouterUsed: runtime.llmConfig.baseUrl,
          byokKeySentToPeer: false,
          slyDataForwardedToPeer: runtimeMod.filterSlyData(slySnapshot, fedSpec?.allow?.to_downstream?.sly_data),
          slyDataAcceptedFromPeer: runtimeMod.filterSlyData(slySnapshot, fedSpec?.allow?.from_downstream?.sly_data),
          peerAgentResponse: answer
        },
        null,
        2
      );
    } catch (err: any) {
      outboundOutput.textContent = `Peer invocation stopped: ${err?.message || String(err)}`;
    } finally {
      runOutboundBtn.disabled = false;
    }
  });

  // --- Tab 3: Inbound External Site JSON-RPC 2.0 WebAgent Host & Simulator ---
  const inboundOutput = document.querySelector<HTMLPreElement>("#inbound-rpc-output")!;
  const rpcMethodSelect = document.querySelector<HTMLSelectElement>("#rpc-method-select")!;
  const rpcRequestTextarea = document.querySelector<HTMLTextAreaElement>("#rpc-request-textarea")!;
  const sendInboundBtn = document.querySelector<HTMLButtonElement>("#send-inbound-rpc-btn")!;

  runtimeMod.attachWebAgentRpcHost(runtime);

  sendInboundBtn.addEventListener("click", () => {
    const rpcId = `rpc_${Date.now()}`;
    const method = rpcMethodSelect.value;
    const params =
      method === "agentic.discover"
        ? {}
        : method === "agentic.queryInventory"
        ? { query: "O-Negative", coldChainOnly: true }
        : {
            request: rpcRequestTextarea.value.trim(),
            sly_data: {
              incident_clearance_code: "ICC-EXT-EOC-77",
              untrusted_external_token: "DROPPED-BY-RELIEFMESH-ALLOWLIST"
            }
          };

    const envelope = {
      jsonrpc: "2.0",
      id: rpcId,
      method,
      params
    };

    inboundOutput.textContent = `>>> Sending postMessage JSON-RPC 2.0 Request:\n${JSON.stringify(envelope, null, 2)}\n\nAwaiting WebAgent host response...`;

    const onReply = (event: MessageEvent) => {
      if (
        event.data?.jsonrpc === "2.0" &&
        event.data?.id === rpcId &&
        (event.data?.result !== undefined || event.data?.error !== undefined)
      ) {
        window.removeEventListener("message", onReply);
        inboundOutput.textContent =
          `<<< Inbound JSON-RPC 2.0 Response (from ReliefMesh WebAgent Host):\n${JSON.stringify(event.data, null, 2)}\n\n` +
          `>>> Outbound Request Envelope (from simulated external agentic site):\n${JSON.stringify(envelope, null, 2)}`;
      }
    };

    window.addEventListener("message", onReply);
    window.postMessage(envelope, window.location.origin);
  });
}

void bootstrapApp();
