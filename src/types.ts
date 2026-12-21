export interface ProviderPreset {
  id: string;
  label: string;
  baseUrl: string;
  defaultModel: string;
  wireFormat: string;
  requiresKey: boolean;
}

export interface TraceEvent {
  id: string;
  kind?: string;
  phase: string;
  ts: number;
  agent?: string;
  tool?: string;
  network?: string;
  router?: string;
  resultPreview?: string;
  error?: string;
  keys?: string[];
  [key: string]: unknown;
}

export interface AgenticRuntimeInstance {
  originUrl: string;
  trace: {
    events: TraceEvent[];
    subscribe(fn: (evt: TraceEvent, all: TraceEvent[]) => void): () => void;
    clear(): void;
  };
  actions: {
    register(def: Record<string, unknown>): string;
    get(name: string): any;
    list(): any[];
  };
  manifest: any;
  topNetwork: any;
  topEntry: any;
  slyData: Record<string, unknown>;
  llmConfig: {
    providerId: string;
    baseUrl: string;
    model: string;
    apiKey: string;
    wireFormat: string;
  };
  configureLlm(opts: {
    providerId?: string;
    baseUrl?: string;
    model?: string;
    apiKey?: string;
    persist?: boolean;
  }): { providerId: string; baseUrl: string; model: string; hasKey: boolean };
  clearLlmCredentials(): { providerId: string; baseUrl: string; model: string; hasKey: boolean };
  loadTopNetwork(networkName?: string): Promise<any>;
  resetConversation(): void;
  runTurn(
    userText: string,
    opts?: { slyData?: Record<string, unknown>; onDelta?: ((chunk: string) => void) | null }
  ): Promise<{ text: string; slyData: Record<string, unknown>; agentCalls: number; remoteCalls: number }>;
  invokePeerNetwork(opts: Record<string, unknown>): Promise<string>;
}

export interface RuntimeModule {
  PROVIDER_PRESETS: Record<string, ProviderPreset>;
  AgenticWebRuntime: new (opts?: {
    originUrl?: string;
    onActionConfirm?: (proposal: {
      action: string;
      origin: string;
      effect: string;
      arguments: Record<string, unknown>;
    }) => Promise<boolean>;
    onConsent?: (info: {
      peerLabel: string;
      peerOrigin: string;
      networkUrl: string;
      requestPreview: string;
      forwardedSlyKeys: string[];
      blockedSlyKeys: string[];
    }) => Promise<"allow" | "always" | "decline">;
  }) => AgenticRuntimeInstance;
  filterSlyData(slyData: Record<string, unknown>, rule: unknown): Record<string, unknown>;
  attachWebAgentRpcHost(
    runtime: AgenticRuntimeInstance,
    opts?: { onExternalCall?: (log: Record<string, unknown>) => void }
  ): () => void;
}

export interface StoreModule {
  getReliefStore(): {
    reset(): void;
    subscribe(fn: (state: any) => void): () => void;
    getState(): any;
    reserveStockHold(args: { sku: string; quantity: number; facility: string }): any;
    checkConvoyDispatch(args: Record<string, unknown>): any;
    submitManualTriageRequest(args: {
      facility: string;
      priority: string;
      requestedSummary: string;
      patientsAffected?: number;
    }): any;
  };
}

export interface ActionsModule {
  registerActions(registry: any): void;
}
