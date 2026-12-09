import {
  AUDIO_FORMAT_ALLOWED_OPERATIONS,
  AUDIO_FORMAT_OPERATIONS,
  AUDIO_OPERATIONS,
  AUDIO_OPERATION_LABELS,
  PROVIDER_FORMATS,
  PROVIDER_FORMAT_LABELS,
  PROVIDER_FORMATS_BY_KIND,
  audioOperationsForFormat,
  type AudioModel,
  type Provider,
} from './types'
import {
  AUDIO_PROVIDER_PRESETS,
  FORMAT_DEFAULTS,
  FORMAT_REQUIREMENTS,
  blankProviderForKind,
} from './(protected)/providers/_components/ProviderForm'
import {
  AUDIO_MODEL_PRESETS,
  applyAudioPreset,
  audioCategoryForOperation,
  audioOperationMeters,
  blankAudioDraft,
  duplicateAudioDraft,
  nanoCentsToUsdText,
  updateDefaultParamsKey,
  usdTextToNanoCents,
  validateAudioDraft,
} from './(protected)/audio/audioUtils'

describe('audio provider wire-format registration', () => {
  const smeanFormats = ['stt_smean_multipart', 'stt_smean_stream'] as const

  it('registers all audio formats once and scopes them to audio kind only', () => {
    for (const format of smeanFormats) {
      expect(PROVIDER_FORMATS.filter((f) => f === format)).toHaveLength(1)
      expect(PROVIDER_FORMATS_BY_KIND.audio).toContain(format)
      expect(PROVIDER_FORMATS_BY_KIND.llm).not.toContain(format)
      expect(PROVIDER_FORMATS_BY_KIND.ocr).not.toContain(format)
      expect(PROVIDER_FORMATS_BY_KIND.image).not.toContain(format)
      expect(PROVIDER_FORMATS_BY_KIND.video).not.toContain(format)
    }
  })

  it('maps every audio format to its matching operation, allowed operations, label, defaults and requirements', () => {
    for (const format of PROVIDER_FORMATS_BY_KIND.audio) {
      const defOp = AUDIO_FORMAT_OPERATIONS[format as keyof typeof AUDIO_FORMAT_OPERATIONS]
      const allowed = AUDIO_FORMAT_ALLOWED_OPERATIONS[format as keyof typeof AUDIO_FORMAT_ALLOWED_OPERATIONS]
      expect(defOp).toBeTruthy()
      expect(allowed).toContain(defOp)
      expect(audioOperationsForFormat(format)).toEqual(allowed)
      expect(PROVIDER_FORMAT_LABELS[format].trim().length).toBeGreaterThan(0)
      expect(FORMAT_DEFAULTS[format]).toBeDefined()
      expect(FORMAT_DEFAULTS[format].endpointPath?.startsWith('/')).toBe(true)
      expect(FORMAT_REQUIREMENTS[format].trim().length).toBeGreaterThan(0)
    }
    expect(AUDIO_FORMAT_ALLOWED_OPERATIONS.realtime_openai_ws).toEqual([
      'speech_to_speech',
      'live_translation',
    ])
  })

  it('pins Smean Speech API v2.5 wire defaults and operations', () => {
    expect(AUDIO_FORMAT_OPERATIONS.stt_smean_multipart).toBe('stt_batch')
    expect(AUDIO_FORMAT_OPERATIONS.stt_smean_stream).toBe('stt_realtime')
    expect(FORMAT_DEFAULTS.stt_smean_multipart).toEqual({
      endpointPath: '/api/v1/speech/transcriptions/',
      authScheme: 'bearer',
    })
    expect(FORMAT_DEFAULTS.stt_smean_stream).toEqual({
      endpointPath: '/api/v1/speech/stream/start/',
      authScheme: 'bearer',
    })
  })
})

describe('audioUtils — pricing, categorization, presets, and validation', () => {
  const MOCK_PROVIDERS: Provider[] = [
    {
      id: 1,
      name: 'smean-stt',
      label: 'Smean Batch STT',
      kind: 'audio',
      format: 'stt_smean_multipart',
      baseUrl: 'https://api.smean.ai',
      endpointPath: '/api/v1/speech/transcriptions/',
      authScheme: 'bearer',
      supportsReasoning: false,
      supportsImage: false,
      enabled: true,
      modelCount: 1,
    },
    {
      id: 2,
      name: 'openai-tts',
      label: 'OpenAI TTS',
      kind: 'audio',
      format: 'tts_openai_speech',
      baseUrl: 'https://api.openai.com',
      endpointPath: '/v1/audio/speech',
      authScheme: 'bearer',
      supportsReasoning: false,
      supportsImage: false,
      enabled: true,
      modelCount: 1,
    },
    {
      id: 3,
      name: 'openai-realtime',
      label: 'OpenAI Realtime',
      kind: 'audio',
      format: 'realtime_openai_ws',
      baseUrl: 'https://api.openai.com',
      endpointPath: '/v1/realtime',
      authScheme: 'bearer',
      supportsReasoning: false,
      supportsImage: false,
      enabled: true,
      modelCount: 1,
    },
  ]

  it('converts nano-cents to plain non-scientific USD text and back', () => {
    expect(nanoCentsToUsdText(0)).toBe('0')
    expect(nanoCentsToUsdText(10_000_000)).toBe('0.0001')
    expect(nanoCentsToUsdText(10_000)).toBe('0.0000001')
    expect(nanoCentsToUsdText('15000000')).toBe('0.00015')
    expect(usdTextToNanoCents('0.0001')).toBe(10_000_000)
    expect(usdTextToNanoCents('')).toBeNull()
  })

  it('classifies every AudioOperation cleanly into a category and directional metering', () => {
    for (const op of AUDIO_OPERATIONS) {
      expect(AUDIO_OPERATION_LABELS[op]).toBeTruthy()
      expect(['stt', 'tts', 'live_translation', 'voice']).toContain(audioCategoryForOperation(op))
      const meters = audioOperationMeters(op)
      expect(meters.input || meters.output).toBe(true)
    }
    expect(audioCategoryForOperation('live_translation')).toBe('live_translation')
    expect(audioOperationMeters('live_translation')).toEqual({ input: true, output: true })
  })

  it('validates all built-in presets cleanly when paired with a matching provider', () => {
    for (const preset of AUDIO_MODEL_PRESETS) {
      const provider: Provider = {
        ...MOCK_PROVIDERS[0],
        id: 99,
        format: preset.format,
      }
      const draft = applyAudioPreset(blankAudioDraft([provider], preset.category), preset, [provider])
      expect(draft.operation).toBe(preset.operation)
      expect(draft.providerId).toBe(99)
      expect(validateAudioDraft(draft, false, provider)).toEqual({})
    }
  })

  it('rejects zero metered prices, out-of-range credits, bad JSON, and mismatched provider operations', () => {
    const draft = blankAudioDraft(MOCK_PROVIDERS, 'live_translation')
    draft.code = 'live-tr'
    draft.label = 'Live Translator'
    draft.upstreamModelId = 'gpt-4o-realtime-preview'
    draft.creditsPerInputSecond = '0'
    draft.creditsPerOutputSecond = '2000'
    draft.outCodec = 'x'.repeat(20)
    draft.defaultParams = '[1, 2, 3]'

    const errs = validateAudioDraft(draft, false, MOCK_PROVIDERS[0]) // stt_smean_multipart mismatches live_translation
    expect(errs.operation).toBeTruthy()
    expect(errs.creditsPerInputSecond).toBeTruthy()
    expect(errs.creditsPerOutputSecond).toBeTruthy()
    expect(errs.outCodec).toBeTruthy()
    expect(errs.defaultParams).toBeTruthy()
  })

  it('updates structured defaultParams keys while preserving custom keys', () => {
    const raw = JSON.stringify({ language: 'km-KH', custom_flag: true })
    const updated = updateDefaultParamsKey(raw, 'sample_rate', 16000)
    expect(JSON.parse(updated)).toEqual({
      language: 'km-KH',
      custom_flag: true,
      sample_rate: 16000,
    })
    const removed = updateDefaultParamsKey(updated, 'language', '')
    expect(JSON.parse(removed)).toEqual({ custom_flag: true, sample_rate: 16000 })
  })

  it('duplicates an existing audio model with an empty code and disabled state', () => {
    const model: AudioModel = {
      id: 10,
      code: 'rayu-stt-smean',
      label: 'Smean Batch',
      providerId: 1,
      upstreamModelId: 'smean-stt-v2.5',
      operation: 'stt_batch',
      creditsPerInputSecond: 0.01,
      creditsPerOutputSecond: 0,
      costPerInputSecondNanoCents: '10000000',
      costPerOutputSecondNanoCents: '0',
      maxDurationSeconds: 5400,
      maxBytes: 209_715_200,
      inCodecs: ['wav', 'mp3'],
      outCodec: null,
      voices: [],
      defaultParams: null,
      allowedPlanCodes: [],
      sortOrder: 40,
      enabled: true,
    }
    const copy = duplicateAudioDraft(model)
    expect(copy.code).toBe('')
    expect(copy.label).toBe('Smean Batch (Copy)')
    expect(copy.enabled).toBe(false)
    expect(copy.costUsdPerInputSecond).toBe('0.0001')
  })

  it('provides valid audio provider presets and audio-scoped blank drafts', () => {
    const blankAudio = blankProviderForKind('audio')
    expect(blankAudio.kind).toBe('audio')
    expect(PROVIDER_FORMATS_BY_KIND.audio).toContain(blankAudio.format)
    expect(blankAudio.supportsReasoning).toBe(false)
    expect(blankAudio.supportsImage).toBe(false)

    expect(AUDIO_PROVIDER_PRESETS.length).toBeGreaterThanOrEqual(5)
    for (const preset of AUDIO_PROVIDER_PRESETS) {
      expect(PROVIDER_FORMATS_BY_KIND.audio).toContain(preset.format)
      expect(preset.baseUrl.startsWith('https://')).toBe(true)
      expect(preset.slug).toMatch(/^[a-z0-9-]+$/)
    }
  })
})
