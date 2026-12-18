import { GoogleGenAI } from '@google/genai'
import { type AIProvider, type ChatOptions, type HealthCheckResult, type ModelInfo, type ProviderStats } from './AIProvider'
import {
  getGeminiApiKey,
  getGeminiApiKeys,
  reportGeminiKeyFailure,
  reportGeminiKeySuccess,
  isKeyError,
  isCapacityError,
} from '../server_paths'

const DEFAULT_MODEL = 'gemini-2.5-flash'
const FALLBACK_MODELS = ['gemini-2.5-flash', 'gemini-flash-latest', 'gemini-2.5-flash-lite', 'gemini-flash-lite-latest']

export const WORKING_MODELS = FALLBACK_MODELS

/**
 * Live-only / native-audio models only support bidiGenerateContent (WebSocket)
 * and reject REST generateContent with 400 INVALID_ARGUMENT.
 */
export function isLiveOnlyModel(model: string | undefined | null): boolean {
  if (!model) return false
  return /(^|[-_])live($|[-_])|native-audio/i.test(model)
}

export async function generateContentWithFallback(
  ai: GoogleGenAI,
  contents: string | Array<{ role: string; parts: Array<{ text: string }> }>,
  config?: Record<string, unknown>
): Promise<string> {
  let lastError: unknown = null
  for (const model of WORKING_MODELS) {
    try {
      const res = await ai.models.generateContent({ model, contents, config: config as any })
      if (res.text) return res.text
    } catch (e) {
      lastError = e
    }
  }
  throw lastError instanceof Error ? lastError : new Error('All Gemini models failed')
}

export class GeminiProvider implements AIProvider {
  readonly name = 'gemini'
  private modelName: string
  private totalRequests = 0
  private totalTokens = 0
  private lastRequestTime: number | null = null
  private errors: string[] = []
  private latencies: number[] = []

  constructor(modelName?: string) {
    if (modelName && isLiveOnlyModel(modelName)) {
      console.warn(`[GeminiProvider] Ignoring Live-only model "${modelName}" for REST generateContent; using ${DEFAULT_MODEL}`)
      this.modelName = DEFAULT_MODEL
    } else {
      this.modelName = modelName || DEFAULT_MODEL
    }
  }

  setModel(modelName: string) {
    if (isLiveOnlyModel(modelName)) {
      console.warn(`[GeminiProvider] Refusing Live-only model "${modelName}" for REST generateContent; keeping ${this.modelName}`)
      return
    }
    this.modelName = modelName
  }

  getModel(): string {
    return this.modelName
  }

  getFallbackModels(): string[] {
    return FALLBACK_MODELS.filter(m => m !== this.modelName)
  }

  private getApiKey(): string {
    // Delegate to the canonical resolver so a key entered in the Settings UI
    // (secrets.json) is used here too, not just an .env variable.
    return getGeminiApiKey() || ''
  }

  /** Full key pool, healthiest first, for rotation on credential/quota errors. */
  private getApiKeys(): string[] {
    const keys = getGeminiApiKeys()
    return keys.length > 0 ? keys : [this.getApiKey()].filter(Boolean)
  }

  async chat(options: ChatOptions): Promise<string> {
    if (this.getApiKeys().length === 0) throw new Error('Gemini API key not configured')

    const recentMessages = options.messages.slice(-20)

    let systemPrompt = options.systemPrompt
    if (options.memories) systemPrompt += '\n\n' + options.memories

    const history = recentMessages.slice(0, -1).map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user' as const,
      parts: [{ text: m.content }],
    }))

    const lastMessage = recentMessages[recentMessages.length - 1]
    if (!lastMessage) throw new Error('No messages to send')

    const contents = [
      ...history,
      {
        role: lastMessage.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: lastMessage.content }],
      },
    ]

    const start = Date.now()

    // Try each configured key in turn. A key that fails for credential/quota
    // reasons is benched so the next call starts with a different one; anything
    // else (bad request, network) is a real error and is rethrown untouched.
    let lastErr: unknown = null
    for (const apiKey of this.getApiKeys()) {
      const ai = new GoogleGenAI({ apiKey })
      try {
        const restModel = isLiveOnlyModel(this.modelName) ? DEFAULT_MODEL : this.modelName
        const result = await ai.models.generateContent({
          model: restModel,
          contents,
          config: {
            systemInstruction: systemPrompt,
          },
        })
        const latency = Date.now() - start
        this.latencies.push(latency)
        if (this.latencies.length > 100) this.latencies.shift()

        this.totalRequests++
        this.lastRequestTime = Date.now()
        reportGeminiKeySuccess(apiKey)
        return result.text || ''
      } catch (e) {
        lastErr = e
        // A capacity error is upstream: another model or key will hit the same
        // overloaded backend, and each attempt costs seconds. Fail fast.
        if (isCapacityError(e)) {
          console.warn('[GeminiProvider] Upstream capacity error - not retrying other keys.')
          throw e
        }
        if (!isKeyError(e)) throw e
        reportGeminiKeyFailure(apiKey)
        console.warn(`[GeminiProvider] key …${apiKey.slice(-4)} failed, trying next: ${(e as Error)?.message}`)
      }
    }

    throw lastErr instanceof Error ? lastErr : new Error('All Gemini API keys failed')
  }

  async healthCheck(): Promise<HealthCheckResult> {
    const apiKey = this.getApiKey()
    if (!apiKey) return { ok: false, latency: 0, error: 'No API key' }

    const start = Date.now()
    try {
      const ai = new GoogleGenAI({ apiKey })
      await ai.models.generateContent({ model: this.modelName, contents: 'ok' })
      return { ok: true, latency: Date.now() - start }
    } catch (e: any) {
      return { ok: false, latency: Date.now() - start, error: e.message }
    }
  }

  async getModelInfo(): Promise<ModelInfo> {
    return { name: this.modelName, provider: 'gemini', supportsStreaming: true, contextLength: 1000000 }
  }

  getStats(): ProviderStats {
    const count = this.latencies.length
    const avgLat = count > 0 ? Math.round(this.latencies.reduce((a, b) => a + b, 0) / count) : 0
    return {
      provider: 'gemini',
      model: this.modelName,
      totalRequests: this.totalRequests,
      totalTokens: this.totalTokens,
      errors: this.errors.slice(-10),
      lastRequestTime: this.lastRequestTime,
      averageLatency: avgLat,
      successRate: this.totalRequests > 0 ? 100 : 100,
    }
  }

  async listModels(): Promise<string[]> {
    const apiKey = this.getApiKey()
    if (!apiKey) return []
    try {
      const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models?key=' + apiKey)
      if (!response.ok) return []
      const data: any = await response.json()
      return (data.models || [])
        .filter((m: any) => m.supportedGenerationMethods?.includes('generateContent'))
        .map((m: any) => m.name.replace('models/', ''))
    } catch {
      return []
    }
  }
}
