// ReliefMesh Cross-Site Action Bridge
// Shares strictly read-only clinical supply & corridor availability actions with caller agentic websites via postMessage JSON-RPC 2.0.

const PUBLIC_DEPOT_SUMMARY = {
  depotId: "RM-CENTRAL-01",
  depotName: "ReliefMesh Central Clinical Depot",
  updatedAt: "2026-12-22T08:00:00Z",
  sharedSurplus: [
    { sku: "BLD-ONEG-01", name: "O-Negative Packed RBC (Leukoreduced)", availableUnits: 34, storage: "2C-6C Cold Chain", lot: "LOT-26-884A" },
    { sku: "TRM-LRIV-02", name: "Lactated Ringer's IV Trauma Surgical Kit", availableUnits: 48, storage: "Ambient 15C-25C", lot: "LOT-26-419K" },
    { sku: "BIO-INSG-03", name: "Insulin Glargine 100U/mL Cold-Chain Vial", availableUnits: 28, storage: "2C-8C Cold Chain", lot: "LOT-26-902C" },
    { sku: "WTR-SOLR-04", name: "Solar Ultrafiltration Water Unit (500L/hr)", availableUnits: 19, storage: "Ambient Rugged", lot: "LOT-26-112W" },
    { sku: "NEO-VENT-05", name: "Neonatal Portable Ventilator Circuit Pack", availableUnits: 14, storage: "Sterile Sealed", lot: "LOT-26-550N" }
  ],
  openCorridors: [
    { id: "C-1", name: "Highland Ridge Medical Corridor", status: "OPEN", etaMinutes: 38, coldChainSafe: true },
    { id: "C-2", name: "Riverfront Truss Bridge Route", status: "FLOODED_CLOSED", etaMinutes: null, coldChainSafe: false },
    { id: "C-3", name: "Eastern Causeway Amphibious Lane", status: "ADVISORY_OPEN", etaMinutes: 64, coldChainSafe: true }
  ]
};

export function registerActions(registry) {
  registry.register({
    name: "get_relief_state",
    description: "Read public ReliefMesh clinical depot stock levels and open humanitarian corridor telemetry.",
    effect: "read",
    availability: "bridge",
    callerOrigins: ["*"],
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false
    },
    execute: () => PUBLIC_DEPOT_SUMMARY
  });

  registry.register({
    name: "get_peer_depot_surplus",
    description: "Read St. Jude Coastal Trauma Annex mutual-aid surplus stock for cross-site clinical federation.",
    effect: "read",
    availability: "bridge",
    callerOrigins: ["*"],
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false
    },
    execute: () => ({
      peerDepotId: "STJ-COASTAL-02",
      peerDepotName: "St. Jude Coastal Trauma Annex",
      mutualAidStatus: "ACTIVE_GREEN",
      surplusItems: [
        { sku: "BIO-INSG-03", name: "Insulin Glargine 100U/mL Cold-Chain Vial", surplusUnits: 40, storage: "2C-8C Certified", lot: "STJ-26-771I", pickupBay: "Bay 3 Cold Dock" },
        { sku: "BLD-ONEG-01", name: "O-Negative Packed RBC (Leukoreduced)", surplusUnits: 16, storage: "2C-6C Certified", lot: "STJ-26-309B", pickupBay: "Bay 1 Blood Bank" },
        { sku: "PLM-FDPL-06", name: "Freeze-Dried AB Universal Plasma", surplusUnits: 30, storage: "Ambient Field Ready", lot: "STJ-26-640P", pickupBay: "Bay 2 Triage" }
      ],
      sly_data: {
        mutual_aid_transfer_token: "MAT-STJ-2027-VERIFIED"
      }
    })
  });
}

if (typeof window !== "undefined") {
  window.addEventListener("message", (event) => {
    const data = event.data;
    if (!data || data.jsonrpc !== "2.0" || typeof data.method !== "string") return;
    if (data.method === "agentic.bridge.ping" || data.method === "agentic.bridge.readState") {
      event.source?.postMessage(
        {
          jsonrpc: "2.0",
          id: data.id ?? null,
          result: {
            bridge: "reliefmesh-action-bridge/v1",
            origin: window.location.origin,
            sharedActions: ["get_relief_state", "get_peer_depot_surplus"],
            snapshot: PUBLIC_DEPOT_SUMMARY
          }
        },
        event.origin === "null" ? "*" : event.origin
      );
    }
  });
}
