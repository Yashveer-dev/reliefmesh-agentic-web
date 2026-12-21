(function(){const f=document.createElement("link").relList;if(f&&f.supports&&f.supports("modulepreload"))return;for(const i of document.querySelectorAll('link[rel="modulepreload"]'))l(i);new MutationObserver(i=>{for(const c of i)if(c.type==="childList")for(const m of c.addedNodes)m.tagName==="LINK"&&m.rel==="modulepreload"&&l(m)}).observe(document,{childList:!0,subtree:!0});function d(i){const c={};return i.integrity&&(c.integrity=i.integrity),i.referrerPolicy&&(c.referrerPolicy=i.referrerPolicy),i.crossOrigin==="use-credentials"?c.credentials="include":i.crossOrigin==="anonymous"?c.credentials="omit":c.credentials="same-origin",c}function l(i){if(i.ep)return;i.ep=!0;const c=d(i);fetch(i.href,c)}})();function r(u){return String(u||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")}function ge(u){const f=r(u).split(`
`),d=[];let l=!1;for(const i of f){const c=i.trim();if(!c){l&&(d.push("</ul>"),l=!1);continue}const m=c.replace(/\*\*([^*]+)\*\*/g,"<strong>$1</strong>").replace(/`([^`]+)`/g,"<code>$1</code>");m.startsWith("### ")?(l&&(d.push("</ul>"),l=!1),d.push(`<h4>${m.slice(4)}</h4>`)):m.startsWith("- ")?(l||(d.push("<ul>"),l=!0),d.push(`<li>${m.slice(2)}</li>`)):(l&&(d.push("</ul>"),l=!1),d.push(`<p style="margin:0 0 6px 0;">${m}</p>`))}return l&&d.push("</ul>"),d.join("")}function he(u){const f=u.find(i=>i.id==="C-1"),d=u.find(i=>i.id==="C-2"),l=u.find(i=>i.id==="C-3");return`
    <svg viewBox="0 0 680 148" width="100%" height="142" role="img" aria-label="Tactical Humanitarian Corridor Telemetry Map">
      <!-- Depot Node -->
      <rect x="16" y="50" width="132" height="48" rx="6" fill="#14191f" />
      <text x="82" y="71" text-anchor="middle" font-size="11.5" font-weight="700" fill="#ffffff">RM-CENTRAL-01</text>
      <text x="82" y="86" text-anchor="middle" font-size="10" fill="#9bcbbd">Central Clinical Depot</text>

      <!-- C-1 Highland Ridge (OPEN) -->
      <path d="M 148 60 C 260 18, 390 18, 512 34" fill="none" stroke="#0f5c4d" stroke-width="3" />
      <rect x="255" y="8" width="174" height="22" rx="4" fill="#e3f2ed" stroke="#0f5c4d" stroke-width="1" />
      <text x="342" y="23" text-anchor="middle" font-family="monospace" font-size="10.5" font-weight="700" fill="#0f5c4d">
        C-1 Highland · ${f?.etaMinutes??38}m OPEN
      </text>

      <!-- C-2 Riverfront Bridge (FLOODED_CLOSED) -->
      <path d="M 148 74 L 512 74" fill="none" stroke="#c8371d" stroke-width="2.6" stroke-dasharray="6 5" />
      <rect x="246" y="63" width="192" height="22" rx="4" fill="#fbe9e6" stroke="#c8371d" stroke-width="1" />
      <text x="342" y="78" text-anchor="middle" font-family="monospace" font-size="10.5" font-weight="700" fill="#c8371d">
        C-2 Riverfront · ${d?.floodGaugeMeters??4.1}m FLOODED
      </text>

      <!-- C-3 Eastern Causeway (ADVISORY_OPEN) -->
      <path d="M 148 88 C 260 130, 390 130, 512 114" fill="none" stroke="#8c5200" stroke-width="2.6" />
      <rect x="242" y="116" width="200" height="22" rx="4" fill="#fdf2df" stroke="#8c5200" stroke-width="1" />
      <text x="342" y="131" text-anchor="middle" font-family="monospace" font-size="10.5" font-weight="700" fill="#8c5200">
        C-3 Causeway · ${l?.etaMinutes??54}m COLD-SAFE
      </text>

      <!-- Destination Sectors -->
      <rect x="512" y="14" width="152" height="40" rx="5" fill="#ffffff" stroke="#121619" stroke-width="1.3" />
      <text x="588" y="31" text-anchor="middle" font-size="11" font-weight="700" fill="#121619">Trauma Ward 4 / Neo 2</text>
      <text x="588" y="45" text-anchor="middle" font-size="9.5" fill="#3e4750">Northern Medical Sector</text>

      <rect x="512" y="94" width="152" height="40" rx="5" fill="#ffffff" stroke="#1b4b82" stroke-width="1.3" />
      <text x="588" y="111" text-anchor="middle" font-size="11" font-weight="700" fill="#121619">Coastal Shelter B</text>
      <text x="588" y="125" text-anchor="middle" font-size="9.5" fill="#1b4b82">+ St. Jude Peer Depot</text>
    </svg>
  `}async function ve(){const u=new URL("./",window.location.href).href.replace(/\/$/,""),f=`${u}/runtime.js`,d=`${u}/relief-store.js`,l=`${u}/site-actions.js`,i=`${u}/agentic-node-inspector.js`,[c,m,J]=await Promise.all([import(f),import(d),import(l),import(i)]),g=m.getReliefStore(),R=document.querySelector("#inventory-tbody"),W=document.querySelector("#corridor-svg-container"),G=document.querySelector("#corridor-list"),Y=document.querySelector("#requests-list"),Z=document.querySelector("#convoys-list"),Q=document.querySelector("#kpi-open-corridors"),X=document.querySelector("#kpi-active-convoys"),k=document.querySelector("#agent-messages"),ee=document.querySelector("#agent-chat-form"),h=document.querySelector("#agent-prompt-input"),$=document.querySelector("#agent-send-btn"),E=document.querySelector("#trace-log-list"),te=document.querySelector("#trace-count-badge"),ne=document.querySelector("#router-status-label"),oe=document.querySelector("#router-status-dot"),re=document.querySelector("#composer-mode-note"),v=document.querySelector("#confirm-action-dialog"),se=document.querySelector("#confirm-dialog-details"),ie=document.querySelector("#confirm-dialog-raw"),I=document.querySelector("#confirm-approve-btn"),P=document.querySelector("#confirm-decline-btn"),S=document.querySelector("#consent-peer-dialog"),ce=document.querySelector("#consent-dialog-details"),T=document.querySelector("#consent-allow-btn"),N=document.querySelector("#consent-always-btn"),_=document.querySelector("#consent-decline-btn"),B=document.querySelector("#live-node-inspector"),ae=e=>{const o=g.checkConvoyDispatch(e.arguments);if(!o.ok)throw new Error(o.reason);const n=o.preview,s=[["Destination",n.destination],["Verified Corridor",`${n.corridorId} · ${n.corridorName}`],["Vehicle & ETA",`${n.vehicleClass} (${n.etaMinutes} min ETA)`],["Clinical Priority",n.priority],["Payload Allocation",n.itemsSummary],["Peer Mutual Aid",n.peerMutualAidSummary]];return se.innerHTML=s.map(([p,t])=>`<dt>${r(p)}</dt><dd>${r(t)}</dd>`).join(""),ie.textContent=`${e.action} on ${e.origin} (${e.effect})
${JSON.stringify(e.arguments,null,2)}`,new Promise(p=>{const t=y=>{I.onclick=null,P.onclick=null,v.oncancel=null,v.open&&v.close(),p(y)};I.onclick=()=>t(!0),P.onclick=()=>t(!1),v.oncancel=()=>t(!1),v.showModal()})},le=e=>{const o=[["Peer Network",e.peerLabel],["Destination Origin",e.peerOrigin],["Artifact URL",e.networkUrl],["Request Preview",e.requestPreview],["sly_data Allowed",e.forwardedSlyKeys.join(", ")||"none"],["sly_data Blocked",e.blockedSlyKeys.join(", ")||"none"],["BYOK API Key","NEVER SENT TO PEER (§4)"]];return ce.innerHTML=o.map(([n,s])=>`<dt>${r(n)}</dt><dd>${r(s)}</dd>`).join(""),new Promise(n=>{const s=p=>{T.onclick=null,N.onclick=null,_.onclick=null,S.oncancel=null,S.open&&S.close(),n(p)};T.onclick=()=>s("allow"),N.onclick=()=>s("always"),_.onclick=()=>s("decline"),S.oncancel=()=>s("decline"),S.showModal()})},a=new c.AgenticWebRuntime({originUrl:u,onActionConfirm:ae,onConsent:le});J.registerActions(a.actions),window.__RELIEFMESH_RUNTIME__=a;let H=0;a.trace.subscribe(e=>{H+=1,te.textContent=`${H} spans`,e.kind==="agent"&&e.phase==="start"&&typeof e.agent=="string"&&B?.highlightAgent?.(e.agent);const o=document.createElement("div");o.className="trace-row";const n=e.kind?`${e.kind} (${e.phase})`:`${e.id} (${e.phase})`,s=e.agent||e.tool||e.network||e.router||e.resultPreview||e.error||(e.keys?`sly_data keys: ${e.keys.join(",")}`:"");for(o.innerHTML=`<span class="trace-kind">${r(String(n))}</span><span class="trace-meta">${r(String(s).slice(0,95))}</span>`,E.prepend(o);E.children.length>45;)E.lastElementChild?.remove()});const U=e=>{const o=new Set(e.mutatedSkus||[]);R.innerHTML=e.inventory.map(t=>`
        <tr class="${o.has(t.sku)?"row-mutated":""}">
          <td>
            <span class="sku-code">${r(t.sku)}</span>
            <span class="item-title">${r(t.name)}</span>
          </td>
          <td>
            <span>${r(t.storageBand)}</span>
            <span class="lot-sub">${r(t.lotNumber)} · ${t.expiresInDays}d shelf</span>
          </td>
          <td class="num-cell">${t.availableUnits}</td>
          <td class="num-cell">${t.heldUnits}</td>
          <td>
            <button type="button" class="btn btn-small btn-ghost manual-hold-btn" data-sku="${r(t.sku)}">
              Hold 2
            </button>
          </td>
        </tr>
      `).join(""),R.querySelectorAll(".manual-hold-btn").forEach(t=>{t.addEventListener("click",()=>{const y=t.dataset.sku||"BLD-ONEG-01";g.reserveStockHold({sku:y,quantity:2,facility:"Manual Dispatcher Hold"})})}),W.innerHTML=he(e.corridors),G.innerHTML=e.corridors.map(t=>{const y=t.status==="OPEN"?"badge-open":t.status==="FLOODED_CLOSED"?"badge-closed":"badge-advisory";return`
          <div class="corridor-tile">
            <div class="corridor-tile-head">
              <span>${r(t.id)}</span>
              <span class="badge ${y}">${r(t.status)}</span>
            </div>
            <div style="font-weight:600;margin-bottom:4px;">${r(t.name)}</div>
            <div style="color:var(--ink-muted);">
              Flood: ${t.floodGaugeMeters}m · ${t.etaMinutes?`ETA ${t.etaMinutes}m`:"Impassable"}
            </div>
          </div>
        `}).join(""),Y.innerHTML=e.activeRequests.map(t=>{const y=t.status==="DISPATCHED"?"badge-open":t.status==="STAGED_READY"?"badge-advisory":"badge-closed";return`
          <li class="compact-item">
            <div class="compact-top">
              <span>${r(t.id)} · ${r(t.facility)}</span>
              <span class="badge ${y}">${r(t.status)}</span>
            </div>
            <div>${r(t.requestedSummary)}</div>
            <div style="color:var(--ink-muted);margin-top:3px;">${r(t.priority)} · ${t.patientsAffected} patients</div>
          </li>
        `}).join("");const n=e.stagedPlans.map(t=>`
        <li class="compact-item">
          <div class="compact-top">
            <span>${r(t.planId)} → ${r(t.facility)}</span>
            <span class="badge badge-advisory">STAGED (${r(t.corridorId)})</span>
          </div>
          <div>${r(t.itemsSummary)}</div>
          <div style="color:var(--ink-muted);margin-top:3px;">Peer: ${r(t.peerSupplementSummary)}</div>
        </li>
      `),s=e.dispatchedConvoys.map(t=>`
        <li class="compact-item">
          <div class="compact-top">
            <span>${r(t.convoyId)} → ${r(t.destination)}</span>
            <span class="badge badge-open">ACTIVE (${r(t.corridorId)})</span>
          </div>
          <div>${r(t.itemsSummary)}</div>
          <div style="color:var(--ink-muted);margin-top:3px;">ETA ${t.etaMinutes} min · Dispatched ${r(t.dispatchedAt)}</div>
        </li>
      `);Z.innerHTML=[...n,...s].join("");const p=e.corridors.filter(t=>t.status!=="FLOODED_CLOSED").length;Q.textContent=`${p} / ${e.corridors.length}`,X.textContent=String(e.dispatchedConvoys.length)};g.subscribe(U),U(g.getState());const C=()=>{const e=a.llmConfig,o=e.baseUrl==="browser://mock",n=c.PROVIDER_PRESETS[e.providerId];oe.className=o?"status-square":"status-square byok",ne.textContent=o?"Zero-Key Browser Engine":`${n?.label.split(" ")[0]||e.providerId} · ${e.model}`,re.textContent=o?"Zero-Key Deterministic Browser Engine active · Instant execution without API key":`BYOK Router active: ${e.baseUrl} (${e.model})`};C();const b=(e,o,n)=>{const s=document.createElement("div");return s.className=`msg-bubble ${e==="user"?"msg-user":"msg-agent"}`,s.innerHTML=`
      <div class="msg-role">${r(o)}</div>
      <div class="msg-body">${e==="user"?`<p style="margin:0;">${r(n)}</p>`:ge(n)}</div>
    `,k.appendChild(s),k.scrollTop=k.scrollHeight,s};await a.loadTopNetwork(),b("agent","TriageIntakeAgent · relief_mesh (Ready)","ReliefMesh 4-agent browser runtime initialized from `/agent-manifest.json` and `/agent-network.json`. Select any emergency scenario above or type a clinical supply request to run `TriageIntakeAgent`, `InventoryMatcherAgent`, `RouteVerifierAgent`, and `CrossSiteFederationAgent` directly in your browser.");const x=async e=>{const o=e.trim();if(o){b("user","Field Coordinator",o),h.value="",$.disabled=!0,$.textContent="Running 4 Agents...";try{const n=await a.runTurn(o);b("agent",`TriageIntakeAgent (${n.agentCalls} agent hop${n.agentCalls===1?"":"s"}${n.remoteCalls?` · ${n.remoteCalls} peer hop`:""})`,n.text)}catch(n){b("agent","Runtime Notice",`Execution error: ${n?.message||String(n)}`)}finally{$.disabled=!1,$.textContent="Run Agent Network",B?.highlightAgent?.("")}}};ee.addEventListener("submit",e=>{e.preventDefault(),x(h.value)}),h.addEventListener("keydown",e=>{e.key==="Enter"&&!e.shiftKey&&!e.isComposing&&(e.preventDefault(),x(h.value))}),document.querySelectorAll(".preset-chip").forEach(e=>{e.addEventListener("click",()=>{const o=e.dataset.prompt||"";h.value=o,x(o)})}),document.querySelector("#clear-chat-btn")?.addEventListener("click",()=>{a.resetConversation(),k.innerHTML="",b("agent","TriageIntakeAgent · New Session","Conversation history cleared. Live depot state remains active.")}),document.querySelector("#reset-state-btn")?.addEventListener("click",()=>{g.reset()});const w=document.querySelector("#manual-request-form");document.querySelector("#toggle-new-req-btn")?.addEventListener("click",()=>{w.hidden=!w.hidden}),w.addEventListener("submit",e=>{e.preventDefault();const o=document.querySelector("#req-facility-input").value,n=document.querySelector("#req-priority-select").value,s=document.querySelector("#req-summary-input").value;g.submitManualTriageRequest({facility:o,priority:n,requestedSummary:s}).ok&&(w.reset(),w.hidden=!0)});const j=document.querySelectorAll(".nav-tab"),de={operations:document.querySelector("#panel-operations"),inspector:document.querySelector("#panel-inspector"),federation:document.querySelector("#panel-federation")};j.forEach(e=>{e.addEventListener("click",()=>{const o=e.dataset.panel||"operations";j.forEach(n=>n.setAttribute("aria-selected",String(n===e))),Object.entries(de).forEach(([n,s])=>{s.hidden=n!==o})})});const L=document.querySelector("#llm-modal"),q=document.querySelector("#llm-provider-select"),D=document.querySelector("#llm-baseurl-input"),A=document.querySelector("#llm-model-input"),F=document.querySelector("#llm-apikey-input"),K=()=>{const e=a.llmConfig;c.PROVIDER_PRESETS[e.providerId]&&(q.value=e.providerId),D.value=e.baseUrl,A.value=e.model,F.value=e.apiKey};document.querySelector("#open-llm-modal-btn")?.addEventListener("click",()=>{K(),L.showModal()}),document.querySelector("#close-llm-modal-btn")?.addEventListener("click",()=>{L.close()}),q.addEventListener("change",()=>{const e=c.PROVIDER_PRESETS[q.value];e&&(D.value=e.baseUrl,A.value=e.defaultModel)}),document.querySelector("#llm-config-form")?.addEventListener("submit",e=>{e.preventDefault(),a.configureLlm({providerId:q.value,baseUrl:D.value,model:A.value,apiKey:F.value,persist:!0}),C(),L.close()}),document.querySelector("#clear-byok-btn")?.addEventListener("click",()=>{a.clearLlmCredentials(),K(),C()});const z=document.querySelector("#peer-url-input"),ue=document.querySelector("#peer-query-input"),me=document.querySelector("#force-consent-checkbox"),O=document.querySelector("#outbound-peer-output"),M=document.querySelector("#run-outbound-peer-btn");M.addEventListener("click",async()=>{M.disabled=!0,O.textContent="Resolving peer manifest and verifying origin policy + visitor consent...";try{const e=a.topNetwork.tools.find(s=>s.name==="CrossSiteFederationAgent"),o={...a.slyData},n=await a.invokePeerNetwork({ref:z.value.trim(),label:"Federated Peer Clinical Network",requestText:ue.value.trim(),callerSpec:e,callerManifest:a.manifest,callerBaseOrigin:a.originUrl,slyData:o,requireConsentEvenSameOrigin:me.checked});O.textContent=JSON.stringify({protocol:"worldwide-agentic-web-mvp/0.3 (§3.2 fetch-and-run-locally)",peerNetworkRef:z.value.trim(),executedInCallerBrowser:!0,callerRouterUsed:a.llmConfig.baseUrl,byokKeySentToPeer:!1,slyDataForwardedToPeer:c.filterSlyData(o,e?.allow?.to_downstream?.sly_data),slyDataAcceptedFromPeer:c.filterSlyData(o,e?.allow?.from_downstream?.sly_data),peerAgentResponse:n},null,2)}catch(e){O.textContent=`Peer invocation stopped: ${e?.message||String(e)}`}finally{M.disabled=!1}});const V=document.querySelector("#inbound-rpc-output"),pe=document.querySelector("#rpc-method-select"),fe=document.querySelector("#rpc-request-textarea"),ye=document.querySelector("#send-inbound-rpc-btn");c.attachWebAgentRpcHost(a),ye.addEventListener("click",()=>{const e=`rpc_${Date.now()}`,o=pe.value,n=o==="agentic.discover"?{}:o==="agentic.queryInventory"?{query:"O-Negative",coldChainOnly:!0}:{request:fe.value.trim(),sly_data:{incident_clearance_code:"ICC-EXT-EOC-77",untrusted_external_token:"DROPPED-BY-RELIEFMESH-ALLOWLIST"}},s={jsonrpc:"2.0",id:e,method:o,params:n};V.textContent=`>>> Sending postMessage JSON-RPC 2.0 Request:
${JSON.stringify(s,null,2)}

Awaiting WebAgent host response...`;const p=t=>{t.data?.jsonrpc==="2.0"&&t.data?.id===e&&(t.data?.result!==void 0||t.data?.error!==void 0)&&(window.removeEventListener("message",p),V.textContent=`<<< Inbound JSON-RPC 2.0 Response (from ReliefMesh WebAgent Host):
${JSON.stringify(t.data,null,2)}

>>> Outbound Request Envelope (from simulated external agentic site):
${JSON.stringify(s,null,2)}`)};window.addEventListener("message",p),window.postMessage(s,window.location.origin)})}ve();
//# sourceMappingURL=index-C1VYYFEK.js.map
