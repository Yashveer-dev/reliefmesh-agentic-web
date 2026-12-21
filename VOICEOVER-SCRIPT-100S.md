# ReliefMesh — 100-Second Live Human Voiceover Script (`OpenAgenticWeb_Browser_Walkthrough_100s.mp4`)

> **Hackathon Rule Compliance Note:** Official Open Agentic Web Challenge rules state the demonstration video *"must be under 2 minutes and include the Entrant explaining the Project (not AI generated)"*.
> - `OpenAgenticWeb_Browser_Walkthrough_100s.mp4` is **100.00 seconds** (`1920x1080`, `30 fps`, strictly `< 120s`) and **100% silent** (zero AI TTS audio streams).
> - Read the 5 timestamped blocks below in one natural take (~135 words per minute) while watching `OpenAgenticWeb_Browser_Walkthrough_100s.mp4`, then run the one-line `ffmpeg` command at the bottom to merge your real voice recording.

---

## Timestamped Spoken Script (Total: 100 Seconds · ~225 Words)

### `[0:00 – 0:15]` · Live ReliefMesh Workbench Overview (15s)
> "Hi, I'm Yashveer Shukla, and this is **ReliefMesh**—an open agentic disaster and clinical supply coordination website built on the **Worldwide Agentic Web MVP Profile 0.3** specification. Everything you see here—our clinical depot stock, flood corridor telemetry, and four-agent coordination network—runs as a static web app directly in the browser."

### `[0:15 – 0:35]` · `<agentic-node-inspector>` Web Component & `/agent-network.json` Spec (20s)
> "First, we built a reusable open-source **`<agentic-node-inspector>`** web component that any agentic website can drop in with one line of HTML. It audits twelve MVP conformance rules live and inspects our public **`/agent-network.json`** and **`agent-manifest.json`** files—declaring `TriageIntakeAgent`, `InventoryMatcherAgent`, `RouteVerifierAgent`, and `CrossSiteFederationAgent`, along with explicit `sly_data` private-context rules."

### `[0:35 – 1:05]` · In-Browser 4-Agent Execution, Live DOM Mutation & Runtime Confirmation (30s)
> "Back on the live dispatch board, our browser `runtime.js` works out of the box with zero API keys. When a P1 trauma emergency arrives, `TriageIntakeAgent` delegates to `InventoryMatcherAgent`—holding eighteen O-Negative blood units and twelve trauma kits right in the live DOM—while `RouteVerifierAgent` rejects the flooded Riverfront bridge and selects Highland Ridge. Next, on a cold-chain insulin shortfall, `CrossSiteFederationAgent` queries a peer clinic network. And when dispatching an irreversible relief convoy, the browser runtime—never the model—enforces explicit human confirmation before releasing the convoy."

### `[1:05 – 1:20]` · Pluggable Inference & BYOK Credential Isolation (15s)
> "For pluggable inference, visitors open **Configure LLM** to use **Mozilla Otari**, **Google Gemini**, **OpenAI**, **Anthropic Claude**, or a local **WebLLM or Ollama** endpoint. Under Tenet Three, the visitor's API key stays in origin-scoped browser storage and goes strictly to their chosen router—never to our host or peer sites."

### `[1:20 – 1:40]` · Cross-Site Peer Discovery, Consent Gate & External JSON-RPC Caller (20s)
> "Finally, in our Cross-Site Federation Lab, contacting a peer network triggers the visitor origin consent gate—proving private responder secrets and BYOK keys are blocked while fetching and running the peer graph locally. And external agentic sites can discover and invoke ReliefMesh live over `postMessage` JSON-RPC. Thank you!"

---

## One-Command Real Voice Muxing (`ffmpeg`)

Record your voice reading the script above into `my_voice.m4a` (or `.wav`), place it in this folder, and run:

```powershell
ffmpeg -y -i OpenAgenticWeb_Browser_Walkthrough_100s.mp4 -i my_voice.m4a -t 100 -c:v copy -c:a aac -b:a 192k -shortest OpenAgenticWeb_Final_With_Voice_100s.mp4
```
