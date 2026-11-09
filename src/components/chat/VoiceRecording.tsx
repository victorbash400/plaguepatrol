import { Square, X } from 'lucide-react'
import { AccountSpinner } from '../account/AccountSpinner'
import { VoiceWaveform } from './VoiceWaveform'
import styles from './VoiceRecording.module.css'

export function VoiceRecording({ phase, analyser, onStop, onCancel }: {
  phase: 'requesting' | 'recording' | 'transcribing'
  analyser?: AnalyserNode
  onStop: () => void
  onCancel: () => void
}) {
  const label = phase === 'transcribing' ? 'Transcribing message' : 'Requesting microphone'
  return (
    <div className={styles.recording} role="group" aria-label={phase === 'recording' ? 'Recording message' : label}>
      <button type="button" aria-label="Cancel dictation" onClick={onCancel}><X size={17} /></button>
      <VoiceWaveform analyser={analyser} />
      {phase === 'recording'
        ? <button type="button" aria-label="Stop recording" onClick={onStop}><Square size={16} fill="currentColor" /></button>
        : <AccountSpinner label={label} />}
    </div>
  )
}
