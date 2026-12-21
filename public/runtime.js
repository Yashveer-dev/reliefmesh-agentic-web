// ReliefMesh Open Agentic Web Browser Runtime (MVP Profile 0.3)
// Executes declarative Neuro SAN multi-agent JSON networks directly in the browser with:
// - Full manifest & network graph validation (M1-M5, N1-N11, F1)
// - Pluggable inference: Zero-Key Deterministic Browser Engine + BYOK (Otari, Gemini, OpenAI, Anthropic, OpenRouter, WebLLM/Local)
// - Strict BYOK credential isolation (keys never appear in URLs, prompts, traces, tool args, or peer requests)
// - Grounded website_* site actions with JSON Schema validation & runtime-owned confirmation for irreversible writes
// - Fetch-and-run-locally cross-site peer composition with origin policy, user consent gate, cycle/budget enforcement, and sly_data filtering
// - Cross-origin window.postMessage JSON-RPC 2.0 WebAgent invocation endpoint

const STORAGE_KEY = "reliefmesh_byok_profile_v1";

export const PROVIDER_PRESETS = {
  "zero-key": {
    id: "zero-key",
    label: "Zero-Key Browser Engine (Instant · No API Key)",
    baseUrl: "browser://mock",
    defaultModel: "reliefmesh-deterministic-v1",
    wireFormat: "mock",
    requiresKey: false
  },
  otari: {
    id: "otari",
    label: "Mozilla Otari Gateway (OpenAI-Compatible)",
    baseUrl: "https://api.otari.ai/api/v1",
    defaultModel: "alibaba/qwen3.8-flash",
    wireFormat: "openai",
    requiresKey: true
  },
  gemini: {
    id: "gemini",
    label: "Google Gemini API (OpenAI-Compatible CORS)",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    defaultModel: "gemini-2.5-flash",
    wireFormat: "openai",
    requiresKey: true
  },
  openai: {
    id: "openai",
    label: "OpenAI API",
    baseUrl: "https://api.openai.com/v1",
    defaultModel: "gpt-4o-mini",
    wireFormat: "openai",
    requiresKey: true
  },
  anthropic: {
    id: "anthropic",
    label: "Anthropic Claude API (Direct Browser Access)",
    baseUrl: "https://api.anthropic.com/v1",
    defaultModel: "claude-3-5-haiku-latest",
    wireFormat: "anthropic",
    requiresKey: true
  },
  openrouter: {
    id: "openrouter",
    label: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
    defaultModel: "openai/gpt-4o-mini",
    wireFormat: "openai",
    requiresKey: true
  },
  webllm: {
    id: "webllm",
    label: "WebLLM / Local Ollama Endpoint",
    baseUrl: "http://localhost:11434/v1",
    defaultModel: "qwen2.5:7b-instruct",
    wireFormat: "openai",
    requiresKey: false
  }
};

export function detectProviderFromKey(rawKey = "") {
  const k = String(rawKey || "").trim();
  if (!k) return null;
  if (k.startsWith("otk_v1_eu_")) {
    return { ...PROVIDER_PRESETS.otari, baseUrl: "https://eu.api.otari.ai/api/v1" };
  }
  if (k.startsWith("otk_")) return PROVIDER_PRESETS.otari;
  if (k.startsWith("sk-ant-")) return PROVIDER_PRESETS.anthropic;
  if (k.startsWith("sk-or-")) return PROVIDER_PRESETS.openrouter;
  if (k.startsWith("AIza") || k.startsWith("AQ.")) return PROVIDER_PRESETS.gemini;
  if (k.startsWith("gsk_")) {
    return {
      id: "groq",
      label: "Groq Cloud",
      baseUrl: "https://api.groq.com/openai/v1",
      defaultModel: "llama-3.3-70b-versatile",
      wireFormat: "openai",
      requiresKey: true
    };
  }
  if (k.startsWith("hf_")) {
    return {
      id: "huggingface",
      label: "Hugging Face Router",
      baseUrl: "https://router.huggingface.co/v1",
      defaultModel: "Qwen/Qwen2.5-72B-Instruct",
      wireFormat: "openai",
      requiresKey: true
    };
  }
  if (k.startsWith("sk-")) return PROVIDER_PRESETS.openai;
  return null;
}

export function loadStoredByokProfile() {
  try {
    if (typeof localStorage === "undefined") return null;
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveStoredByokProfile(profile) {
  try {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors in restricted sandboxes
  }
}

export function clearStoredByokProfile() {
  try {
    if (typeof localStorage === "undefined") return;
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}

// --- TraceBus: observable execution without exposing secrets (§5) ------------

export class TraceBus {
  constructor() {
    this.events = [];
    this.subscribers = new Set();
    this.seq = 0;
  }

  subscribe(fn) {
    this.subscribers.add(fn);
    return () => this.subscribers.delete(fn);
  }

  _emit(evt) {
    this.events.push(evt);
    if (this.events.length > 300) this.events.shift();
    for (const fn of this.subscribers) {
      try {
        fn(evt, this.events);
      } catch {
        // Ignore subscriber error
      }
    }
  }

  start(kind, data = {}) {
    const id = `span_${++this.seq}`;
    const evt = { id, kind, phase: "start", ts: Date.now(), ...sanitizeTraceData(data) };
    this._emit(evt);
    return id;
  }

  note(kind, data = {}) {
    const id = `note_${++this.seq}`;
    const evt = { id, kind, phase: "note", ts: Date.now(), ...sanitizeTraceData(data) };
    this._emit(evt);
    return id;
  }

  end(spanId, data = {}) {
    const evt = { id: spanId, phase: "end", ts: Date.now(), ...sanitizeTraceData(data) };
    this._emit(evt);
  }

  fail(spanId, err) {
    const message = String(err?.message || err || "Execution failed");
    const evt = { id: spanId, phase: "error", ts: Date.now(), error: sanitizeSecretPatterns(message) };
    this._emit(evt);
  }

  clear() {
    this.events = [];
  }
}

const SECRET_REGEX = /\b(sk-ant-[A-Za-z0-9_-]{12,}|sk-or-[A-Za-z0-9_-]{12,}|sk-[A-Za-z0-9_-]{16,}|otk_[A-Za-z0-9_-]{12,}|AIza[0-9A-Za-z_-]{20,}|gsk_[A-Za-z0-9_-]{16,}|hf_[A-Za-z0-9_-]{16,})\b/g;

export function sanitizeSecretPatterns(text) {
  return String(text || "").replace(SECRET_REGEX, "[REDACTED_KEY]");
}

function sanitizeTraceData(obj) {
  if (!obj || typeof obj !== "object") return {};
  const clean = {};
  for (const [k, v] of Object.entries(obj)) {
    if (/apikey|api_key|authorization|token|secret/i.test(k) && typeof v === "string" && k !== "streamToken") {
      clean[k] = "<redacted>";
    } else if (typeof v === "string") {
      clean[k] = sanitizeSecretPatterns(v);
    } else {
      clean[k] = v;
    }
  }
  return clean;
}

// --- Private Context (sly_data) Boundary Filtering (§2.1, §3.2, §5) ---------

export function redactSlyData(slyData) {
  if (!slyData || typeof slyData !== "object") return {};
  const out = {};
  for (const key of Object.keys(slyData)) {
    out[key] = "<redacted>";
  }
  return out;
}

export function filterSlyData(slyData, rule) {
  if (!slyData || typeof slyData !== "object" || !rule) return {};
  const entries = [];
  if (Array.isArray(rule)) {
    for (const field of rule) {
      if (typeof field === "string" && field !== "*" && Object.prototype.hasOwnProperty.call(slyData, field)) {
        const val = slyData[field];
        if (val !== undefined && val !== null) entries.push([field, val]);
      }
    }
  } else if (typeof rule === "object") {
    for (const [source, target] of Object.entries(rule)) {
      if (source === "*" || !Object.prototype.hasOwnProperty.call(slyData, source)) continue;
      const val = slyData[source];
      if (val === undefined || val === null) continue;
      if (target === true) entries.push([source, val]);
      else if (typeof target === "string" && target.trim()) entries.push([target.trim(), val]);
    }
  }
  return Object.fromEntries(entries);
}

// --- MVP Profile 0.3 Manifest & Network Graph Validation (§2, §3.1, §3.3) ----

export function isExternalAgentRef(ref) {
  return typeof ref === "string" && (/^https?:\/\//i.test(ref) || ref.startsWith("/"));
}

export function isMcpRef(ref) {
  if (ref && typeof ref === "object" && typeof ref.url === "string") return true;
  if (typeof ref !== "string" || !/^https?:\/\//i.test(ref)) return false;
  const lower = ref.toLowerCase();
  return lower.endsWith("/mcp") || lower.includes("/mcp/") || lower.includes("//mcp.") || lower.includes(".mcp.");
}

export function findFrontMan(config) {
  const tools = Array.isArray(config?.tools) ? config.tools : [];
  for (const entry of tools) {
    if (entry && typeof entry.name === "string" && entry.instructions && !entry.class && !entry.toolbox) {
      return entry.name;
    }
  }
  return tools[0]?.name || null;
}

export function classifyToolRef(config, ref) {
  if (isMcpRef(ref)) return "mcp";
  if (typeof ref !== "string") return "invalid";
  const tools = Array.isArray(config?.tools) ? config.tools : [];
  const names = new Set(tools.map((t) => t?.name).filter(Boolean));
  if (isExternalAgentRef(ref) && !names.has(ref)) return "remote";
  const spec = tools.find((t) => t?.name === ref);
  if (!spec) {
    if (config?.link_slots && Object.prototype.hasOwnProperty.call(config.link_slots, ref)) return "link";
    return "missing";
  }
  if (spec.class) return "coded";
  if (spec.toolbox) return "toolbox";
  return "agent";
}

function scanForUnresolvedOrSecrets(node, path, issues) {
  if (typeof node === "string") {
    if (/\$\{[A-Za-z0-9_.-]+\}/.test(node)) {
      issues.errors.push(`Unresolved HOCON substitution in ${path}: ${node}`);
    }
    if (/^(file:\/\/|[A-Za-z]:\\|\/Users\/|\/home\/)/.test(node)) {
      issues.warnings.push(`Publisher local path detected in ${path}: ${node}`);
    }
    if (SECRET_REGEX.test(node)) {
      issues.errors.push(`Leaked API key pattern detected in public artifact at ${path}`);
    }
    SECRET_REGEX.lastIndex = 0;
    return;
  }
  if (Array.isArray(node)) {
    node.forEach((item, idx) => scanForUnresolvedOrSecrets(item, `${path}[${idx}]`, issues));
    return;
  }
  if (node && typeof node === "object") {
    for (const [k, v] of Object.entries(node)) {
      scanForUnresolvedOrSecrets(v, `${path}.${k}`, issues);
    }
  }
}

function validateSlyRule(rule, where, errors) {
  if (rule === undefined || rule === null || rule === false) return;
  if (rule === true || rule === "*") {
    errors.push(`${where} uses wildcard sly_data (${JSON.stringify(rule)}); explicit field names are required (§2.1, §5).`);
    return;
  }
  if (Array.isArray(rule)) {
    for (const item of rule) {
      if (item === "*") {
        errors.push(`${where} lists "*" in sly_data; name each permitted field explicitly.`);
      } else if (item !== null && typeof item !== "string") {
        errors.push(`${where} contains non-string sly_data entry.`);
      }
    }
    return;
  }
  if (typeof rule === "object") {
    for (const [k, v] of Object.entries(rule)) {
      if (k === "*") errors.push(`${where} uses "*" key in sly_data.`);
      if (v !== true && v !== false && typeof v !== "string") {
        errors.push(`${where}.${k} must be boolean or target field name.`);
      }
    }
    return;
  }
  errors.push(`${where} has invalid sly_data rule format.`);
}

export function validateManifestSpec(manifest) {
  const errors = [];
  const warnings = [];
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) {
    return { valid: false, errors: ["Manifest must be a JSON object (§3.3)."], warnings };
  }
  scanForUnresolvedOrSecrets(manifest, "manifest", { errors, warnings });

  if (!Array.isArray(manifest.networks) || manifest.networks.length === 0) {
    errors.push("Manifest must declare a non-empty 'networks' array (§3.3).");
  } else {
    const seen = new Set();
    manifest.networks.forEach((net, idx) => {
      for (const field of ["name", "front_man", "hocon"]) {
        if (typeof net?.[field] !== "string" || !net[field].trim()) {
          errors.push(`manifest.networks[${idx}] is missing non-empty string '${field}'.`);
        }
      }
      if (net?.name) {
        if (seen.has(net.name)) errors.push(`Duplicate network name '${net.name}' in manifest.`);
        seen.add(net.name);
      }
    });
  }

  const router = manifest.llm_router;
  if (!router || typeof router !== "object") {
    warnings.push("Manifest omits llm_router metadata.");
  } else if (!router.base_url && !router.byok_router) {
    errors.push("manifest.llm_router must declare base_url or byok_router (§4).");
  }

  if (!Array.isArray(manifest.allowed_peers) && !manifest.peer_policy) {
    warnings.push("Manifest omits allowed_peers and peer_policy (§3.3).");
  }

  return { valid: errors.length === 0, errors, warnings };
}

export function validateNetworkSpec(config, manifestEntry = null) {
  const errors = [];
  const warnings = [];
  if (!config || typeof config !== "object" || Array.isArray(config)) {
    return { valid: false, errors: ["Network definition must be a JSON object (§2)."], warnings };
  }
  scanForUnresolvedOrSecrets(config, "network", { errors, warnings });

  const tools = config.tools;
  if (!Array.isArray(tools) || tools.length === 0) {
    errors.push("Network must contain a non-empty 'tools' array (§2.1).");
    return { valid: false, errors, warnings };
  }

  const names = new Set();
  let llmAgentCount = 0;
  let groundedCount = 0;

  for (const entry of tools) {
    if (!entry || typeof entry.name !== "string" || !entry.name.trim()) {
      errors.push("Every entry in network 'tools' must have a non-empty string 'name'.");
      continue;
    }
    if (names.has(entry.name)) {
      errors.push(`Duplicate agent/tool name '${entry.name}' in network.`);
    }
    names.add(entry.name);

    const isAgent = !entry.class && !entry.toolbox;
    if (isAgent) {
      llmAgentCount += 1;
      if (typeof entry.instructions !== "string" || !entry.instructions.trim()) {
        errors.push(`Agent '${entry.name}' is missing 'instructions' (§2.1).`);
      }
      if (!entry.function?.description && !entry.description) {
        warnings.push(`Agent '${entry.name}' omits function.description.`);
      }
    } else if (entry.toolbox && String(entry.toolbox).startsWith("website_")) {
      groundedCount += 1;
    }

    if (entry.allow && typeof entry.allow === "object") {
      validateSlyRule(entry.allow.sly_data, `${entry.name}.allow.sly_data`, errors);
      validateSlyRule(entry.allow.to_downstream?.sly_data, `${entry.name}.allow.to_downstream.sly_data`, errors);
      validateSlyRule(entry.allow.from_downstream?.sly_data, `${entry.name}.allow.from_downstream.sly_data`, errors);
      validateSlyRule(entry.allow.to_upstream?.sly_data, `${entry.name}.allow.to_upstream.sly_data`, errors);
    }

    if (entry.tools !== undefined) {
      if (!Array.isArray(entry.tools)) {
        errors.push(`'${entry.name}.tools' must be an array.`);
      } else {
        for (const ref of entry.tools) {
          const kind = classifyToolRef(config, ref);
          if (kind === "missing" || kind === "invalid") {
            errors.push(`Agent '${entry.name}' references missing or invalid tool '${JSON.stringify(ref)}'.`);
          }
          if (kind === "mcp") groundedCount += 1;
        }
      }
    }
  }

  if (llmAgentCount === 0) {
    errors.push("Network must define at least one model-backed agent, not only tools (§2.1).");
  }

  const frontMan = manifestEntry?.front_man || findFrontMan(config);
  if (!frontMan) {
    errors.push("Network has no valid front agent (§2.1).");
  } else {
    const frontSpec = tools.find((t) => t?.name === frontMan);
    if (!frontSpec) {
      errors.push(`Declared front_man '${frontMan}' does not exist in network tools (§3.1).`);
    } else if (frontSpec.class || frontSpec.toolbox) {
      errors.push(`Declared front_man '${frontMan}' is a tool, not an LLM agent (§2).`);
    }
  }

  if (groundedCount === 0) {
    warnings.push("Network declares no grounded website_* or MCP capabilities in static JSON.");
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    agentCount: llmAgentCount,
    groundedCount,
    frontMan
  };
}

// --- JSON Schema Argument Validation & Grounded Site Action Registry ---------

export function validateJsonSchema(schema, value, path = "args") {
  if (!schema || typeof schema !== "object") return [];
  const errors = [];
  if (schema.type === "object") {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      return [`${path} must be an object.`];
    }
    for (const req of schema.required || []) {
      if (value[req] === undefined || value[req] === null || value[req] === "") {
        errors.push(`${path}.${req} is required.`);
      }
    }
    const props = schema.properties || {};
    if (schema.additionalProperties === false) {
      for (const key of Object.keys(value)) {
        if (!Object.prototype.hasOwnProperty.call(props, key)) {
          errors.push(`${path}.${key} is not an allowed property.`);
        }
      }
    }
    for (const [key, propSchema] of Object.entries(props)) {
      if (value[key] !== undefined) {
        errors.push(...validateJsonSchema(propSchema, value[key], `${path}.${key}`));
      }
    }
    return errors;
  }
  if (schema.type === "string") {
    if (typeof value !== "string") errors.push(`${path} must be a string.`);
    else {
      if (typeof schema.minLength === "number" && value.length < schema.minLength) {
        errors.push(`${path} must be at least ${schema.minLength} characters.`);
      }
      if (typeof schema.maxLength === "number" && value.length > schema.maxLength) {
        errors.push(`${path} exceeds maxLength ${schema.maxLength}.`);
      }
      if (Array.isArray(schema.enum) && !schema.enum.includes(value)) {
        errors.push(`${path} must be one of: ${schema.enum.join(", ")}.`);
      }
    }
  } else if (schema.type === "integer") {
    if (!Number.isInteger(value)) errors.push(`${path} must be an integer.`);
    else {
      if (typeof schema.minimum === "number" && value < schema.minimum) errors.push(`${path} < ${schema.minimum}.`);
      if (typeof schema.maximum === "number" && value > schema.maximum) errors.push(`${path} > ${schema.maximum}.`);
    }
  } else if (schema.type === "number") {
    if (typeof value !== "number" || Number.isNaN(value)) errors.push(`${path} must be a number.`);
  } else if (schema.type === "boolean") {
    if (typeof value !== "boolean") errors.push(`${path} must be a boolean.`);
  }
  return errors;
}

export class ActionRegistry {
  constructor() {
    this.actions = new Map();
    this.onChange = null;
  }

  register(def) {
    if (!def || typeof def.name !== "string" || typeof def.execute !== "function") {
      throw new Error("Invalid site action registration: name and execute are required.");
    }
    const normalized = {
      name: def.name,
      description: def.description || def.name,
      effect: def.effect || "irreversible",
      availability: def.availability || "local-only",
      inputSchema: def.inputSchema || { type: "object", properties: {} },
      slyData: {
        reads: def.slyData?.reads || [],
        writes: def.slyData?.writes || []
      },
      execute: def.execute
    };
    this.actions.set(normalized.name, normalized);
    this.onChange?.();
    return normalized.name;
  }

  get(name) {
    return this.actions.get(name) || null;
  }

  list() {
    return Array.from(this.actions.values());
  }
}

// --- Zero-Key Deterministic Humanitarian Reasoning Engine --------------------

function extractRequestedSkus(text) {
  const lower = String(text || "").toLowerCase();
  const picks = [];
  const numMatch = (pattern, fallback) => {
    const m = lower.match(pattern);
    return m ? Math.max(1, parseInt(m[1], 10)) : fallback;
  };

  if (/o-neg|rbc|blood|packed red/.test(lower)) {
    picks.push({ sku: "BLD-ONEG-01", quantity: numMatch(/(\d+)\s*(?:units?\s*(?:of\s*)?)?(?:o-neg|rbc|blood)/i, 18), query: "O-Negative" });
  }
  if (/trauma|iv|ringer|surgical/.test(lower)) {
    picks.push({ sku: "TRM-LRIV-02", quantity: numMatch(/(\d+)\s*(?:iv|trauma|kits?|lactated)/i, 12), query: "Trauma" });
  }
  if (/insulin|glargine|vial|cold-chain|diabetic/.test(lower)) {
    picks.push({ sku: "BIO-INSG-03", quantity: numMatch(/(\d+)\s*(?:vials?\s*(?:of\s*)?)?(?:insulin|glargine)/i, 45), query: "Insulin" });
  }
  if (/water|solar|filter|filtration|wash/.test(lower)) {
    picks.push({ sku: "WTR-SOLR-04", quantity: numMatch(/(\d+)\s*(?:solar|water|filters?|units?)/i, 10), query: "Water" });
  }
  if (/ventilator|neonatal|respiratory|circuit/.test(lower)) {
    picks.push({ sku: "NEO-VENT-05", quantity: numMatch(/(\d+)\s*(?:portable\s*)?(?:ventilator|neonatal|circuits?|packs?)/i, 8), query: "Ventilator" });
  }
  if (picks.length === 0) {
    picks.push({ sku: "BLD-ONEG-01", quantity: 6, query: "" });
  }
  return picks;
}

function extractDestination(text) {
  const raw = String(text || "");
  if (/coastal shelter b/i.test(raw)) return "Coastal Shelter B";
  if (/district trauma ward 4/i.test(raw)) return "District Trauma Ward 4";
  if (/neonatal field unit 2/i.test(raw)) return "Neonatal Field Unit 2";
  if (/northern triage post/i.test(raw)) return "Northern Triage Post";
  if (/riverbend/i.test(raw)) return "Riverbend Clinic";
  return "District Trauma Ward 4";
}

export function deterministicAgentCompletion({ agentName, messages, tools }) {
  const available = new Set((tools || []).map((t) => t?.function?.name).filter(Boolean));
  const called = new Set(messages.filter((m) => m?.role === "tool" && m.name).map((m) => m.name));
  const toolOutputs = messages.filter((m) => m?.role === "tool");
  const userMsg = [...messages].reverse().find((m) => m?.role === "user");
  const userText = String(userMsg?.content || "");
  const lower = userText.toLowerCase();
  const facility = extractDestination(userText);
  const picks = extractRequestedSkus(userText);
  const needsColdChain = picks.some((p) => p.sku === "BLD-ONEG-01" || p.sku === "BIO-INSG-03") || /cold-chain|blood|insulin/.test(lower);
  const wantsFederation = /peer|coastal|st\.?\s*jude|shortfall|mutual[- ]aid|federat|45\s*vials/i.test(lower);
  const wantsDispatch = /\bdispatch\b|\brelease convoy\b|\bcommit convoy\b|\bsend convoy\b/i.test(lower);
  const onlyRouteCheck = /verify whether corridor|is safe for cold-chain|route status/i.test(lower) && !/need \d+|stage|hold|dispatch/i.test(lower);

  const makeCall = (fnName, argsObj) => ({
    id: `call_${fnName}_${called.size + 1}`,
    type: "function",
    function: { name: fnName, arguments: JSON.stringify(argsObj) }
  });

  if (agentName === "CoastalClinicDepotAgent") {
    if (available.has("website_get_peer_depot_surplus") && !called.has("website_get_peer_depot_surplus")) {
      return { content: "", toolCalls: [makeCall("website_get_peer_depot_surplus", {})], finishReason: "tool_calls", model: "reliefmesh-deterministic-v1" };
    }
    const raw = toolOutputs.find((t) => t.name === "website_get_peer_depot_surplus")?.content || "{}";
    let parsed = {};
    try { parsed = JSON.parse(raw); } catch {}
    const items = (parsed?.result?.surplusItems || parsed?.surplusItems || [])
      .map((i) => `${i.surplusUnits} units ${i.name} (${i.sku}, Lot ${i.lotNumber}, ${i.pickupBay})`)
      .join("; ");
    return {
      content: `St. Jude Coastal Trauma Annex (Peer Depot STJ-COASTAL-02) Mutual-Aid Status: ACTIVE_GREEN. Verified surplus ready: ${items || "40 vials Insulin Glargine (STJ-26-771I), 16 units O-Negative RBC (STJ-26-309B)"}.`,
      toolCalls: [],
      finishReason: "stop",
      model: "reliefmesh-deterministic-v1"
    };
  }

  if (agentName === "InventoryMatcherAgent") {
    if (available.has("website_query_depot_inventory") && !called.has("website_query_depot_inventory")) {
      return {
        content: "",
        toolCalls: [makeCall("website_query_depot_inventory", { query: picks[0].query, coldChainOnly: false })],
        finishReason: "tool_calls",
        model: "reliefmesh-deterministic-v1"
      };
    }
    if (available.has("website_reserve_stock_hold") && !called.has("website_reserve_stock_hold") && !onlyRouteCheck) {
      const holdCalls = picks.slice(0, 2).map((p, idx) => ({
        id: `call_hold_${idx + 1}`,
        type: "function",
        function: {
          name: "website_reserve_stock_hold",
          arguments: JSON.stringify({ sku: p.sku, quantity: p.quantity, facility })
        }
      }));
      return { content: "", toolCalls: holdCalls, finishReason: "tool_calls", model: "reliefmesh-deterministic-v1" };
    }
    const holds = toolOutputs
      .filter((t) => t.name === "website_reserve_stock_hold")
      .map((t) => {
        try { return JSON.parse(t.content)?.result || JSON.parse(t.content); } catch { return null; }
      })
      .filter(Boolean);

    if (holds.length) {
      const summary = holds
        .map((h) =>
          h.ok
            ? `Held ${h.heldQuantity}x ${h.sku} (${h.itemName}, Lot ${h.lotNumber}, Hold ${h.holdId}; remaining ${h.remainingAvailable}${h.shortfallUnits > 0 ? `, SHORTFALL: ${h.shortfallUnits} units` : ""})`
            : `Hold refused: ${h.reason}`
        )
        .join(" | ");
      return { content: `InventoryMatcherAgent Report for ${facility}: ${summary}`, toolCalls: [], finishReason: "stop", model: "reliefmesh-deterministic-v1" };
    }
    return {
      content: `InventoryMatcherAgent catalog scan completed (${toolOutputs.length} read call).`,
      toolCalls: [],
      finishReason: "stop",
      model: "reliefmesh-deterministic-v1"
    };
  }

  if (agentName === "RouteVerifierAgent") {
    if (available.has("website_verify_corridor_route") && !called.has("website_verify_corridor_route")) {
      const pref = /c-2|riverfront/i.test(lower) && onlyRouteCheck ? "C-2" : undefined;
      const args = { destination: facility, requireColdChain: needsColdChain };
      if (pref) args.preferredCorridorId = pref;
      return {
        content: "",
        toolCalls: [makeCall("website_verify_corridor_route", args)],
        finishReason: "tool_calls",
        model: "reliefmesh-deterministic-v1"
      };
    }
    const routeOut = toolOutputs.find((t) => t.name === "website_verify_corridor_route");
    let r = {};
    try { r = JSON.parse(routeOut?.content || "{}")?.result || JSON.parse(routeOut?.content || "{}"); } catch {}
    const rec = r.recommendedCorridor || { id: "C-1", name: "Highland Ridge Medical Corridor", etaMinutes: 38, vehicleClass: "4x4 Cold-Chain Ambulance" };
    return {
      content: `RouteVerifierAgent Report: Recommended ${rec.id} (${rec.name}) — Status OPEN, ETA ${rec.etaMinutes} min via ${rec.vehicleClass} (Cold-chain 90-min compliant: YES). Corridor C-2 (Riverfront Truss Bridge) is FLOODED_CLOSED at 4.1m gauge and excluded.`,
      toolCalls: [],
      finishReason: "stop",
      model: "reliefmesh-deterministic-v1"
    };
  }

  if (agentName === "CrossSiteFederationAgent") {
    const peerTool = [...available].find((n) => n.includes("coastal_clinic_peer"));
    if (peerTool && !called.has(peerTool)) {
      const conciseQuery = `Mutual-aid surplus check for ${picks.map((p) => `${p.quantity}x ${p.sku}`).join(", ")}`.slice(0, 135);
      return {
        content: "",
        toolCalls: [makeCall(peerTool, { request: conciseQuery })],
        finishReason: "tool_calls",
        model: "reliefmesh-deterministic-v1"
      };
    }
    const peerReply = toolOutputs[toolOutputs.length - 1]?.content || "Peer depot surplus verified.";
    return {
      content: `CrossSiteFederationAgent Mutual-Aid Result: ${peerReply}`,
      toolCalls: [],
      finishReason: "stop",
      model: "reliefmesh-deterministic-v1"
    };
  }

  // Default front agent: TriageIntakeAgent (or any custom agent)
  if (available.has("website_get_relief_state") && !called.has("website_get_relief_state")) {
    return {
      content: "",
      toolCalls: [makeCall("website_get_relief_state", {})],
      finishReason: "tool_calls",
      model: "reliefmesh-deterministic-v1"
    };
  }

  const delegations = [];
  if (!onlyRouteCheck && available.has("InventoryMatcherAgent") && !called.has("InventoryMatcherAgent")) {
    delegations.push(makeCall("InventoryMatcherAgent", { request: userText }));
  }
  if (available.has("RouteVerifierAgent") && !called.has("RouteVerifierAgent")) {
    delegations.push(makeCall("RouteVerifierAgent", { request: userText }));
  }
  if (delegations.length > 0) {
    return { content: "", toolCalls: delegations, finishReason: "tool_calls", model: "reliefmesh-deterministic-v1" };
  }

  const invText = toolOutputs.find((t) => t.name === "InventoryMatcherAgent")?.content || "";
  const hasShortfall = /SHORTFALL:\s*[1-9]/i.test(invText);
  if ((wantsFederation || hasShortfall) && available.has("CrossSiteFederationAgent") && !called.has("CrossSiteFederationAgent")) {
    return {
      content: "",
      toolCalls: [
        makeCall("CrossSiteFederationAgent", {
          request: `Check mutual-aid surplus for ${picks.map((p) => p.sku).join(", ")} shortfall`
        })
      ],
      finishReason: "tool_calls",
      model: "reliefmesh-deterministic-v1"
    };
  }

  const corridorId = /coastal shelter b|st\.?\s*jude|harbor/i.test(facility) ? "C-3" : "C-1";
  const priority = needsColdChain ? "P1_COLD_CHAIN" : "P1_CRITICAL";
  const peerText = toolOutputs.find((t) => t.name === "CrossSiteFederationAgent")?.content || "";
  const itemsSummary = picks.map((p) => `${p.quantity}x ${p.sku}`).join(" + ");

  if (!onlyRouteCheck && available.has("website_stage_allocation_plan") && !called.has("website_stage_allocation_plan")) {
    return {
      content: "",
      toolCalls: [
        makeCall("website_stage_allocation_plan", {
          facility,
          priority,
          corridorId,
          itemsSummary,
          peerSupplementSummary: peerText ? "St. Jude Coastal Trauma Annex mutual-aid surplus verified" : "Local depot stock sufficient"
        })
      ],
      finishReason: "tool_calls",
      model: "reliefmesh-deterministic-v1"
    };
  }

  if (wantsDispatch && available.has("website_dispatch_relief_convoy") && !called.has("website_dispatch_relief_convoy")) {
    return {
      content: "",
      toolCalls: [
        makeCall("website_dispatch_relief_convoy", {
          destination: facility,
          corridorId,
          priority,
          itemsSummary,
          peerMutualAidSummary: peerText ? "Supplemented via St. Jude Coastal Annex" : "Local depot stock"
        })
      ],
      finishReason: "tool_calls",
      model: "reliefmesh-deterministic-v1"
    };
  }

  // Fallback for generic agents with another website_* tool
  if (toolOutputs.length === 0) {
    const firstTool = [...available][0];
    if (firstTool) {
      return { content: "", toolCalls: [makeCall(firstTool, {})], finishReason: "tool_calls", model: "reliefmesh-deterministic-v1" };
    }
  }

  const routeText = toolOutputs.find((t) => t.name === "RouteVerifierAgent")?.content || "";
  const stageOut = toolOutputs.find((t) => t.name === "website_stage_allocation_plan")?.content || "";
  const dispatchOut = toolOutputs.find((t) => t.name === "website_dispatch_relief_convoy")?.content || "";

  let stageCode = "";
  try { stageCode = JSON.parse(stageOut)?.result?.stagedPlan?.planId || ""; } catch {}

  let dispatchLine = "";
  if (dispatchOut) {
    try {
      const d = JSON.parse(dispatchOut);
      if (d.status === "cancelled") {
        dispatchLine = `\n- **Convoy Dispatch:** Operator declined browser confirmation dialog — allocation remains safely staged with zero irreversible release.`;
      } else if (d.result?.ok && d.result?.convoy) {
        dispatchLine = `\n- **Convoy Dispatched:** **${d.result.convoy.convoyId}** active on **${d.result.convoy.corridorId}** (${d.result.convoy.etaMinutes} min ETA).`;
      }
    } catch {}
  }

  const lines = [
    `### ReliefMesh Coordinated Response · ${facility} (${priority.replace("_", " ")})`,
    invText ? `- **Depot Match:** ${invText.replace(/^InventoryMatcherAgent Report[^:]*:\s*/, "")}` : null,
    routeText ? `- **Verified Corridor:** ${routeText.replace(/^RouteVerifierAgent Report:\s*/, "")}` : null,
    peerText ? `- **Cross-Site Federation:** ${peerText.replace(/^CrossSiteFederationAgent Mutual-Aid Result:\s*/, "")}` : null,
    stageCode ? `- **Staged Plan:** **${stageCode}** recorded on live dispatch board (${itemsSummary} via ${corridorId}).` : null,
    dispatchLine || null
  ].filter(Boolean);

  return {
    content: lines.join("\n"),
    toolCalls: [],
    finishReason: "stop",
    model: "reliefmesh-deterministic-v1"
  };
}

// --- Pluggable Inference Router Client (OpenAI / Otari / Gemini / Anthropic / WebLLM) ---

export class LlmRouterClient {
  constructor({ baseUrl = "browser://mock", apiKey = "", model = "", wireFormat = "openai", trace = null, fetchImpl = null } = {}) {
    this.baseUrl = String(baseUrl || "browser://mock").replace(/\/$/, "");
    this.apiKey = String(apiKey || "").trim();
    this.model = String(model || "").trim();
    this.wireFormat = this.baseUrl === "browser://mock" ? "mock" : wireFormat;
    this.trace = trace;
    this.fetchImpl = fetchImpl || (typeof fetch !== "undefined" ? fetch.bind(globalThis) : null);
  }

  isMock() {
    return this.baseUrl === "browser://mock" || this.wireFormat === "mock";
  }

  async chat({ agentName, model, messages, tools, parentSpan, onContentDelta, signal }) {
    const chosenModel = this.model || model || "alibaba/qwen3.8-flash";
    const span = this.trace?.start("model_call", {
      parent: parentSpan,
      agent: agentName,
      model: chosenModel,
      mock: this.isMock(),
      router: this.baseUrl,
      keySource: this.apiKey ? "browser-local BYOK (header-only)" : "zero-key"
    });

    try {
      if (this.isMock()) {
        const res = deterministicAgentCompletion({ agentName, messages, tools });
        if (res.content) onContentDelta?.(res.content);
        this.trace?.end(span, {
          finishReason: res.finishReason,
          toolCalls: res.toolCalls.map((t) => t.function.name),
          mock: true
        });
        return res;
      }

      if (this.baseUrl === "webllm://local") {
        const engine = typeof globalThis !== "undefined" ? globalThis.__WEBLLM_ENGINE__ : null;
        if (!engine || typeof engine.chat?.completions?.create !== "function") {
          throw new Error("WebLLM WebGPU engine is not loaded in this tab. Select Zero-Key Browser Engine, Local Ollama (http://localhost:11434/v1), or a cloud BYOK key.");
        }
        const reply = await engine.chat.completions.create({
          model: chosenModel,
          messages,
          tools: tools?.length ? tools : undefined
        });
        const msg = reply.choices?.[0]?.message || {};
        const content = msg.content || "";
        if (content) onContentDelta?.(content);
        const toolCalls = msg.tool_calls || [];
        this.trace?.end(span, { finishReason: toolCalls.length ? "tool_calls" : "stop", toolCalls: toolCalls.map((t) => t.function?.name) });
        return { content, toolCalls, finishReason: toolCalls.length ? "tool_calls" : "stop", model: chosenModel };
      }

      if (this.wireFormat === "anthropic" || this.baseUrl.includes("api.anthropic.com")) {
        const res = await this._chatAnthropic({ chosenModel, messages, tools, onContentDelta, signal });
        this.trace?.end(span, {
          finishReason: res.finishReason,
          toolCalls: res.toolCalls.map((t) => t.function.name),
          mock: false
        });
        return res;
      }

      const res = await this._chatOpenAiCompatible({ chosenModel, messages, tools, onContentDelta, signal });
      this.trace?.end(span, {
        finishReason: res.finishReason,
        toolCalls: res.toolCalls.map((t) => t.function.name),
        mock: false
      });
      return res;
    } catch (err) {
      this.trace?.fail(span, err);
      throw err;
    }
  }

  async _chatOpenAiCompatible({ chosenModel, messages, tools, onContentDelta, signal }) {
    if (!this.fetchImpl) throw new Error("No fetch implementation available.");
    const headers = {
      "Content-Type": "application/json"
    };
    if (this.apiKey) {
      headers.Authorization = `Bearer ${this.apiKey}`;
    }
    const body = {
      model: chosenModel,
      messages,
      stream: true
    };
    if (tools && tools.length > 0) {
      body.tools = tools;
      body.tool_choice = "auto";
    }

    const endpoint = `${this.baseUrl}/chat/completions`;
    const resp = await this.fetchImpl(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal
    });

    if (!resp.ok) {
      const errText = await resp.text().catch(() => "");
      throw new Error(`LLM Router HTTP ${resp.status}: ${sanitizeSecretPatterns(errText).slice(0, 220)}`);
    }

    const ctype = (resp.headers.get("content-type") || "").toLowerCase();
    if (!ctype.includes("text/event-stream")) {
      const json = await resp.json();
      const choice = json.choices?.[0] || {};
      const msg = choice.message || {};
      const content = typeof msg.content === "string" ? msg.content : "";
      if (content) onContentDelta?.(content);
      const rawCalls = Array.isArray(msg.tool_calls) ? msg.tool_calls : [];
      const toolCalls = rawCalls.map((tc, idx) => ({
        id: tc.id || `call_${idx + 1}`,
        type: "function",
        function: {
          name: tc.function?.name || "",
          arguments: typeof tc.function?.arguments === "string" ? tc.function.arguments : JSON.stringify(tc.function?.arguments || {})
        }
      }));
      return {
        content,
        toolCalls,
        finishReason: choice.finish_reason || (toolCalls.length ? "tool_calls" : "stop"),
        model: json.model || chosenModel
      };
    }

    // Streamed SSE response
    const reader = resp.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let content = "";
    const callMap = new Map();
    let respModel = chosenModel;
    let finishReason = "stop";

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let nl;
      while ((nl = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, nl).trim();
        buffer = buffer.slice(nl + 1);
        if (!line.startsWith("data:")) continue;
        const payload = line.slice(5).trim();
        if (!payload || payload === "[DONE]") continue;
        try {
          const chunk = JSON.parse(payload);
          if (chunk.model) respModel = chunk.model;
          const choice = chunk.choices?.[0];
          if (!choice) continue;
          const delta = choice.delta || {};
          if (delta.content) {
            content += delta.content;
            onContentDelta?.(delta.content);
          }
          if (Array.isArray(delta.tool_calls)) {
            for (const piece of delta.tool_calls) {
              const idx = Number.isInteger(piece.index) ? piece.index : 0;
              if (!callMap.has(idx)) {
                callMap.set(idx, { id: piece.id || `call_${idx + 1}`, type: "function", function: { name: "", arguments: "" } });
              }
              const slot = callMap.get(idx);
              if (piece.id) slot.id = piece.id;
              if (piece.function?.name) slot.function.name += piece.function.name;
              if (piece.function?.arguments) slot.function.arguments += piece.function.arguments;
            }
          }
          if (choice.finish_reason) finishReason = choice.finish_reason;
        } catch {
          // Ignore keepalive comments
        }
      }
    }

    const toolCalls = Array.from(callMap.values()).map((tc) => ({
      ...tc,
      function: {
        name: tc.function.name,
        arguments: tc.function.arguments.trim() || "{}"
      }
    }));

    return { content, toolCalls, finishReason, model: respModel };
  }

  async _chatAnthropic({ chosenModel, messages, tools, onContentDelta, signal }) {
    if (!this.fetchImpl) throw new Error("No fetch implementation available.");
    const systemMsg = messages.filter((m) => m.role === "system").map((m) => m.content).join("\n\n");
    const anthroMsgs = [];
    for (const m of messages) {
      if (m.role === "system") continue;
      if (m.role === "user") {
        anthroMsgs.push({ role: "user", content: String(m.content || "") });
      } else if (m.role === "assistant") {
        const blocks = [];
        if (m.content) blocks.push({ type: "text", text: m.content });
        for (const tc of m.tool_calls || []) {
          let parsedInput = {};
          try { parsedInput = JSON.parse(tc.function.arguments || "{}"); } catch {}
          blocks.push({ type: "tool_use", id: tc.id, name: tc.function.name, input: parsedInput });
        }
        anthroMsgs.push({ role: "assistant", content: blocks });
      } else if (m.role === "tool") {
        anthroMsgs.push({
          role: "user",
          content: [{ type: "tool_result", tool_use_id: m.tool_call_id, content: String(m.content || "") }]
        });
      }
    }

    const anthroTools = (tools || []).map((t) => ({
      name: t.function.name,
      description: t.function.description || t.function.name,
      input_schema: t.function.parameters || { type: "object", properties: {} }
    }));

    const endpoint = this.baseUrl.endsWith("/messages") ? this.baseUrl : `${this.baseUrl}/messages`;
    const resp = await this.fetchImpl(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": this.apiKey,
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true"
      },
      body: JSON.stringify({
        model: chosenModel.includes("claude") ? chosenModel : "claude-3-5-haiku-latest",
        max_tokens: 1024,
        system: systemMsg || undefined,
        messages: anthroMsgs,
        tools: anthroTools.length ? anthroTools : undefined
      }),
      signal
    });

    if (!resp.ok) {
      const txt = await resp.text().catch(() => "");
      throw new Error(`Anthropic HTTP ${resp.status}: ${sanitizeSecretPatterns(txt).slice(0, 220)}`);
    }

    const data = await resp.json();
    let content = "";
    const toolCalls = [];
    for (const block of data.content || []) {
      if (block.type === "text") {
        content += block.text;
      } else if (block.type === "tool_use") {
        toolCalls.push({
          id: block.id,
          type: "function",
          function: {
            name: block.name,
            arguments: JSON.stringify(block.input || {})
          }
        });
      }
    }
    if (content) onContentDelta?.(content);
    return {
      content,
      toolCalls,
      finishReason: toolCalls.length ? "tool_calls" : "stop",
      model: data.model || chosenModel
    };
  }
}

// --- Origin Policy & Peer Resolution Helpers (§3.2) --------------------------

export function normOrigin(url) {
  try {
    return new URL(url).origin;
  } catch {
    return String(url || "");
  }
}

export function manifestAllowsPeer(targetUrl, manifest, runtimeAllowedOrigins = new Set()) {
  const targetOrigin = normOrigin(targetUrl);
  const policy = manifest?.peer_policy || manifest?.web_policy;
  if (policy?.mode === "open") {
    let parsed;
    try { parsed = new URL(targetUrl); } catch { return false; }
    if (!["http:", "https:"].includes(parsed.protocol)) return false;
    const denied = (policy.deny_origins || []).map(normOrigin);
    return !denied.includes(targetOrigin);
  }
  const allowed = (manifest?.allowed_peers || []).map(normOrigin);
  return allowed.includes(targetOrigin) || runtimeAllowedOrigins.has(targetOrigin);
}

export function parsePeerNetworkUrl(ref, baseOrigin) {
  const baseWithSlash = baseOrigin.endsWith("/") ? baseOrigin : `${baseOrigin}/`;
  const resolved = new URL(ref, baseWithSlash);
  const segments = resolved.pathname.split("/").filter(Boolean);
  const networkName = decodeURIComponent(segments.pop() || "");
  const folderUrl = new URL("./", resolved).href.replace(/\/$/, "");
  return {
    fullUrl: resolved.href,
    folder: folderUrl,
    origin: resolved.origin,
    networkName,
    key: `${folderUrl}::${networkName}`
  };
}

// --- Main Open Agentic Web Browser Runtime -----------------------------------

export class AgenticWebRuntime {
  constructor({
    originUrl = "",
    trace = new TraceBus(),
    fetchImpl = null,
    onActionConfirm = null,
    onConsent = null
  } = {}) {
    this.originUrl = (originUrl || (typeof location !== "undefined" ? location.origin : "http://localhost:4173")).replace(/\/$/, "");
    this.trace = trace;
    this.fetchImpl = fetchImpl || (typeof fetch !== "undefined" ? fetch.bind(globalThis) : null);
    this.actions = new ActionRegistry();
    this.onActionConfirm = onActionConfirm;
    this.onConsent = onConsent;
    this.manifest = null;
    this.topNetwork = null;
    this.topEntry = null;
    this.history = [];
    this.slyData = {
      incident_clearance_code: "ICC-RELIEF-2027-ALPHA",
      responder_badge_id: "BADGE-MED-409",
      responder_session_secret: "LOCAL-SESSION-DO-NOT-FORWARD"
    };
    this.rememberedConsent = new Map();
    this.runtimeAllowedOrigins = new Set([normOrigin(this.originUrl)]);
    this.peerCache = new Map();

    const stored = loadStoredByokProfile();
    this.llmConfig = stored || {
      providerId: "zero-key",
      baseUrl: "browser://mock",
      model: "reliefmesh-deterministic-v1",
      apiKey: "",
      wireFormat: "mock"
    };
  }

  configureLlm({ providerId = "zero-key", baseUrl = "", model = "", apiKey = "", persist = true } = {}) {
    const cleanKey = String(apiKey || "").trim();
    const detected = cleanKey ? detectProviderFromKey(cleanKey) : null;
    const preset = PROVIDER_PRESETS[providerId] || detected || PROVIDER_PRESETS["zero-key"];

    let finalBaseUrl = String(baseUrl || "").trim();
    let finalModel = String(model || "").trim();
    let finalWire = preset.wireFormat;
    let finalProviderId = preset.id;

    if (cleanKey && (!finalBaseUrl || finalBaseUrl === "browser://mock" || providerId === "zero-key")) {
      const autoPreset = detected || PROVIDER_PRESETS.otari;
      finalProviderId = autoPreset.id;
      finalBaseUrl = autoPreset.baseUrl;
      finalModel = finalModel && finalModel !== "reliefmesh-deterministic-v1" ? finalModel : autoPreset.defaultModel;
      finalWire = autoPreset.wireFormat;
    } else {
      finalBaseUrl = finalBaseUrl || preset.baseUrl;
      finalModel = finalModel || preset.defaultModel;
    }

    if (!cleanKey && finalBaseUrl !== "browser://mock" && finalProviderId !== "webllm") {
      // Allow saving keyless only for zero-key or local WebLLM/Ollama
      finalProviderId = "zero-key";
      finalBaseUrl = "browser://mock";
      finalModel = "reliefmesh-deterministic-v1";
      finalWire = "mock";
    }

    this.llmConfig = {
      providerId: finalProviderId,
      baseUrl: finalBaseUrl.replace(/\/$/, ""),
      model: finalModel,
      apiKey: cleanKey,
      wireFormat: finalBaseUrl === "browser://mock" ? "mock" : finalWire
    };

    if (persist) {
      saveStoredByokProfile(this.llmConfig);
    }
    this.trace.note("llm_configured", {
      providerId: this.llmConfig.providerId,
      router: this.llmConfig.baseUrl,
      model: this.llmConfig.model,
      mode: this.llmConfig.baseUrl === "browser://mock" ? "zero-key-deterministic" : "byok-live"
    });
    return {
      providerId: this.llmConfig.providerId,
      baseUrl: this.llmConfig.baseUrl,
      model: this.llmConfig.model,
      hasKey: Boolean(this.llmConfig.apiKey)
    };
  }

  clearLlmCredentials() {
    clearStoredByokProfile();
    return this.configureLlm({ providerId: "zero-key", persist: false });
  }

  _createLlmClient() {
    return new LlmRouterClient({
      baseUrl: this.llmConfig.baseUrl,
      apiKey: this.llmConfig.apiKey,
      model: this.llmConfig.model,
      wireFormat: this.llmConfig.wireFormat,
      trace: this.trace,
      fetchImpl: this.fetchImpl
    });
  }

  async loadTopNetwork(networkName = "") {
    const span = this.trace.start("compile", { origin: this.originUrl, target: "agent-manifest.json" });
    try {
      const manifestResp = await this.fetchImpl(`${this.originUrl}/agent-manifest.json`, { credentials: "omit" });
      if (!manifestResp.ok) {
        throw new Error(`Failed to load agent-manifest.json (HTTP ${manifestResp.status})`);
      }
      const manifest = await manifestResp.json();
      const mCheck = validateManifestSpec(manifest);
      if (!mCheck.valid) {
        throw new Error(`Manifest failed validation: ${mCheck.errors.join(" ")}`);
      }

      const entry = networkName
        ? manifest.networks.find((n) => n.name === networkName)
        : manifest.networks[0];
      if (!entry) {
        throw new Error(`Requested network '${networkName}' is not listed in agent-manifest.json.`);
      }

      const hoconUrl = new URL(entry.hocon, `${this.originUrl}/`).href;
      const netResp = await this.fetchImpl(hoconUrl, { credentials: "omit" });
      if (!netResp.ok) {
        throw new Error(`Failed to load network definition ${hoconUrl} (HTTP ${netResp.status})`);
      }
      const netConfig = await netResp.json();
      const nCheck = validateNetworkSpec(netConfig, entry);
      if (!nCheck.valid) {
        throw new Error(`Network '${entry.name}' failed validation: ${nCheck.errors.join(" ")}`);
      }

      this.manifest = manifest;
      this.topEntry = entry;
      this.topNetwork = netConfig;

      this.trace.end(span, {
        network: entry.name,
        frontMan: entry.front_man,
        agentCount: nCheck.agentCount,
        groundedTools: nCheck.groundedCount
      });
      return { manifest, entry, network: netConfig, manifestValidation: mCheck, networkValidation: nCheck };
    } catch (err) {
      this.trace.fail(span, err);
      throw err;
    }
  }

  resetConversation() {
    this.history = [];
  }

  async runTurn(userText, { slyData = {}, onDelta = null } = {}) {
    if (!this.topNetwork) {
      await this.loadTopNetwork();
    }
    const turnSpan = this.trace.start("turn", {
      network: this.topEntry.name,
      frontMan: this.topEntry.front_man,
      inputPreview: String(userText || "").slice(0, 180)
    });

    const budget = {
      agentCalls: 0,
      maxAgentCalls: 24,
      remoteCalls: 0,
      maxRemoteCalls: 4,
      maxCallsPerPeer: 1,
      peerCounts: new Map(),
      maxDepth: 5,
      deadline: Date.now() + 90_000
    };

    const activeSly = { ...this.slyData, ...slyData };
    const llm = this._createLlmClient();
    const callChain = [`${this.originUrl}::${this.topEntry.name}`];

    try {
      const answer = await this._executeAgent({
        networkName: this.topEntry.name,
        networkConfig: this.topNetwork,
        manifest: this.manifest,
        baseOrigin: this.originUrl,
        agentName: this.topEntry.front_man,
        inputText: String(userText || ""),
        slyData: activeSly,
        isTopSite: true,
        isTopFront: true,
        llm,
        budget,
        chain: callChain,
        parentSpan: turnSpan,
        onDelta
      });

      const frontSpec = this.topNetwork.tools.find((t) => t.name === this.topEntry.front_man);
      const upstreamSly = filterSlyData(activeSly, frontSpec?.allow?.to_upstream?.sly_data);
      Object.assign(this.slyData, upstreamSly);

      this.history.push({ role: "user", content: String(userText || "") });
      this.history.push({ role: "assistant", content: answer });
      if (this.history.length > 20) this.history = this.history.slice(-20);

      this.trace.end(turnSpan, {
        answerPreview: answer.slice(0, 220),
        agentCallsUsed: budget.agentCalls,
        remoteCallsUsed: budget.remoteCalls
      });

      return {
        text: answer,
        slyData: upstreamSly,
        agentCalls: budget.agentCalls,
        remoteCalls: budget.remoteCalls
      };
    } catch (err) {
      this.trace.fail(turnSpan, err);
      throw err;
    }
  }

  async _executeAgent({
    networkName,
    networkConfig,
    manifest,
    baseOrigin,
    agentName,
    inputText,
    slyData,
    isTopSite,
    isTopFront,
    llm,
    budget,
    chain,
    parentSpan,
    onDelta
  }) {
    if (Date.now() > budget.deadline) {
      throw new Error("Execution deadline (90s) exceeded.");
    }
    if (budget.agentCalls >= budget.maxAgentCalls) {
      throw new Error(`Agent invocation budget (${budget.maxAgentCalls}) exceeded.`);
    }
    budget.agentCalls += 1;

    const spec = (networkConfig.tools || []).find((t) => t.name === agentName);
    if (!spec || spec.class || spec.toolbox) {
      throw new Error(`Agent '${agentName}' is not a valid model-backed agent in '${networkName}'.`);
    }

    const agentSpan = this.trace.start("agent", {
      parent: parentSpan,
      network: networkName,
      agent: agentName,
      origin: baseOrigin
    });

    try {
      const { toolMap, toolSchemas } = this._buildToolsForAgent({
        spec,
        networkConfig,
        manifest,
        baseOrigin,
        isTopSite
      });

      const messages = [{ role: "system", content: spec.instructions.trim() }];
      if (isTopFront && this.history.length > 0) {
        messages.push(...this.history);
      }
      messages.push({ role: "user", content: inputText });

      const maxSteps = Math.min(spec.max_steps || networkConfig.max_steps || 12, 16);
      const defaultModel = spec.llm_config?.model_name || networkConfig.llm_config?.model_name || "alibaba/qwen3.8-flash";

      for (let step = 0; step < maxSteps; step += 1) {
        const reply = await llm.chat({
          agentName,
          model: defaultModel,
          messages,
          tools: toolSchemas,
          parentSpan: agentSpan,
          onContentDelta: isTopFront ? onDelta : null
        });

        if (!reply.toolCalls || reply.toolCalls.length === 0) {
          this.trace.end(agentSpan, { steps: step + 1, answerChars: (reply.content || "").length });
          return reply.content || "";
        }

        messages.push({
          role: "assistant",
          content: reply.content || null,
          tool_calls: reply.toolCalls
        });

        for (const call of reply.toolCalls) {
          const fnName = call.function?.name || "";
          let parsedArgs = {};
          try {
            parsedArgs = call.function?.arguments ? JSON.parse(call.function.arguments) : {};
          } catch {
            parsedArgs = { request: String(call.function?.arguments || "") };
          }

          const entry = toolMap.get(fnName);
          const toolResult = await this._dispatchTool({
            entry,
            fnName,
            args: parsedArgs,
            callerSpec: spec,
            networkName,
            networkConfig,
            manifest,
            baseOrigin,
            slyData,
            isTopSite,
            llm,
            budget,
            chain,
            parentSpan: agentSpan
          });

          const serialized = typeof toolResult === "string" ? toolResult : JSON.stringify(toolResult);
          messages.push({
            role: "tool",
            tool_call_id: call.id,
            name: fnName,
            content: serialized
          });
        }
      }

      throw new Error(`Agent '${agentName}' exhausted max_steps (${maxSteps}) without producing a final answer.`);
    } catch (err) {
      this.trace.fail(agentSpan, err);
      throw err;
    }
  }

  _buildToolsForAgent({ spec, networkConfig, manifest, baseOrigin, isTopSite }) {
    const toolMap = new Map();
    const toolSchemas = [];
    const allowedActionNames = new Set(manifest?.actions?.agentTools || []);

    for (const ref of spec.tools || []) {
      const kind = classifyToolRef(networkConfig, ref);
      if (kind === "agent") {
        const targetSpec = networkConfig.tools.find((t) => t.name === ref);
        toolMap.set(ref, { kind: "agent", targetName: ref, spec: targetSpec });
        toolSchemas.push({
          type: "function",
          function: {
            name: ref,
            description: targetSpec?.function?.description || `Delegate sub-task to ${ref}.`,
            parameters: targetSpec?.function?.parameters || {
              type: "object",
              properties: { request: { type: "string", description: "Delegated request." } },
              required: ["request"]
            }
          }
        });
      } else if (kind === "toolbox") {
        const boxSpec = networkConfig.tools.find((t) => t.name === ref);
        const rawToolbox = String(boxSpec?.toolbox || "");
        const actionName = rawToolbox.startsWith("website_") ? rawToolbox.slice("website_".length) : null;
        if (!actionName || !allowedActionNames.has(actionName)) continue;
        const action = this.actions.get(actionName);
        if (!action) continue;
        if (!isTopSite && action.availability === "local-only") continue;

        toolMap.set(ref, { kind: "website", action });
        toolSchemas.push({
          type: "function",
          function: {
            name: ref,
            description: action.description,
            parameters: action.inputSchema
          }
        });
      } else if (kind === "remote") {
        const parsed = parsePeerNetworkUrl(ref, baseOrigin);
        const safeToolName = `peer_${parsed.networkName.replace(/[^A-Za-z0-9_]/g, "_")}`;
        const label = networkConfig.link_labels?.[ref] || parsed.networkName;
        toolMap.set(safeToolName, { kind: "remote", ref, parsed, label });
        toolSchemas.push({
          type: "function",
          function: {
            name: safeToolName,
            description: `Hand off to the ${label} peer agent network (${ref}). Provide a concise plain-language request.`,
            parameters: {
              type: "object",
              properties: {
                request: { type: "string", description: "Concise request to send to the peer network." }
              },
              required: ["request"]
            }
          }
        });
      }
    }

    return { toolMap, toolSchemas };
  }

  async _dispatchTool({
    entry,
    fnName,
    args,
    callerSpec,
    networkName,
    networkConfig,
    manifest,
    baseOrigin,
    slyData,
    isTopSite,
    llm,
    budget,
    chain,
    parentSpan
  }) {
    const span = this.trace.start("tool", {
      parent: parentSpan,
      tool: fnName,
      toolKind: entry?.kind || "unknown",
      args
    });

    try {
      if (!entry) {
        const msg = `Error: unknown tool '${fnName}'`;
        this.trace.end(span, { status: "error", resultPreview: msg });
        return msg;
      }

      if (entry.kind === "website") {
        const action = entry.action;
        const schemaErrors = validateJsonSchema(action.inputSchema, args);
        if (schemaErrors.length > 0) {
          const msg = `Error from tool '${fnName}': Invalid arguments — ${schemaErrors.join(" ")}`;
          this.trace.end(span, { status: "validation_error", resultPreview: msg });
          return msg;
        }

        if (action.effect === "irreversible") {
          const pauseStart = Date.now();
          let confirmed = false;
          if (typeof this.onActionConfirm === "function") {
            confirmed = await this.onActionConfirm({
              action: action.name,
              origin: baseOrigin,
              effect: action.effect,
              arguments: args
            });
          }
          budget.deadline += Date.now() - pauseStart;

          if (!confirmed) {
            const declined = {
              action: action.name,
              status: "cancelled",
              message: "The user declined confirmation; nothing was executed."
            };
            this.trace.end(span, { status: "cancelled", resultPreview: declined.message });
            return declined;
          }
        }

        const actionSlyIn = filterSlyData(slyData, action.slyData.reads);
        let rawResult;
        try {
          rawResult = await action.execute(args, { slyData: actionSlyIn, origin: baseOrigin });
        } catch (execErr) {
          // §3.1: Exceptions after an operation begins must be reported as unknown outcome and never auto-retried
          const unknown = {
            action: action.name,
            status: "unknown",
            message: `Outcome unknown (${execErr?.message || "execution error"}); check page state and do not retry automatically.`
          };
          this.trace.end(span, { status: "unknown", resultPreview: unknown.message });
          return unknown;
        }

        if (rawResult && typeof rawResult === "object" && rawResult.sly_data) {
          const allowedWrites = filterSlyData(rawResult.sly_data, action.slyData.writes);
          Object.assign(slyData, allowedWrites);
          this.trace.note("sly_data_written", {
            action: action.name,
            keys: Object.keys(allowedWrites)
          });
          const cleaned = { ...rawResult };
          delete cleaned.sly_data;
          rawResult = cleaned;
        }

        const receipt = {
          action: action.name,
          status: "succeeded",
          effect: action.effect,
          result: rawResult
        };
        this.trace.end(span, { status: "succeeded", resultPreview: JSON.stringify(receipt).slice(0, 200) });
        return receipt;
      }

      if (entry.kind === "agent") {
        const downstreamRule = callerSpec.allow?.to_downstream?.sly_data ?? callerSpec.allow?.sly_data ?? false;
        const childSly = filterSlyData(slyData, downstreamRule);
        const text = typeof args?.request === "string" ? args.request : JSON.stringify(args || {});
        const subAnswer = await this._executeAgent({
          networkName,
          networkConfig,
          manifest,
          baseOrigin,
          agentName: entry.targetName,
          inputText: text,
          slyData: childSly,
          isTopSite,
          isTopFront: false,
          llm,
          budget,
          chain,
          parentSpan: span,
          onDelta: null
        });
        const childUpstream = filterSlyData(childSly, entry.spec?.allow?.to_upstream?.sly_data);
        const acceptedFromChild = filterSlyData(childUpstream, callerSpec.allow?.from_downstream?.sly_data);
        Object.assign(slyData, acceptedFromChild);
        this.trace.end(span, { status: "succeeded", resultPreview: subAnswer.slice(0, 200) });
        return subAnswer;
      }

      if (entry.kind === "remote") {
        const result = await this.invokePeerNetwork({
          ref: entry.ref,
          label: entry.label,
          requestText: typeof args?.request === "string" ? args.request : JSON.stringify(args || {}),
          callerSpec,
          callerManifest: manifest,
          callerBaseOrigin: baseOrigin,
          slyData,
          llm,
          budget,
          chain,
          parentSpan: span
        });
        this.trace.end(span, { status: "succeeded", resultPreview: String(result).slice(0, 200) });
        return result;
      }

      return `Error: unsupported tool kind '${entry.kind}'`;
    } catch (err) {
      this.trace.fail(span, err);
      return `Error from tool '${fnName}': ${err?.message || err}`;
    }
  }

  async invokePeerNetwork({
    ref,
    label = "",
    requestText,
    callerSpec = null,
    callerManifest = null,
    callerBaseOrigin = "",
    slyData = {},
    llm = null,
    budget = null,
    chain = [],
    parentSpan = null,
    requireConsentEvenSameOrigin = false
  }) {
    const base = callerBaseOrigin || this.originUrl;
    const manifest = callerManifest || this.manifest;
    const activeLlm = llm || this._createLlmClient();
    const activeBudget = budget || {
      agentCalls: 0,
      maxAgentCalls: 24,
      remoteCalls: 0,
      maxRemoteCalls: 4,
      maxCallsPerPeer: 1,
      peerCounts: new Map(),
      maxDepth: 5,
      deadline: Date.now() + 90_000
    };

    const parsed = parsePeerNetworkUrl(ref, base);

    // 1. Cycle & depth checks (§3.1, §3.2)
    if (chain.includes(parsed.key)) {
      const cycleErr = new Error(`Composition cycle detected: ${[...chain, parsed.key].join(" -> ")}`);
      cycleErr.code = "COMPOSITION_CYCLE";
      throw cycleErr;
    }
    if (chain.length >= activeBudget.maxDepth) {
      const depthErr = new Error(`Composition depth limit (${activeBudget.maxDepth}) exceeded.`);
      depthErr.code = "COMPOSITION_DEPTH";
      throw depthErr;
    }

    // 2. Origin policy check (§3.2, §5)
    if (!manifestAllowsPeer(parsed.fullUrl, manifest, this.runtimeAllowedOrigins)) {
      throw new Error(`Peer policy denied contact with origin '${parsed.origin}'.`);
    }

    // 3. Per-peer & total remote budget check (§3.1)
    if (activeBudget.remoteCalls >= activeBudget.maxRemoteCalls) {
      return `Skipped ${label || parsed.networkName}: per-turn limit of ${activeBudget.maxRemoteCalls} peer calls reached.`;
    }
    const priorPeerCount = activeBudget.peerCounts.get(parsed.key) || 0;
    if (priorPeerCount >= activeBudget.maxCallsPerPeer) {
      return `Skipped ${label || parsed.networkName}: peer already consulted in this turn.`;
    }
    activeBudget.remoteCalls += 1;
    activeBudget.peerCounts.set(parsed.key, priorPeerCount + 1);

    // 4. Consent before contact for cross-origin peers (§3.2, §5)
    const isCrossOrigin = normOrigin(parsed.origin) !== normOrigin(base);
    if ((isCrossOrigin || requireConsentEvenSameOrigin) && typeof this.onConsent === "function") {
      if (this.rememberedConsent.get(parsed.origin) !== "always") {
        const pauseStart = Date.now();
        const decision = await this.onConsent({
          peerLabel: label || parsed.networkName,
          peerOrigin: parsed.origin,
          networkUrl: parsed.fullUrl,
          requestPreview: String(requestText || "").slice(0, 140),
          forwardedSlyKeys: Object.keys(
            filterSlyData(slyData, callerSpec?.allow?.to_downstream?.sly_data ?? false)
          ),
          blockedSlyKeys: Object.keys(slyData).filter(
            (k) => !Object.prototype.hasOwnProperty.call(
              filterSlyData(slyData, callerSpec?.allow?.to_downstream?.sly_data ?? false),
              k
            )
          )
        });
        activeBudget.deadline += Date.now() - pauseStart;

        if (decision === "decline") {
          activeBudget.remoteCalls = Math.max(0, activeBudget.remoteCalls - 1);
          activeBudget.peerCounts.delete(parsed.key);
          this.trace.note("consent", { peerOrigin: parsed.origin, decision: "declined" });
          return `The user declined to contact ${parsed.origin}. Proceeding with local depot results only.`;
        }
        if (decision === "always") {
          this.rememberedConsent.set(parsed.origin, "always");
        }
        this.trace.note("consent", { peerOrigin: parsed.origin, decision: decision || "allow" });
      }
    }

    // 5. Fetch peer manifest & exact named network definition (credentials omitted, zero key disclosure §3.2, §4)
    const fetchSpan = this.trace.start("remote_fetch", {
      parent: parentSpan,
      peerOrigin: parsed.origin,
      networkName: parsed.networkName,
      manifestUrl: `${parsed.folder}/agent-manifest.json`
    });

    let peerBundle = this.peerCache.get(parsed.key);
    try {
      if (!peerBundle) {
        const mResp = await this.fetchImpl(`${parsed.folder}/agent-manifest.json`, { credentials: "omit" });
        if (!mResp.ok) {
          throw new Error(`Peer manifest HTTP ${mResp.status} at ${parsed.folder}/agent-manifest.json`);
        }
        const peerManifest = await mResp.json();
        const mValid = validateManifestSpec(peerManifest);
        if (!mValid.valid) {
          throw new Error(`Peer manifest invalid: ${mValid.errors.join(" ")}`);
        }

        // Exact network match required — fail closed (§3.2 rule 5)
        const peerEntry = (peerManifest.networks || []).find((n) => n.name === parsed.networkName);
        if (!peerEntry) {
          throw new Error(`No published network named '${parsed.networkName}' in manifest at ${parsed.folder}; failing closed.`);
        }

        const peerHoconUrl = new URL(peerEntry.hocon, `${parsed.folder}/`).href;
        const nResp = await this.fetchImpl(peerHoconUrl, { credentials: "omit" });
        if (!nResp.ok) {
          throw new Error(`Peer network HTTP ${nResp.status} at ${peerHoconUrl}`);
        }
        const peerConfig = await nResp.json();
        const nValid = validateNetworkSpec(peerConfig, peerEntry);
        if (!nValid.valid) {
          throw new Error(`Peer network '${parsed.networkName}' failed validation: ${nValid.errors.join(" ")}`);
        }

        peerBundle = { peerManifest, peerEntry, peerConfig };
        this.peerCache.set(parsed.key, peerBundle);
      }
      this.trace.end(fetchSpan, { network: parsed.networkName, frontMan: peerBundle.peerEntry.front_man });
    } catch (err) {
      this.trace.fail(fetchSpan, err);
      throw err;
    }

    // 6. Execute peer network locally in caller's browser on caller's active LLM router (§3.2 rule 2, §4)
    const downstreamRule = callerSpec?.allow?.to_downstream?.sly_data ?? false;
    const forwardedSly = filterSlyData(slyData, downstreamRule);

    const callSpan = this.trace.start("remote_call", {
      parent: parentSpan,
      peerOrigin: parsed.origin,
      network: parsed.networkName,
      method: "fetch-and-run-locally",
      slyForwarded: redactSlyData(forwardedSly),
      keySharedWithPeer: false
    });

    try {
      const peerAnswer = await this._executeAgent({
        networkName: peerBundle.peerEntry.name,
        networkConfig: peerBundle.peerConfig,
        manifest: peerBundle.peerManifest,
        baseOrigin: parsed.folder,
        agentName: peerBundle.peerEntry.front_man,
        inputText: requestText,
        slyData: forwardedSly,
        isTopSite: normOrigin(parsed.origin) === normOrigin(this.originUrl),
        isTopFront: false,
        llm: activeLlm, // Inherited caller LLM router — peer manifest router is ignored!
        budget: activeBudget,
        chain: [...chain, parsed.key],
        parentSpan: callSpan,
        onDelta: null
      });

      const peerFrontSpec = peerBundle.peerConfig.tools.find((t) => t.name === peerBundle.peerEntry.front_man);
      const peerUpstream = filterSlyData(forwardedSly, peerFrontSpec?.allow?.to_upstream?.sly_data);
      const callerAccepted = filterSlyData(peerUpstream, callerSpec?.allow?.from_downstream?.sly_data);
      Object.assign(slyData, callerAccepted);

      if (Object.keys(callerAccepted).length > 0) {
        this.trace.note("sly_data_accepted", {
          fromNetwork: parsed.networkName,
          keys: Object.keys(callerAccepted)
        });
      }

      this.trace.end(callSpan, { responsePreview: peerAnswer.slice(0, 200) });
      return peerAnswer;
    } catch (err) {
      this.trace.fail(callSpan, err);
      throw err;
    }
  }
}

// --- Cross-Origin window.postMessage JSON-RPC 2.0 WebAgent Host --------------

export function attachWebAgentRpcHost(runtime, { onExternalCall = null, hostWindow = null } = {}) {
  const win = hostWindow || (typeof window !== "undefined" ? window : null);
  if (!win) return () => {};

  const handler = async (event) => {
    const msg = event.data;
    if (!msg || msg.jsonrpc !== "2.0" || typeof msg.method !== "string" || !msg.method.startsWith("agentic.")) {
      return;
    }

    const reply = (payload) => {
      const targetOrigin = !event.origin || event.origin === "null" ? "*" : event.origin;
      const targetSource = event.source && typeof event.source.postMessage === "function" ? event.source : win;
      targetSource.postMessage({ jsonrpc: "2.0", id: msg.id ?? null, ...payload }, targetOrigin);
    };

    try {
      onExternalCall?.({ direction: "inbound", origin: event.origin || "same-window", method: msg.method, params: msg.params });

      if (msg.method === "agentic.discover") {
        if (!runtime.manifest) await runtime.loadTopNetwork();
        const response = {
          result: {
            protocol: "worldwide-agentic-web-mvp/0.3",
            brand: runtime.manifest.brand,
            manifestUrl: `${runtime.originUrl}/agent-manifest.json`,
            networkUrl: `${runtime.originUrl}/agent-network.json`,
            wellKnownUrl: `${runtime.originUrl}/.well-known/agent-network.json`,
            networks: runtime.manifest.networks.map((n) => ({
              name: n.name,
              front_man: n.front_man,
              description: n.description
            })),
            sharedReadActions: ["get_relief_state", "query_depot_inventory", "verify_corridor_route", "get_peer_depot_surplus"]
          }
        };
        onExternalCall?.({ direction: "outbound", origin: event.origin || "same-window", method: msg.method, result: response.result });
        reply(response);
        return;
      }

      if (msg.method === "agentic.queryInventory") {
        const action = runtime.actions.get("query_depot_inventory");
        const data = action ? await action.execute(msg.params || {}) : { ok: false, reason: "Action unavailable" };
        onExternalCall?.({ direction: "outbound", origin: event.origin || "same-window", method: msg.method, result: data });
        reply({ result: data });
        return;
      }

      if (msg.method === "agentic.invokeNetwork") {
        const requestText = String(msg.params?.request || "").trim();
        if (!requestText) {
          reply({ error: { code: -32602, message: "Missing required string parameter 'request'." } });
          return;
        }
        // External callers cannot pass unauthorized sly_data or read caller keys
        const incomingSly = filterSlyData(msg.params?.sly_data || {}, ["incident_clearance_code"]);
        const turnResult = await runtime.runTurn(requestText, { slyData: incomingSly });
        const resultPayload = {
          network: runtime.topEntry?.name || "relief_mesh",
          front_man: runtime.topEntry?.front_man || "TriageIntakeAgent",
          answer: turnResult.text,
          sly_data: turnResult.slyData,
          agentCalls: turnResult.agentCalls,
          remoteCalls: turnResult.remoteCalls
        };
        onExternalCall?.({ direction: "outbound", origin: event.origin || "same-window", method: msg.method, result: resultPayload });
        reply({ result: resultPayload });
        return;
      }

      reply({ error: { code: -32601, message: `Unsupported WebAgent method '${msg.method}'.` } });
    } catch (err) {
      reply({ error: { code: -32000, message: sanitizeSecretPatterns(err?.message || "Runtime invocation error") } });
    }
  };

  win.addEventListener("message", handler);
  return () => win.removeEventListener("message", handler);
}
