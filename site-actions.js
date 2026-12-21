// Registers ReliefMesh website capabilities as grounded website_* tools for the browser runtime.
// Loaded via agent-manifest.json -> actions.module.

import { getReliefStore } from "./relief-store.js";

export function registerActions(actions) {
  const store = getReliefStore();

  actions.register({
    name: "get_relief_state",
    description: "Read live ReliefMesh clinical depot stock, humanitarian corridor flood/bridge statuses, active field triage requests, staged allocation plans, and dispatched convoys.",
    effect: "read",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false
    },
    execute: () => store.getState()
  });

  actions.register({
    name: "query_depot_inventory",
    description: "Search live ReliefMesh depot SKUs by clinical keyword or SKU code and optional cold-chain requirement. Returns lot numbers, storage bands, and available unit counts.",
    effect: "read",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        query: {
          type: "string",
          maxLength: 120,
          description: "Clinical item keyword or SKU code (e.g., 'O-Negative', 'Insulin', 'Trauma', 'Water', 'Ventilator')."
        },
        coldChainOnly: {
          type: "boolean",
          description: "Set true to filter strictly to 2C-8C active cold-chain items."
        }
      }
    },
    execute: (args) => store.queryInventory(args)
  });

  actions.register({
    name: "verify_corridor_route",
    description: "Verify flood-gauge telemetry, bridge integrity, vehicle class, and travel ETA vs. 90-minute cold-chain thermal limits across humanitarian corridors.",
    effect: "read",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        destination: {
          type: "string",
          maxLength: 120,
          description: "Target hospital, trauma ward, or shelter sector."
        },
        requireColdChain: {
          type: "boolean",
          description: "True when carrying blood, plasma, or 2C-8C biologics."
        },
        preferredCorridorId: {
          type: "string",
          enum: ["C-1", "C-2", "C-3"],
          description: "Optional specific corridor ID to verify."
        }
      }
    },
    execute: (args) => store.verifyCorridor(args)
  });

  actions.register({
    name: "reserve_stock_hold",
    description: "Place a reversible stock hold on available local depot units for an emergency facility and compute any shortfall requiring peer mutual aid.",
    effect: "write",
    slyData: {
      reads: ["responder_badge_id"],
      writes: []
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["sku", "quantity", "facility"],
      properties: {
        sku: {
          type: "string",
          enum: ["BLD-ONEG-01", "TRM-LRIV-02", "BIO-INSG-03", "WTR-SOLR-04", "NEO-VENT-05"],
          description: "Depot SKU ID from website_query_depot_inventory."
        },
        quantity: {
          type: "integer",
          minimum: 1,
          maximum: 500,
          description: "Requested unit quantity."
        },
        facility: {
          type: "string",
          minLength: 1,
          maxLength: 120,
          description: "Destination clinical facility or shelter."
        }
      }
    },
    execute: (args) => store.reserveStockHold(args)
  });

  actions.register({
    name: "stage_allocation_plan",
    description: "Stage a reversible clinical supply allocation plan on the live dispatch board before final convoy release.",
    effect: "write",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["facility", "corridorId", "itemsSummary"],
      properties: {
        facility: {
          type: "string",
          minLength: 1,
          maxLength: 120,
          description: "Destination clinical facility or shelter."
        },
        priority: {
          type: "string",
          enum: ["P1_CRITICAL", "P1_COLD_CHAIN", "P2_URGENT", "P3_ROUTINE"],
          description: "Assigned clinical triage priority."
        },
        corridorId: {
          type: "string",
          enum: ["C-1", "C-2", "C-3"],
          description: "Verified open humanitarian corridor ID."
        },
        itemsSummary: {
          type: "string",
          minLength: 1,
          maxLength: 240,
          description: "Matched SKUs, quantities, and lot numbers."
        },
        peerSupplementSummary: {
          type: "string",
          maxLength: 200,
          description: "Optional federated peer clinic mutual-aid supplement."
        }
      }
    },
    execute: (args) => store.stageAllocationPlan(args)
  });

  actions.register({
    name: "dispatch_relief_convoy",
    description: "Commit and release an emergency medical relief convoy onto a verified open corridor. Irreversible operation: the browser runtime always prompts the human coordinator to review and confirm before execution.",
    effect: "irreversible",
    slyData: {
      reads: ["incident_clearance_code"],
      writes: ["incident_clearance_code"]
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["destination", "corridorId", "priority", "itemsSummary"],
      properties: {
        destination: {
          type: "string",
          minLength: 1,
          maxLength: 120,
          description: "Destination clinical facility or shelter."
        },
        corridorId: {
          type: "string",
          enum: ["C-1", "C-3"],
          description: "Verified open humanitarian corridor ID (C-1 or C-3)."
        },
        priority: {
          type: "string",
          enum: ["P1_CRITICAL", "P1_COLD_CHAIN", "P2_URGENT", "P3_ROUTINE"],
          description: "Clinical triage priority."
        },
        itemsSummary: {
          type: "string",
          minLength: 1,
          maxLength: 240,
          description: "Allocated clinical items, quantities, and lot numbers."
        },
        peerMutualAidSummary: {
          type: "string",
          maxLength: 200,
          description: "Optional mutual-aid items sourced from peer clinical network."
        }
      }
    },
    execute: (args) => store.dispatchConvoy(args)
  });

  actions.register({
    name: "get_peer_depot_surplus",
    description: "Read verified mutual-aid clinical surplus stock at St. Jude Coastal Trauma Annex (coastal_clinic_peer).",
    effect: "read",
    availability: "both",
    slyData: {
      reads: ["incident_clearance_code"],
      writes: ["mutual_aid_transfer_token"]
    },
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false
    },
    execute: () => store.getPeerDepotSurplus()
  });
}
