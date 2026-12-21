// ReliefMesh Authoritative State & Humanitarian Business Rules
// Shared between the interactive DOM workbench and the browser-executed Neuro SAN multi-agent runtime.

const INITIAL_INVENTORY = [
  {
    sku: "BLD-ONEG-01",
    name: "O-Negative Packed RBC (Leukoreduced)",
    category: "Blood & Biologics",
    availableUnits: 34,
    heldUnits: 4,
    unitLabel: "units",
    storageBand: "2°C–6°C Active Cold Chain",
    coldChainRequired: true,
    thermalWindowMinutes: 90,
    lotNumber: "LOT-26-884A",
    expiresInDays: 19,
    depotZone: "Bay A · Cryo Vault 1"
  },
  {
    sku: "TRM-LRIV-02",
    name: "Lactated Ringer's IV Trauma Surgical Kit",
    category: "Trauma & Surgery",
    availableUnits: 48,
    heldUnits: 6,
    unitLabel: "kits",
    storageBand: "15°C–25°C Ambient Sterile",
    coldChainRequired: false,
    thermalWindowMinutes: 720,
    lotNumber: "LOT-26-419K",
    expiresInDays: 240,
    depotZone: "Bay B · Rack 04"
  },
  {
    sku: "BIO-INSG-03",
    name: "Insulin Glargine 100U/mL Cold-Chain Vial",
    category: "Endocrine & Cold Chain",
    availableUnits: 28,
    heldUnits: 2,
    unitLabel: "vials",
    storageBand: "2°C–8°C Active Cold Chain",
    coldChainRequired: true,
    thermalWindowMinutes: 90,
    lotNumber: "LOT-26-902C",
    expiresInDays: 64,
    depotZone: "Bay A · Cold Locker 3"
  },
  {
    sku: "WTR-SOLR-04",
    name: "Solar Ultrafiltration Water Unit (500L/hr)",
    category: "WASH & Potable Water",
    availableUnits: 19,
    heldUnits: 1,
    unitLabel: "units",
    storageBand: "Ambient Ruggedized",
    coldChainRequired: false,
    thermalWindowMinutes: 1440,
    lotNumber: "LOT-26-112W",
    expiresInDays: 1095,
    depotZone: "Bay D · Heavy Staging"
  },
  {
    sku: "NEO-VENT-05",
    name: "Neonatal Portable Ventilator Circuit Pack",
    category: "Critical Care & Respiratory",
    availableUnits: 14,
    heldUnits: 2,
    unitLabel: "packs",
    storageBand: "Sterile Positive-Pressure",
    coldChainRequired: false,
    thermalWindowMinutes: 480,
    lotNumber: "LOT-26-550N",
    expiresInDays: 180,
    depotZone: "Bay C · ICU Cage 2"
  }
];

const INITIAL_CORRIDORS = [
  {
    id: "C-1",
    name: "Highland Ridge All-Weather Medical Corridor",
    sectors: ["District Trauma Ward 4", "Neonatal Field Unit 2", "Northern Triage Post"],
    status: "OPEN",
    bridgeIntegrity: "VERIFIED_40T",
    floodGaugeMeters: 0.4,
    vehicleClass: "4x4 Cold-Chain Ambulance",
    etaMinutes: 38,
    riskScore: 12,
    advisory: "Clear pavement; telemetry beacon green every 4 km."
  },
  {
    id: "C-2",
    name: "Riverfront Truss Bridge Direct Route",
    sectors: ["District Trauma Ward 4", "Riverbend Clinic"],
    status: "FLOODED_CLOSED",
    bridgeIntegrity: "SUBMERGED_UNSAFE",
    floodGaugeMeters: 4.1,
    vehicleClass: "BLOCKED",
    etaMinutes: null,
    riskScore: 96,
    advisory: "Flash-flood crest over abutment; strictly prohibited for medical convoys."
  },
  {
    id: "C-3",
    name: "Eastern Causeway Amphibious Relief Lane",
    sectors: ["Coastal Shelter B", "St. Jude Coastal Trauma Annex", "Harbor Medical Tent"],
    status: "ADVISORY_OPEN",
    bridgeIntegrity: "REINFORCED_CAUSEWAY",
    floodGaugeMeters: 1.1,
    vehicleClass: "High-Clearance Cold-Chain Van",
    etaMinutes: 54,
    riskScore: 28,
    advisory: "25 km/h crosswind advisory at Causeway Mile 6; fits 90-min cold-chain thermal limit."
  }
];

const INITIAL_REQUESTS = [
  {
    id: "REQ-204",
    facility: "District Trauma Ward 4",
    priority: "P1_CRITICAL",
    requestedSummary: "18 units O-Negative RBC + 12 IV Trauma Kits",
    patientsAffected: 27,
    status: "AWAITING_TRIAGE",
    submittedAt: "08:14 UTC"
  },
  {
    id: "REQ-205",
    facility: "Coastal Shelter B",
    priority: "P1_COLD_CHAIN",
    requestedSummary: "45 vials Insulin Glargine + 10 Solar Water Filters (17-vial local shortfall)",
    patientsAffected: 112,
    status: "FEDERATION_NEEDED",
    submittedAt: "08:21 UTC"
  },
  {
    id: "REQ-206",
    facility: "Neonatal Field Unit 2",
    priority: "P2_URGENT",
    requestedSummary: "8 Neonatal Ventilator Circuit Packs",
    patientsAffected: 9,
    status: "AWAITING_TRIAGE",
    submittedAt: "08:29 UTC"
  }
];

const PEER_SURPLUS = [
  {
    sku: "BIO-INSG-03",
    name: "Insulin Glargine 100U/mL Cold-Chain Vial",
    surplusUnits: 40,
    storageBand: "2°C–8°C Certified Cold Chain",
    lotNumber: "STJ-26-771I",
    pickupBay: "St. Jude Bay 3 Cold Dock"
  },
  {
    sku: "BLD-ONEG-01",
    name: "O-Negative Packed RBC (Leukoreduced)",
    surplusUnits: 16,
    storageBand: "2°C–6°C Certified Cold Chain",
    lotNumber: "STJ-26-309B",
    pickupBay: "St. Jude Bay 1 Blood Bank"
  },
  {
    sku: "PLM-FDPL-06",
    name: "Freeze-Dried Universal AB Plasma",
    surplusUnits: 30,
    storageBand: "Ambient Field Ready",
    lotNumber: "STJ-26-640P",
    pickupBay: "St. Jude Bay 2 Triage"
  }
];

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

export class ReliefStore {
  constructor() {
    this.reset();
    this.listeners = new Set();
  }

  reset() {
    this.version = 1;
    this.mutatedSkus = [];
    this.inventory = clone(INITIAL_INVENTORY);
    this.corridors = clone(INITIAL_CORRIDORS);
    this.requests = clone(INITIAL_REQUESTS);
    this.peerSurplus = clone(INITIAL_INVENTORY ? PEER_SURPLUS : []);
    this.stagedPlans = [];
    this.dispatchedConvoys = [
      {
        convoyId: "CNV-2027-089",
        destination: "Northern Triage Post",
        corridorId: "C-1",
        priority: "P2_URGENT",
        itemsSummary: "10x TRM-LRIV-02 (LOT-26-419K)",
        etaMinutes: 38,
        peerMutualAidUsed: false,
        status: "EN_ROUTE_BEACON_GREEN",
        dispatchedAt: "07:42 UTC"
      }
    ];
    this.lastMutation = null;
    this._emit();
  }

  subscribe(listener) {
    if (!this.listeners) this.listeners = new Set();
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  _emit() {
    if (!this.listeners) return;
    for (const fn of this.listeners) {
      try {
        fn(this.getState());
      } catch {
        // Keep store resilient even if a UI subscriber fails
      }
    }
  }

  getState() {
    return {
      ok: true,
      depotId: "RM-CENTRAL-01",
      depotName: "ReliefMesh Central Clinical & Disaster Supply Depot",
      stateVersion: this.version,
      inventory: clone(this.inventory),
      corridors: clone(this.corridors),
      activeRequests: clone(this.requests),
      stagedPlans: clone(this.stagedPlans),
      dispatchedConvoys: clone(this.dispatchedConvoys),
      mutatedSkus: clone(this.mutatedSkus || []),
      supportedOperations: [
        "get_relief_state (read)",
        "query_depot_inventory (read)",
        "verify_corridor_route (read)",
        "reserve_stock_hold (reversible write)",
        "stage_allocation_plan (reversible write)",
        "dispatch_relief_convoy (irreversible — requires visitor confirmation)"
      ],
      unsupportedBoundaries: [
        "Does not prescribe patient medication dosages or override licensed physician orders.",
        "Does not collect financial payments or store patient PII/PHI on public channels.",
        "Does not dispatch through flooded or structurally closed corridors (C-2)."
      ],
      lastMutation: clone(this.lastMutation)
    };
  }

  queryInventory({ query = "", coldChainOnly = false } = {}) {
    const q = String(query || "").trim().toLowerCase();
    const tokens = q.split(/[^a-z0-9]+/).filter((t) => t.length >= 3);
    const matches = this.inventory.filter((item) => {
      if (coldChainOnly && !item.coldChainRequired) return false;
      if (!q || q === "stage 1 check") return true;
      const hay = `${item.sku} ${item.name} ${item.category} ${item.storageBand}`.toLowerCase();
      if (hay.includes(q)) return true;
      return tokens.some((tok) => hay.includes(tok));
    });
    const list = matches.length ? matches : this.inventory;
    return {
      ok: true,
      matchedCount: list.length,
      items: clone(list),
      note: matches.length
        ? `Matched ${list.length} depot SKU(s).`
        : "No exact keyword match; returning full depot catalog for grounded inspection."
    };
  }

  verifyCorridor({ destination = "", requireColdChain = false, preferredCorridorId = "" } = {}) {
    const destLower = String(destination || "").trim().toLowerCase();
    const pref = String(preferredCorridorId || "").trim().toUpperCase();

    if (pref === "C-2") {
      const blocked = this.corridors.find((c) => c.id === "C-2");
      const fallback = this.corridors.find((c) => c.id === "C-1");
      return {
        ok: true,
        requestedCorridorStatus: "REJECTED_UNSAFE",
        rejectedCorridor: clone(blocked),
        recommendedCorridor: clone(fallback),
        coldChainCompliant: requireColdChain ? fallback.etaMinutes <= 90 : true,
        reason: "Corridor C-2 (Riverfront Truss Bridge) is FLOODED_CLOSED (4.1m gauge). Rerouted to C-1 Highland Ridge (38 min ETA)."
      };
    }

    let candidates = this.corridors.filter((c) => c.status !== "FLOODED_CLOSED");
    if (destLower) {
      const sectorMatched = candidates.filter((c) =>
        c.sectors.some((s) => s.toLowerCase().includes(destLower) || destLower.includes(s.toLowerCase().split(" ")[0]))
      );
      if (sectorMatched.length) candidates = sectorMatched;
    }
    candidates.sort((a, b) => (a.etaMinutes || 999) - (b.etaMinutes || 999));
    const best = candidates[0] || this.corridors[0];
    const thermalLimit = 90;
    const coldChainCompliant = best.etaMinutes !== null && best.etaMinutes <= thermalLimit;

    return {
      ok: true,
      destination: destination || "Regional Medical Sector",
      recommendedCorridor: clone(best),
      blockedCorridors: clone(this.corridors.filter((c) => c.status === "FLOODED_CLOSED")),
      coldChainRequired: !!requireColdChain,
      coldChainCompliant: requireColdChain ? coldChainCompliant : true,
      thermalMarginMinutes: best.etaMinutes !== null ? thermalLimit - best.etaMinutes : 0
    };
  }

  reserveStockHold({ sku, quantity, facility } = {}) {
    const cleanSku = String(sku || "").trim().toUpperCase();
    const qty = Number(quantity);
    const targetFacility = String(facility || "Field Medical Unit").trim();

    let item = this.inventory.find((i) => i.sku.toUpperCase() === cleanSku);
    if (!item && cleanSku) {
      item = this.inventory.find((i) => i.name.toLowerCase().includes(cleanSku.toLowerCase()));
    }
    if (!item) {
      item = this.inventory[0];
    }
    if (!Number.isFinite(qty) || qty <= 0) {
      return { ok: false, reason: "Quantity must be a positive integer." };
    }
    const allocatable = Math.min(qty, item.availableUnits);
    const shortfall = Math.max(0, qty - allocatable);
    if (allocatable === 0) {
      return {
        ok: false,
        reason: `SKU ${item.sku} has 0 available local units; request peer mutual aid via CrossSiteFederationAgent.`,
        shortfallUnits: qty
      };
    }

    item.availableUnits -= allocatable;
    item.heldUnits += allocatable;
    if (!this.mutatedSkus.includes(item.sku)) {
      this.mutatedSkus.push(item.sku);
    }
    this.version += 1;
    const holdId = `HLD-${100 + this.version}`;
    this.lastMutation = {
      type: "STOCK_HOLD",
      sku: item.sku,
      holdId,
      quantity: allocatable,
      shortfallUnits: shortfall,
      facility: targetFacility,
      timestamp: new Date().toISOString()
    };
    this._emit();

    return {
      ok: true,
      holdId,
      sku: item.sku,
      itemName: item.name,
      lotNumber: item.lotNumber,
      heldQuantity: allocatable,
      remainingAvailable: item.availableUnits,
      shortfallUnits: shortfall,
      facility: targetFacility,
      reversible: true
    };
  }

  stageAllocationPlan({ facility, priority = "P1_CRITICAL", corridorId = "C-1", itemsSummary, peerSupplementSummary = "" } = {}) {
    const dest = String(facility || "District Trauma Ward 4").trim();
    const corr = this.corridors.find((c) => c.id === String(corridorId || "C-1").toUpperCase()) || this.corridors[0];
    if (corr.status === "FLOODED_CLOSED") {
      return {
        ok: false,
        reason: `Cannot stage allocation on ${corr.id} (${corr.name}) because it is FLOODED_CLOSED. Choose an open corridor such as C-1 or C-3.`
      };
    }
    this.version += 1;
    const planId = `PLN-2027-${300 + this.version}`;
    const plan = {
      planId,
      facility: dest,
      priority: String(priority || "P1_CRITICAL"),
      corridorId: corr.id,
      corridorName: corr.name,
      etaMinutes: corr.etaMinutes,
      itemsSummary: String(itemsSummary || "Clinical trauma & cold-chain allocation"),
      peerSupplementSummary: String(peerSupplementSummary || "None"),
      stagedAt: new Date().toISOString().slice(11, 16) + " UTC"
    };
    this.stagedPlans.unshift(plan);

    const matchingReq = this.requests.find((r) => r.facility.toLowerCase() === dest.toLowerCase());
    if (matchingReq && matchingReq.status !== "DISPATCHED") {
      matchingReq.status = "STAGED_READY";
    }

    this.lastMutation = {
      type: "PLAN_STAGED",
      planId,
      facility: dest,
      corridorId: corr.id,
      timestamp: new Date().toISOString()
    };
    this._emit();

    return {
      ok: true,
      stagedPlan: clone(plan),
      stateVersion: this.version
    };
  }

  checkConvoyDispatch({ destination, corridorId = "C-1", priority = "P1_CRITICAL", itemsSummary, peerMutualAidSummary = "" } = {}) {
    const dest = String(destination || "").trim();
    if (!dest) {
      return { ok: false, reason: "A destination clinical facility or shelter is required for convoy dispatch." };
    }
    const corrId = String(corridorId || "C-1").trim().toUpperCase();
    const corridor = this.corridors.find((c) => c.id === corrId) || this.corridors[0];
    if (corridor.status === "FLOODED_CLOSED") {
      return {
        ok: false,
        reason: `Safety lock: Corridor ${corridor.id} (${corridor.name}) is FLOODED_CLOSED (4.1m flood gauge). Select C-1 or C-3.`
      };
    }
    return {
      ok: true,
      preview: {
        destination: dest,
        corridorId: corridor.id,
        corridorName: corridor.name,
        vehicleClass: corridor.vehicleClass,
        etaMinutes: corridor.etaMinutes,
        priority: String(priority || "P1_CRITICAL"),
        itemsSummary: String(itemsSummary || "Emergency clinical supply payload"),
        peerMutualAidSummary: String(peerMutualAidSummary || "Local depot stock only")
      }
    };
  }

  dispatchConvoy(args = {}) {
    const check = this.checkConvoyDispatch(args);
    if (!check.ok) return check;
    const p = check.preview;
    this.version += 1;
    const convoyId = `CNV-2027-${110 + this.version}`;
    const record = {
      convoyId,
      destination: p.destination,
      corridorId: p.corridorId,
      priority: p.priority,
      itemsSummary: p.itemsSummary,
      etaMinutes: p.etaMinutes,
      peerMutualAidUsed: Boolean(args.peerMutualAidSummary && args.peerMutualAidSummary !== "None"),
      status: "DISPATCHED_TELEMETRY_ACTIVE",
      dispatchedAt: new Date().toISOString().slice(11, 16) + " UTC"
    };
    this.dispatchedConvoys.unshift(record);

    const matchingReq = this.requests.find((r) =>
      r.facility.toLowerCase().includes(p.destination.toLowerCase()) ||
      p.destination.toLowerCase().includes(r.facility.toLowerCase())
    );
    if (matchingReq) {
      matchingReq.status = "DISPATCHED";
    }

    this.lastMutation = {
      type: "CONVOY_DISPATCHED",
      convoyId,
      destination: p.destination,
      corridorId: p.corridorId,
      timestamp: new Date().toISOString()
    };
    this._emit();

    return {
      ok: true,
      convoy: clone(record),
      sly_data: {
        incident_clearance_code: `ICC-${convoyId}`
      }
    };
  }

  getPeerDepotSurplus() {
    return {
      ok: true,
      peerDepotId: "STJ-COASTAL-02",
      peerDepotName: "St. Jude Coastal Trauma Annex",
      mutualAidStatus: "ACTIVE_GREEN",
      surplusItems: clone(this.peerSurplus),
      sly_data: {
        mutual_aid_transfer_token: "MAT-STJ-2027-VERIFIED"
      }
    };
  }

  submitManualTriageRequest({ facility, priority, requestedSummary, patientsAffected }) {
    const cleanFacility = String(facility || "").trim();
    const cleanSummary = String(requestedSummary || "").trim();
    if (!cleanFacility || !cleanSummary) {
      return { ok: false, reason: "Facility name and requested supply summary are required." };
    }
    this.version += 1;
    const req = {
      id: `REQ-${206 + this.version}`,
      facility: cleanFacility,
      priority: priority || "P1_CRITICAL",
      requestedSummary: cleanSummary,
      patientsAffected: Math.max(1, Number(patientsAffected) || 10),
      status: "AWAITING_TRIAGE",
      submittedAt: new Date().toISOString().slice(11, 16) + " UTC"
    };
    this.requests.unshift(req);
    this.lastMutation = {
      type: "REQUEST_ADDED",
      requestId: req.id,
      facility: cleanFacility,
      timestamp: new Date().toISOString()
    };
    this._emit();
    return { ok: true, request: clone(req) };
  }
}

export function getReliefStore() {
  const g = typeof globalThis !== "undefined" ? globalThis : {};
  if (!g.__RELIEFMESH_STORE__) {
    g.__RELIEFMESH_STORE__ = new ReliefStore();
  }
  return g.__RELIEFMESH_STORE__;
}
