'use client'

import { AudioLines, Languages, Mic, Volume2 } from 'lucide-react'
import { StatCard, StatGrid } from '@/components/admin/ui'
import type { AudioModel, Provider } from '../../types'
import { audioCategoryForOperation } from './audioUtils'

export function AudioStatsBar({
  models,
  audioProviders,
}: {
  models: AudioModel[]
  audioProviders: Provider[]
}) {
  const stt = models.filter((m) => audioCategoryForOperation(m.operation) === 'stt')
  const sttLive = stt.filter((m) => m.enabled).length
  const sttRealtime = stt.filter((m) => m.operation === 'stt_realtime').length

  const tts = models.filter((m) => audioCategoryForOperation(m.operation) === 'tts')
  const ttsLive = tts.filter((m) => m.enabled).length

  const liveTr = models.filter(
    (m) => audioCategoryForOperation(m.operation) === 'live_translation',
  )
  const liveTrLive = liveTr.filter((m) => m.enabled).length

  const voice = models.filter((m) => audioCategoryForOperation(m.operation) === 'voice')
  const voiceLive = voice.filter((m) => m.enabled).length

  const enabledProviders = audioProviders.filter((p) => p.enabled).length

  return (
    <StatGrid>
      <StatCard
        label="STT Models"
        value={stt.length}
        hint={`${sttLive} live · ${sttRealtime} realtime`}
        icon={<Mic className="w-4 h-4" />}
        tone="blue"
      />
      <StatCard
        label="TTS Models"
        value={tts.length}
        hint={`${ttsLive} live`}
        icon={<Volume2 className="w-4 h-4" />}
        tone="purple"
      />
      <StatCard
        label="Live Translation"
        value={liveTr.length}
        hint={`${liveTrLive} live · ${voiceLive}/${voice.length} voice`}
        icon={<Languages className="w-4 h-4" />}
        tone="green"
      />
      <StatCard
        label="Audio Providers"
        value={audioProviders.length}
        hint={
          audioProviders.length === 0
            ? 'Add one to start routing'
            : `${enabledProviders} enabled`
        }
        icon={<AudioLines className="w-4 h-4" />}
        tone={enabledProviders === 0 ? 'amber' : 'default'}
      />
    </StatGrid>
  )
}
