import {
  AUDIO_FORMAT_OPERATIONS,
  PROVIDER_FORMATS,
  PROVIDER_FORMAT_LABELS,
  PROVIDER_FORMATS_BY_KIND,
} from './types'
import { FORMAT_DEFAULTS, FORMAT_REQUIREMENTS } from './(protected)/providers/_components/ProviderForm'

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

  it('maps every audio format to its matching operation, label, defaults and requirements', () => {
    for (const format of PROVIDER_FORMATS_BY_KIND.audio) {
      expect(AUDIO_FORMAT_OPERATIONS[format as keyof typeof AUDIO_FORMAT_OPERATIONS]).toBeTruthy()
      expect(PROVIDER_FORMAT_LABELS[format].trim().length).toBeGreaterThan(0)
      expect(FORMAT_DEFAULTS[format]).toBeDefined()
      expect(FORMAT_DEFAULTS[format].endpointPath?.startsWith('/')).toBe(true)
      expect(FORMAT_REQUIREMENTS[format].trim().length).toBeGreaterThan(0)
    }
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
