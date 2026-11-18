# Video Production Discovery Report

**Research date:** 2026-11-18  
**Scope:** GitHub projects for creating, editing, animating, rendering, enhancing, or publishing videos.  
**Environment target:** Windows 11, Ryzen 7 7445HS, RTX 3050 4GB VRAM, 16GB RAM; cloud APIs are acceptable, but recurring costs should be limited.

> **Research caveat:** This is a source/README and GitHub-metadata review, not a local installation or execution test. Feature claims attributed to repositories are based on their documentation and checked implementation structure where available. Always verify current provider pricing, model licenses, platform API policies, and repository status before production use. GitHub discovery is noisy: many newly indexed repositories make ambitious claims without proof. Scores therefore consider verifiability and limitations, not just feature lists.

## Executive Summary

For this PC and cinematic narrated storytelling, the strongest practical approach is **script-first, voice-timed, illustrated scenes with controlled motion**, rendered with FFmpeg or Remotion. Avoid relying on local text-to-video diffusion as the default: 4GB VRAM and 16GB RAM are restrictive for current video models, even with quantization/offload. Use cloud generation selectively for hero shots, or generate still images and animate them with pans, zooms, parallax, and transitions locally.

### Recommended first choices

1. **[Scenecraft](https://github.com/Varun1019/Scenecraft)** — best fit for a Windows script → scenes → narration → synchronized subtitles → FFmpeg video workflow, with agent/MCP support and local/cloud choices.
2. **[Automated Video Generator](https://github.com/itsPremkumar/Automated-Video-Generator)** — broadest all-in-one local stock-footage pipeline and agent interface; inspect provider/licence details and voicebox GPU behavior.
3. **[anything2video](https://github.com/solplum/anything2video)** — unusually rich cinematic/illustrated Remotion production system, editable projects, visual style samples, and human review checkpoints; very new and Chinese-first documentation.
4. **[AI Shorts Autopilot](https://github.com/NoobSaifii/ai-shorts-autopilot)** — actual illustrated, narrated, captioned, multi-platform automation design, but verify all free quotas, GitHub Actions terms, API policies, and production claims.
5. **[Content Machine](https://github.com/45ck/content-machine)** — local-first, agent-oriented short-form production system with inspectable assets, review gates, rights tracking, and rendering tools; more a production harness than a single-click video app.

---

# Top 25 Repositories Worth Investigating

Scores use the requested weights: video production usefulness (25), output quality (20), automation (20), cost effectiveness (15), maintenance/reliability (10), and integration potential (10). The table ranks projects by fit to this user’s stated requirements; scores are reasoned estimates, not benchmark results.

| Rank | Project | Best use | License / cost caveat | Windows / hardware fit | Score | Classification |
|---:|---|---|---|---|---:|---|
| 1 | [Scenecraft](https://github.com/Varun1019/Scenecraft) | Script-to-video, voice, subtitles, visual assets, FFmpeg | MIT; Kokoro/Piper local, Edge TTS, paid options; Flow browser generation subject to account/limits | Windows documented; render is CPU-friendly; 4GB GPU not required | **93** | Essential |
| 2 | [Automated Video Generator](https://github.com/itsPremkumar/Automated-Video-Generator) | Local stock footage, narration, captions, Remotion, batch/MCP | MIT; free sources/defaults, optional provider keys and paid social posting | Windows installer; local rendering; optional AI image/video generation is GPU-heavy | **91** | Essential |
| 3 | [anything2video](https://github.com/solplum/anything2video) | Cinematic illustrated storytelling, motion graphics, style consistency | MIT project; inspect third-party asset licenses; some AI assistant/API/render costs | Node/Remotion and FFmpeg; likely okay for code-rendering, AI imagery can be cloud | **90** | Excellent |
| 4 | [AI Shorts Autopilot](https://github.com/NoobSaifii/ai-shorts-autopilot) | Daily faceless shorts with scripts, images, TTS, captions, upload | MIT; relies on free-tier quotas and social credentials; “$0” is not guaranteed long-term | GitHub Actions or local Python; no local GPU needed in default cloud-assisted route | **87** | Excellent |
| 5 | [Content Machine](https://github.com/45ck/content-machine) | Coding-agent-driven production, reviewable artifacts, short-form pipelines | MIT; dependency/API costs vary; very large project and active issue backlog | Node/Remotion/FFmpeg; local rendering; agent model charges possible | **86** | Excellent |
| 6 | [Footage Retrieval Automation](https://github.com/mthariqd/footage-retrieval-automation) | Match narration sentences to local stock clips semantically | Licence not declared in GitHub metadata; Kokoro/Whisper/model licenses apply | Windows documented; CUDA recommended, CPU possible but slow; 4GB VRAM tight | **83** | Excellent, license caution |
| 7 | [ViralCutter](https://github.com/RafaelGodoyEbert/ViralCutter) | Long-video-to-shorts, highlight extraction, face tracking, captions | Verify repo license before reuse; Gemini free tier or paid APIs; local models available | Windows documented; CUDA/InsightFace stack; 4GB VRAM may limit GPU workloads | **82** | Excellent / Beta |
| 8 | [ComfyUI Animation Nodes and Workflows](https://github.com/Isi-dev/ComfyUI_Animation_Nodes_and_Workflows) | AnimateDiff workflows, image/video movement, background changes | No license metadata found; underlying models have separate terms | Windows via ComfyUI; VRAM is the bottleneck; 4GB only for reduced workflows | **80** | Interesting |
| 9 | [video-creator](https://github.com/IngridSlytherin/video-creator) | YouTube Shorts and long videos from topic/script and stock media | MIT; Claude Code requires a plan for ideation/script assistance; free Pexels/Pixabay keys | Explicit Windows guide; CPU/local render; no local generation GPU required | **80** | Excellent |
| 10 | [ai-video-generator](https://github.com/bekircancsc/ai-video-generator) | Clean Remotion vertical template with voice-timed scenes and captions | No licence metadata found; Groq free quota can change and speech model terms must be accepted | Node 22; FFmpeg optional for loudness; CPU/Chromium render | **79** | Interesting |
| 11 | [reactionflow](https://github.com/VegaAlbert/reactionflow) | Scripted reaction shorts from clips, narration, avatar, FFmpeg | Verify license and provider pricing; Claude/ElevenLabs/Replicate are paid or quota-based | Python/FFmpeg; cloud APIs reduce GPU needs | **77** | Interesting |
| 12 | [anything2video audio-engine](https://github.com/solplum/anything2video/tree/main/audio-engine) | Deterministic generated score, sound effects, cue synchronization, loudness QC | MIT repository; inspect sample assets/third-party notices | CPU-oriented NumPy/Numba; highly suitable | **77** | Hidden gem |
| 13 | [ai-youtube-automation](https://github.com/shoaibriazdev/ai-youtube-automation) | End-to-end YouTube video generation and upload | License/provider claims need verification; “zero API keys” claim should be audited | Python, likely local/cloud mix; unknown GPU demand | **74** | Experimental |
| 14 | [shorts_Pipeline](https://github.com/KunalSiyag/shorts_Pipeline) | Topic-to-short with scenes, voice, captions, assembly | Verify license and provider cost; sparse project evidence | Python/FFmpeg; likely modest local requirements if using hosted services | **73** | Experimental |
| 15 | [Video Factory](https://github.com/jiay123/video-factory) | Multi-agent short-form production with Remotion templates | License/provider status needs verification; repo’s claimed 38 episodes are self-reported | Node/Remotion; local browser rendering | **73** | Interesting |
| 16 | [motion-studio](https://github.com/manoharkharvi43/motion-studio) | Topic to research, script, visuals, voice, sound, render, packaging | Licence and API fees need verification; newly discovered | TypeScript; likely CPU render plus cloud generation | **72** | Experimental |
| 17 | [ComfyUI VideoFX Suite](https://github.com/CoderMayne/ComfyUI_VideoFX_Suite) | Batch visual effects, color grading, post-processing | MIT; local ComfyUI model and GPU costs are hardware/electricity | Windows possible via ComfyUI; 4GB VRAM suitability needs node-specific testing | **71** | Experimental |
| 18 | [yt-automation-wf](https://github.com/udezueoluomachi/yt-automation-wf) | Shorts workflow using Google Flow, Google AI Studio, Remotion | Google services have changing free tiers and account requirements; inspect code/license | Windows/Node likely; cloud generation avoids local GPU | **70** | Experimental |
| 19 | [mjj-ai-studio](https://github.com/pkp666/mjj-ai-studio) | Storyboard and visual workflow studio with ComfyUI | MIT; model licenses and any hosted API fees separate | Browser/ComfyUI; local inference constrained by 4GB | **70** | Experimental |
| 20 | [AI Video Workflow](https://github.com/shengdabai/AI-Video-Workflow) | Script → shots → review → YouTube with queue/dashboard | License and provider costs require checking; limited public proof | Python; cloud can handle generation, local render feasible | **69** | Experimental |
| 21 | [money-printer-turbo fork](https://github.com/ermradulsharma/money-printer-turbo) | Topic-to-video from stock, TTS, subtitles, and FFmpeg | Check fork license and upstream notices; model/API fees depend on setup | Python/FFmpeg; local rendering | **68** | Interesting, fork diligence |
| 22 | [LTX-2.3 T2V/I2V ComfyUI workflows](https://github.com/fukkun2705-commits/LTX-2.3_T2V-I2V_WorkFlow) | Prompt/image-to-video and first/last-frame workflow examples | MIT workflow repo; LTX model has separate terms | ComfyUI; 4GB VRAM is not a realistic comfortable generation target without offload/quantization | **67** | Experimental |
| 23 | [AnimeVideoStyleTransfer](https://github.com/SirongHuang/AnimeVideoStyleTransfer) | Stable Diffusion + ControlNet + AnimateDiff stylization | MIT repository; model licenses separate | Old workflow; local NVIDIA GPU; maintenance concerns and VRAM limits | **65** | Experimental / stale |
| 24 | [ai-video-platform](https://github.com/Jpatel47/ai-video-platform) | Architecture sketch for model-routed text-to-animation | MIT, but README explicitly says video/audio/render stages are simulated | Windows possible but not a working complete renderer | **42** | Not recommended as a production tool |
| 25 | [Scenecraft-related Google Flow MCP](https://github.com/sda456456/mcp-google-flow) | Agent access to Google Flow web generation | License and service terms need verification; browser UI automation risk | Browser/cloud; no GPU | **60** | Experimental; use cautiously |

## Top 10 Hidden Gems

These are smaller or less obvious finds with a useful technical idea. “Hidden gem” does not mean production-verified.

1. **[Scenecraft](https://github.com/Varun1019/Scenecraft)** — unusually practical end-to-end CLI, local demo, resumable stages, voice-timed subtitles, Windows and Antigravity/MCP integration. Repo is very new, so treat as early-stage despite impressive docs and active commits.
2. **[anything2video](https://github.com/solplum/anything2video)** — dozens of visual style directions and real previews; code-driven Remotion scenes, editable production artifacts, review steps, cue choreography, and a custom deterministic soundtrack engine. Fresh project; evaluate before depending on it.
3. **[Footage Retrieval Automation](https://github.com/mthariqd/footage-retrieval-automation)** — semantically matches each script sentence to clips, uses subtitle word boundaries for timing, and resumes stages. Valuable cinematic B-roll idea; license is absent and local embedding/Whisper models add memory pressure.
4. **[Content Machine](https://github.com/45ck/content-machine)** — agent-facing workflows and deterministic runtime tools separate planning from execution; inspectable run artifacts and source-rights/provenance concepts are strong. It is not a fully autonomous text-to-video model.
5. **[AI Shorts Autopilot](https://github.com/NoobSaifii/ai-shorts-autopilot)** — demonstrates a broader practical pipeline: parallel scene production, Kokoro, image generation, word-synced subtitles, audio ducking, resume state, and social uploads. The “free 24/7” economics depend on free-tier policies and account limits.
6. **[anything2video audio-engine](https://github.com/solplum/anything2video/tree/main/audio-engine)** — audio recipes, cue-synchronized SFX, loudness and true-peak checks, deterministic generation. A reusable capability missing from many video generators.
7. **[Video Factory](https://github.com/jiay123/video-factory)** — multi-agent role cards and ledger loop plus two Remotion template lines; inspect sample videos and test repeatability before adoption.
8. **[reactionflow](https://github.com/VegaAlbert/reactionflow)** — combines edited source clips, generated narration and animated avatar overlays into vertical reaction videos. Provider costs and rights for source footage require scrutiny.
9. **[ComfyUI Animation Nodes and Workflows](https://github.com/Isi-dev/ComfyUI_Animation_Nodes_and_Workflows)** — simple but reusable compositing/motion nodes (pan, background replacement, portrait walk, LivePortrait workflows). License is missing and workflow dependencies can drift.
10. **[VideoFX Suite](https://github.com/CoderMayne/ComfyUI_VideoFX_Suite)** — targeted video post-processing nodes may be easier to reuse than adopting another full pipeline; MIT, but young and GPU behavior needs testing.

---

# Best Options by Production Need

## Best free/open-source AI video generation options

A fully local generative video model is not a good default on a 4GB RTX 3050. Treat local video generation as experiments at low resolution, low frame count, quantized/offloaded models, or remote/cloud inference. Separate the **tool’s license** from the **model’s license**.

- **ComfyUI**: [Repository](https://github.com/comfyanonymous/ComfyUI). Flexible visual graph runner for local models and hosted/custom nodes. The application is free/open source; each checkpoint, LoRA, custom node, and remote service has its own license and costs. Best for reproducible experiments and external GPU/API connections.
- **LTX-2 workflows**: [workflow repository](https://github.com/fukkun2705-commits/LTX-2.3_T2V-I2V_WorkFlow). Provides T2V, I2V, and first/last-frame examples; it is a workflow, not an inexpensive hosted service. A 4GB VRAM card is likely inadequate for comfortable generation without substantial compromises.
- **Google Flow via Scenecraft**: [Scenecraft](https://github.com/Varun1019/Scenecraft). Browser bridge to an external generation product; avoids local GPU requirements, but availability, quotas, subscription terms, and browser automation compatibility may change.
- **AI Shorts Autopilot image route**: [AI Shorts Autopilot](https://github.com/NoobSaifii/ai-shorts-autopilot). Cloud image creation combined with local/CI assembly; check current Cloudflare quotas and image model terms.
- **Automated Video Generator optional local provider integrations**: [repository](https://github.com/itsPremkumar/Automated-Video-Generator). ComfyUI/CogVideoX/AnimateDiff are optional and have separate model/hardware requirements; use its stock media default for the practical 4GB path.

“Free” means no purchase price for the software itself; it does not guarantee unlimited API use, free GPU time, commercial rights, or stable access.

## Best script-to-video tools

1. **Scenecraft** — cleanest storyboard/scene and voice-first workflow; local TTS and FFmpeg with optional cloud imagery.
2. **Automated Video Generator** — mature breadth: stock media, TTS, verification, captions, Remotion, batch generation, and MCP/CLI interfaces.
3. **anything2video** — highest visual ambition for illustrated, designed scenes and cinematic motion; better for directed videos than fully hands-off output.
4. **AI Shorts Autopilot** — strongest “factory” structure for daily content and publishing, but free quotas need ongoing validation.
5. **Footage Retrieval Automation** — particularly useful when scene-matched stock footage is preferable to generated stills.
6. **video-creator** — functional Windows-first route using stock footage and Remotion; relies on Claude Code for some topic/script features and is best suited to factual topics with abundant stock.
7. **ai-video-generator** — good small, readable Remotion implementation. It uses Groq for script, speech and transcription; API quota and service conditions apply.

## Best anime and cinematic animation tools

- **ComfyUI + AnimateDiff / image-to-video workflows**: most flexible route to stylized or anime shots, but model compatibility, consistency and 4GB VRAM are substantial constraints. Prefer one or two hero clips rather than every scene.
- **[AnimeVideoStyleTransfer](https://github.com/SirongHuang/AnimeVideoStyleTransfer)**: a ComfyUI workflow for stylizing existing footage. It is old and not actively maintained; treat as a reference, not a dependable pipeline.
- **[ComfyUI Animation Nodes and Workflows](https://github.com/Isi-dev/ComfyUI_Animation_Nodes_and_Workflows)**: practical motion from still images and image/video composites; verify license and custom-node compatibility.
- **[anything2video](https://github.com/solplum/anything2video)**: deterministic Remotion illustration and motion graphics across many styles, not generative character animation. This is a more realistic way to get consistent story imagery on this hardware.
- **Scenecraft**: cinematic pan/zoom and scene assembly on generated or user-provided stills; a strong low-VRAM option.

For persistent characters, keep an approved character reference sheet and reuse a consistent image workflow or fixed 2D assets. Pure prompt-only diffusion across multiple shots does not reliably preserve identity.

## Best narration and audio tools

- **Kokoro-82M / kokoro-onnx**: [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx). Lightweight local TTS, useful for offline narration. Verify the model’s current license and commercial-use terms. CPU inference avoids spending scarce 4GB VRAM.
- **Piper**: [Piper](https://github.com/rhasspy/piper). Lightweight local neural TTS; voice models have their own licensing and quality varies by language/voice.
- **Edge-TTS**: [edge-tts](https://github.com/rany2/edge-tts). Easy access to Microsoft neural voices with no local model, but it is a cloud service interface rather than an unrestricted offline voice model; service availability/terms can change.
- **Whisper**: [OpenAI Whisper](https://github.com/openai/whisper) or [faster-whisper](https://github.com/SYSTRAN/faster-whisper). Local transcription; CPU is possible but slower. Use lower-size models for 16GB RAM.
- **Stable-ts**: [jianfch/stable-ts](https://github.com/jianfch/stable-ts). Word-level timestamp alignment suited to karaoke captions. CUDA may help but is not required.
- **anything2video audio-engine**: [audio-engine](https://github.com/solplum/anything2video/tree/main/audio-engine). Deterministic music/SFX composition and loudness QC; unique low-cost soundtrack option.
- **AI Shorts Autopilot audio design**: music ducking, mood mapping and loudness normalization in an integrated workflow; inspect bundled asset attribution before commercial reuse.

Voice cloning should only be used with the recorded speaker’s informed consent and documented rights. Avoid cloning public figures or another person without authorization.

## Best automated editing and rendering tools

- **FFmpeg**: [FFmpeg](https://github.com/FFmpeg/FFmpeg). Fundamental transcoding, muxing, filters, subtitles, loudness and batch processing. Free/libre with LGPL/GPL build-dependent obligations; verify the exact binary build and codecs before redistribution.
- **Remotion**: [Remotion](https://github.com/remotion-dev/remotion). Code-driven React video composition with render APIs and templates. Its licensing is not simply “open-source for all commercial use”: check current individual/company license thresholds and terms.
- **Scenecraft**: FFmpeg-based local scene assembly, pan/zoom, subtitles, resume and quality validation.
- **Automated Video Generator**: Remotion rendering, stock sourcing, batch processing, cache/resume, desktop UI and MCP tools.
- **ViralCutter**: highlight selection, WhisperX transcription, dynamic subtitles, face tracking and XML export. It is alpha according to its README and has not shipped direct platform uploads in the inspected roadmap.
- **Content Machine**: structured and inspectable rendering workflow for agents; not a traditional timeline editor.
- **Footage Retrieval Automation**: sentence-to-clip semantic matching and sentence-duration timing; license absent, so reuse only after resolving it.

## Best complete production pipelines

| Pipeline | What it covers | Main caveat |
|---|---|---|
| [Scenecraft](https://github.com/Varun1019/Scenecraft) | Script/idea → scene plan → narration/subtitles → visuals → FFmpeg MP4, agent/MCP | New repository; Flow visuals rely on browser account/session and current service access |
| [Automated Video Generator](https://github.com/itsPremkumar/Automated-Video-Generator) | Script/JSON → stock media → narration → captions → Remotion MP4; batch, AI verification, MCP | Large feature surface; check optional providers, 4GB GPU limits, service terms, and actual output quality |
| [anything2video](https://github.com/solplum/anything2video) | Research/material → script → storyboard → voice/music → coded animation → render and editable project | Highly new, many styles; agent and model costs are outside MIT software license |
| [AI Shorts Autopilot](https://github.com/NoobSaifii/ai-shorts-autopilot) | Topic queue → LLM script → Kokoro TTS + generated scenes → FFmpeg/captions/music → uploads | Depends on quotas, platform APIs and public GitHub Actions economics; review before unattended publishing |
| [video-creator](https://github.com/IngridSlytherin/video-creator) | Topic radar → script → stock footage → neural voice → captions/graphics → video package | Stock footage limits subject matter; Claude plan is needed for some features |
| [Content Machine](https://github.com/45ck/content-machine) | Agent-directed flow from brief to script/audio/visuals/captions/render/review | A production harness and skills package, not a guaranteed image/video generation service |
| [Footage Retrieval Automation](https://github.com/mthariqd/footage-retrieval-automation) | Script sentences + voice + SRT → semantically matched stock clips → hardsub video | No license file in metadata; GPU-recommended Whisper and local embedding model |

---

# Tools That Work Well Together

## Recommended low-cost illustrated storytelling stack

- **Planning and scene schema:** Scenecraft, or a structured JSON storyboard inspired by its CLI/MCP contract.
- **Visual assets:** cloud image generation for scene stills, or properly licensed stock via Openverse/Wikimedia/Internet Archive. Use ComfyUI only for local experiments that fit VRAM.
- **Voice:** Kokoro ONNX on CPU; Edge TTS as a convenient online fallback; paid voice API only when a specific production needs it.
- **Timing:** Faster-Whisper or Stable-ts word timestamps, or the chosen TTS provider’s alignment if verified.
- **Motion:** FFmpeg pan/zoom and transitions for lightweight parallax-like motion; Remotion for titles, diagrams, maps, overlays and reusable layouts.
- **Assembly:** FFmpeg for final mux, audio mix, subtitles and encode; optionally Remotion for all graphics/composition.
- **Quality checks:** validate decode, duration, audio peak/loudness, missing assets and subtitle bounds before publish.
- **Publishing:** YouTube Data API or a supported publishing service, with manual approval for the first runs and explicit upload credentials.

## Remotion vs FFmpeg

Use **Remotion** for declarative graphics, reusable templates, diagrams, animated captions, and consistent compositions. Use **FFmpeg** for final encoding, audio filters/mix, subtitle burn-in, transcoding and validation. Avoid rendering an entire long-form video through multiple unnecessary encode passes: keep intermediate assets lossless or high quality, and do one final encode where practical.

## Agent integration

- Scenecraft MCP exposes discrete doctor, visuals, narrate, subtitles, assemble and validate actions. This maps cleanly to agent tools with approval between planning and publish.
- Automated Video Generator offers a broad MCP catalog. Its README says write/mutation tools are disabled by default; enable write permissions only in a dedicated trusted workspace after reviewing tool scope.
- Content Machine is purpose-built for coding-agent workflows and preserves artifacts for human review.
- Google Antigravity/OpenCode can orchestrate these tools through MCP or CLI adapters, but keep secrets outside prompts and never grant an agent unbounded filesystem or publish access.

---

# Recommended Production Architecture for Your PC

## Hardware-aware choices

Your RTX 3050 has **4GB VRAM**, so treat it as an accelerator for light image processing, FFmpeg NVENC, and small inference—not as a reliable host for high-quality modern video diffusion. 16GB system RAM also argues for serial generation, caching, and using cloud APIs for heavy media models. On this system:

- Keep TTS, audio mixing, Remotion graphics and FFmpeg local.
- Prefer still-image scene generation in the cloud or licensed image libraries.
- Animate stills with controlled camera moves rather than rendering every scene through video diffusion.
- Use only a few cloud-generated I2V shots as emphasis where they meaningfully improve storytelling.
- Process scenes sequentially or with small concurrency; avoid parallel heavy model downloads/inference.
- Cache script, voice, subtitle, image, and render stages so editing one scene does not regenerate the whole video.

## End-to-end workflow

### 1. Written script → fact-checked narration-ready script

**Recommended:** your preferred LLM or the script stage in Scenecraft/Automated Video Generator.  
Produce structured script data, not just prose:

```json
{
  "title": "Story title",
  "aspectRatio": "16:9",
  "scenes": [
    {
      "id": "scene-001",
      "narration": "Narration written for speech.",
      "visualPrompt": "Scene-specific composition and lighting.",
      "cameraMove": "slow_push_in",
      "durationHintSeconds": 7,
      "sourceNotes": []
    }
  ]
}
```

Require human approval of claims, script and scene list before asset generation. For factual or historical videos, store source URLs and claim notes.

### 2. Scene planning → storyboard and continuity

**Recommended:** Scenecraft scene breakdown or anything2video’s style/workflow concepts.  
Generate one shot card per spoken beat with: framing, subject, action, environment, palette, time of day, camera movement, transition, character reference, and asset rights/source. Establish a visual style bible and reusable character sheet; do not rely on every prompt independently to reproduce a character.

### 3. Visual generation → illustrated images and optional motion clips

**Recommended default:** one image per scene from a cloud image service with a free quota, or licensed stock for real-world factual topics.  
For locally generated visuals, use ComfyUI with low-resolution/static-image workflows first. Do not expect dependable full-resolution video generation on 4GB VRAM. Generate multiple candidate stills, run a visual relevance check, and select one before animation.

### 4. Narration → local speech synthesis

**Recommended:** Kokoro ONNX locally on CPU; Edge TTS as a fallback.  
Synthesize narration per scene (not only as one long file). Store WAV/MP3 and metadata per scene. Keep a version/hash of each voice file so changing one line only regenerates that scene’s audio.

### 5. Animation → subtle, controlled movement

**Recommended:** FFmpeg zoom/pan (Ken Burns) for still scenes and Remotion for richer camera, title, diagram and UI animation.  
Use short cross-dissolves and motion matched to narrative. For a few high-value scenes, optionally request cloud I2V clips. ComfyUI motion workflows can be tested locally, but not assumed viable at production resolution on this GPU.

### 6. Video assembly → timeline and sound design

**Recommended:** Remotion for designed composition; FFmpeg for media assembly and final encode.  
Use scene durations derived from actual narration. Mix background music below dialogue with ducking; add SFX on explicit visual cue timestamps. The anything2video audio-engine is a reference for deterministic cue-synchronized SFX and loudness QC.

### 7. Subtitles → word-timed captions and sidecar

**Recommended:** Faster-Whisper/Stable-ts word timestamps or trusted provider alignment, then render ASS/SRT captions.  
Keep an SRT or VTT sidecar for YouTube and optionally burn styled subtitles into the video. Validate no overlapping captions, out-of-frame text, or subtitle drift.

### 8. Final YouTube video → validation, thumbnail and publish

**Recommended:** FFmpeg final encode plus automated file checks; upload through official YouTube Data API or manual YouTube Studio until the pipeline is proven.  
Check codec, aspect ratio, frame rate, duration, audio loudness/true peak, decode errors, caption sidecar, thumbnail dimensions, metadata, source/asset licenses, and synthetic-content disclosure. Require explicit human approval before publishing.

## Communication contract between stages

Use a project folder with deterministic, resumable artifacts:

```text
project/
  brief.md
  sources.json
  script.json
  storyboard.json
  assets/
    images/scene-001.png
    audio/scene-001.wav
    captions/scene-001.json
  timeline.json
  captions/final.srt
  audio/final-mix.wav
  renders/preview.mp4
  renders/final.mp4
  thumbnail.jpg
  provenance.json
  manifest.json
```

Each stage should accept a manifest and produce a manifest with status, input hashes, tool/model/version, license/source fields, output paths, and errors. This enables safe retries and tools from Python, Node.js, MCP, Antigravity, OpenCode, or a simple CLI to interoperate without tightly coupling their internals.

## Practical starter recommendation

Start by evaluating **Scenecraft** and **Automated Video Generator** with short non-sensitive test scripts and locally stored outputs. Compare one identical 30–60 second story on:

- relevance and continuity of visuals,
- narration quality and pronunciation,
- caption timing,
- output render quality and runtime,
- API usage and cost,
- Windows reliability,
- ease of resuming after editing one scene.

Then use **anything2video** for inspiration or a separate cinematic/illustrated style lane, and **Content Machine** if agent workflow, provenance, source tracking and review gates are priorities. Avoid publishing unattended until credentials, platform policies, copyright provenance, and generated-content disclosure are handled.

---

# License, Pricing, and Reliability Notes

- **MIT project license does not license upstream AI models, music, images, voices, fonts, or generated assets.** Audit those separately.
- **No license file means no permission to reuse.** In particular, Footage Retrieval Automation and some newly discovered repositories need license clarification before code reuse.
- **Remotion commercial terms can depend on team size/use.** Check current official Remotion licensing before using at a company scale.
- **“Free tier” is quota-based and changeable.** Google, Groq, Cloudflare, Pexels/Pixabay, and social platforms may change quotas, policies or access.
- **Social uploads require credentials and platform compliance.** Publishing API access can be restricted, and browser-based automation may be fragile or disallowed.
- **Abandoned or demo-only projects:** AI Video Platform explicitly simulates video/audio/render stages and should not be selected as a production renderer. AnimeVideoStyleTransfer is old; use only as a workflow reference.
- **Unverified claims:** sample videos, number of “quality checks,” and “production-ready” labels are repository assertions. Review outputs, tests, failure handling and recent commits yourself before relying on them.

## Research Source Links

- [Scenecraft repository](https://github.com/Varun1019/Scenecraft)
- [Automated Video Generator repository](https://github.com/itsPremkumar/Automated-Video-Generator)
- [anything2video repository](https://github.com/solplum/anything2video)
- [AI Shorts Autopilot repository](https://github.com/NoobSaifii/ai-shorts-autopilot)
- [Content Machine repository](https://github.com/45ck/content-machine)
- [Footage Retrieval Automation repository](https://github.com/mthariqd/footage-retrieval-automation)
- [ViralCutter repository](https://github.com/RafaelGodoyEbert/ViralCutter)
- [ComfyUI Animation Nodes and Workflows repository](https://github.com/Isi-dev/ComfyUI_Animation_Nodes_and_Workflows)
- [video-creator repository](https://github.com/IngridSlytherin/video-creator)
- [Remotion repository](https://github.com/remotion-dev/remotion)
- [ComfyUI repository](https://github.com/comfyanonymous/ComfyUI)
- [Faster-Whisper repository](https://github.com/SYSTRAN/faster-whisper)
- [Piper repository](https://github.com/rhasspy/piper)
- [Edge-TTS repository](https://github.com/rany2/edge-tts)
- [FFmpeg repository](https://github.com/FFmpeg/FFmpeg)
