import { missionStorageKey } from '../../lib/chatPatrol'
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowLeft, Check, VolumeX } from 'lucide-react'
import { PatrolIcon } from '../icons/PatrolIcon'
import { battlefieldForReport } from '../battle/battlefield'
import { battleImage } from '../battle/battleArt'
import skin from '../ui/patrol.module.css'
import { reportDate } from '../../lib/outbreaks'
import { ExternalLink } from '../icons'
import { accountScopeHeader } from '../../lib/account'
import { fieldMissionId, missionGreeting, missionSendoff, missionNarration, missionReward, type FieldMission, type MissionReview } from '../../lib/mission'
import { patrolClasses, type PatrolProfile } from '../../lib/patrolProfile'
import type { PatrolProgress } from '../../lib/patrolProgress'
import type { Outbreak } from '../../lib/outbreaks'
import { narrationEnvelope } from './narrationEnvelope'
import styles from './MissionDeck.module.css'

type Review = MissionReview & { id: string }

export function MissionDeck({ accountId, name, profile, report: openedReport, reports, country, paused, progress, error, onComplete, onClose }: {
  accountId: string
  name: string
  profile: PatrolProfile
  report: Outbreak
  reports: Outbreak[]
  country?: string
  paused: boolean
  progress: PatrolProgress
  error: string
  onClose: () => void
  onComplete: (id: string) => void
}) {
  const [report, setReport] = useState(openedReport)
  const deck = reports.some(item => item.id === report.id) ? reports : [report]
  const selected = deck.findIndex(item => item.id === report.id)
  const neighbors = [-1, 1, -2, 2].slice(0, Math.min(4, deck.length - 1)).map((offset, index) => {
    const relativeIndex = deck.length === 2 ? 1 : offset === -2 && deck.length === 4 ? 2 : offset
    return { item: deck[(selected + relativeIndex + deck.length) % deck.length], offset: deck.length === 2 ? index + 1 : offset }
  })
  const reportId = report.id
  const player = accountId === 'local-demo' && name.trim().toLowerCase() === 'demo' ? undefined : name
  const direction = useRef(0)
  const body = useRef<HTMLDivElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const field = battlefieldForReport(report, country)
  useLayoutEffect(() => { title.current?.focus() }, [])
  const [loadedMission, setMission] = useState<FieldMission>()
  const mission = loadedMission?.reportId === reportId ? loadedMission : undefined
  const [review, setReview] = useState<Review>()
  const [kind, setKind] = useState<'link' | 'screenshot'>('link')
  const [busy, setBusy] = useState<'brief' | 'review' | 'voice'>()
  const [problem, setProblem] = useState('')
  const [expired, setExpired] = useState(false)
  const [voice, setVoice] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [deviceNarration, setDeviceNarration] = useState(false)
  const voiceEnabled = useRef(false)
  const narrationRequest = useRef(0)
  const audio = useRef<HTMLAudioElement>()
  const deviceSpeech = useRef<SpeechSynthesisUtterance>()
  const envelope = useRef<Float32Array>()
  const guideArt = useRef<HTMLDivElement>(null)
  const narrationCache = useRef(new Map<string, Blob>())
  const controller = useRef<AbortController>()
  const role = patrolClasses.find(item => item.id === profile.role) ?? patrolClasses[0]
  const missionId = reportId ? fieldMissionId(reportId, role.id) : ''
  const completed = progress.completedFieldwork.has(missionId)

  useEffect(() => {
    // Chrome loads the device's voice list asynchronously on first access.
    window.speechSynthesis?.getVoices()
    return () => {
      narrationRequest.current++
      controller.current?.abort()
      releaseAudio()
    }
  }, [])

  useEffect(() => {
    const art = guideArt.current
    if (!art || !speaking || paused) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let level = 0
    function animate() {
      const player = audio.current
      const target = !motion.matches && player && !player.paused
        ? envelope.current?.[Math.floor(player.currentTime * 50)] ?? 0 : 0
      level += (target - level) * .36
      art?.style.setProperty('--wisp-voice-level', String(level))
      frame = requestAnimationFrame(animate)
    }
    frame = requestAnimationFrame(animate)
    return () => {
      cancelAnimationFrame(frame)
      art.style.removeProperty('--wisp-voice-level')
    }
  }, [paused, speaking])

  function storageKey(id: string) {
    return missionStorageKey(accountId, id, country, report.updatedAt, name)
  }

  function stopAudio() {
    setSpeaking(false)
    setDeviceNarration(false)
    narrationRequest.current++
    releaseAudio()
  }

  async function request<T>(payload: object, phase: typeof busy, read: (response: Response) => Promise<T>, unavailable?: () => T) {
    const active = new AbortController()
    controller.current?.abort()
    controller.current = active
    setProblem('')
    setBusy(phase)
    try {
      const response = await fetch('/api/mission', {
        method: 'POST', signal: active.signal,
        headers: { 'Content-Type': 'application/json', [accountScopeHeader]: accountId },
        body: JSON.stringify(payload),
      })
      if (!response.ok) {
        const failure = await response.json().catch(() => ({}))
        if (!active.signal.aborted && response.status === 503 && unavailable) return unavailable()
        if (!active.signal.aborted && response.status === 409 && failure.code === 'mission-expired') {
          setExpired(true)
          try { localStorage.removeItem(storageKey(missionId)) }
          catch { /* The current briefing can still be refreshed without storage. */ }
        }
        throw new Error(failure.error || 'Wisp could not finish the request.')
      }
      const value = await read(response)
      if (!active.signal.aborted) return value
    } catch (cause) {
      if (!active.signal.aborted) setProblem(cause instanceof Error ? cause.message : 'Wisp could not finish the request.')
    } finally {
      if (!active.signal.aborted) setBusy(undefined)
    }
  }

  function releaseAudio() {
    if (deviceSpeech.current) {
      deviceSpeech.current = undefined
      window.speechSynthesis.cancel()
    }
    const player = audio.current
    if (!player) return
    player.pause()
    URL.revokeObjectURL(player.src)
    audio.current = undefined
  }

  function readWithDevice(brief: FieldMission, generation: number) {
    const synthesis = window.speechSynthesis
    const voices = synthesis?.getVoices().filter(voice => voice.localService && /^en(?:[-_]|$)/i.test(voice.lang))
    const localVoice = voices?.find(voice => voice.default) ?? voices?.[0]
    if (!localVoice || !window.SpeechSynthesisUtterance) {
      setProblem('Nova voice is currently unavailable.')
      return
    }
    const voice = localVoice
    const sentences = missionNarration(brief, player).split(/(?<=[.!?])\s+/)
    let index = 0
    function finish() {
      deviceSpeech.current = undefined
      setSpeaking(false)
      setDeviceNarration(false)
    }
    function fail() {
      if (generation !== narrationRequest.current) return
      finish()
      setProblem('Could not play the device voice. Try Read aloud again.')
    }
    function speakNext() {
      if (generation !== narrationRequest.current) return
      const sentence = sentences[index++]
      if (!sentence) return finish()
      const utterance = new SpeechSynthesisUtterance(sentence)
      utterance.voice = voice
      utterance.lang = voice.lang
      let started = false
      utterance.onstart = () => {
        started = true
        if (generation === narrationRequest.current) setDeviceNarration(true)
      }
      utterance.onend = () => {
        if (started) speakNext()
        else fail()
      }
      utterance.onerror = fail
      deviceSpeech.current = utterance
      synthesis.speak(utterance)
    }
    setSpeaking(true)
    speakNext()
  }

  async function readBrief(brief: FieldMission) {
    stopAudio()
    const generation = narrationRequest.current
    const sound = narrationCache.current.get(brief.token) ?? await request<Blob | null>(
      { action: 'voice', token: brief.token }, 'voice', response => response.blob(), () => null,
    )
    if (!voiceEnabled.current || generation !== narrationRequest.current) return
    if (sound === null) {
      readWithDevice(brief, generation)
      return
    }
    if (!sound) return
    if (narrationCache.current.size >= 6) {
      const oldest = narrationCache.current.keys().next().value
      if (oldest) narrationCache.current.delete(oldest)
    }
    narrationCache.current.set(brief.token, sound)
    const levels = await narrationEnvelope(sound).catch(() => undefined)
    if (!voiceEnabled.current || generation !== narrationRequest.current) return
    envelope.current = levels
    const player = new Audio(URL.createObjectURL(sound))
    audio.current = player
    const finished = () => {
      if (generation === narrationRequest.current) {
        setSpeaking(false)
        releaseAudio()
      }
    }
    player.onplaying = () => { if (generation === narrationRequest.current) setSpeaking(true) }
    player.onended = finished
    player.onerror = finished
    try { await player.play() }
    catch {
      if (generation !== narrationRequest.current) return
      finished()
      setProblem('Could not play Wisp’s narration. Try Read aloud again.')
    }
  }

  async function loadBrief(fresh = false) {
    if (!reportId) return
    stopAudio()
    setReview(undefined)
    setProblem('')
    if (!fresh) {
      try {
        const saved = JSON.parse(localStorage.getItem(storageKey(missionId)) ?? 'null') as FieldMission | null
        if (saved?.id === missionId && saved.token && (saved.expiresAt ?? 0) > Date.now()) {
          setMission(saved)
          if (voiceEnabled.current) readBrief(saved)
          return
        }
      } catch { /* Request a fresh brief when local storage is unavailable. */ }
    }
    const next = await request<FieldMission>({ action: 'brief', reportId, role: role.id, callSign: name.slice(0, 80), country }, 'brief', response => response.json())
    if (!next) return
    setExpired(false)
    setMission(next)
    try { localStorage.setItem(storageKey(next.id), JSON.stringify(next)) }
    catch { setProblem('This briefing could not be saved on this device.') }
    if (voiceEnabled.current) readBrief(next)
  }

  useEffect(() => {
    if (body.current) body.current.scrollTop = 0
    void loadBrief()
    return () => controller.current?.abort()
  }, [missionId])

  function selectCard(next: Outbreak) {
    controller.current?.abort()
    setBusy(undefined)
    setKind('link')
    direction.current = deck.indexOf(next) < selected ? -1 : 1
    setExpired(false)
    setReport(next)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!mission || busy || completed) return
    const form = new FormData(event.currentTarget)
    const file = form.get('screenshot')
    let evidence: object
    if (kind === 'screenshot') {
      if (!(file instanceof File) || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || !file.size || file.size > 2_000_000) {
        setProblem('Choose a PNG, JPEG, or WebP screenshot under 2 MB.')
        return
      }
      const buffer = await file.arrayBuffer().catch(() => undefined)
      if (!buffer) { setProblem('Could not read that screenshot. Choose it again.'); return }
      const bytes = new Uint8Array(buffer)
      let binary = ''
      for (let offset = 0; offset < bytes.length; offset += 8192) binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192))
      evidence = { kind, mime: file.type, data: btoa(binary) }
    } else {
      evidence = { kind, url: String(form.get('url') || '').trim() }
    }
    const result = await request<Review>({ action: 'review', token: mission.token, confirmed: form.has('confirmed'), evidence }, 'review', response => response.json())
    if (!result || result.id !== mission.id) return
    setReview(result)
    if (result.verdict === 'supported') onComplete(mission.id)
  }

  function toggleVoice() {
    voiceEnabled.current = !voice
    setVoice(!voice)
    if (!voice && mission && !busy) readBrief(mission)
    if (voice) {
      stopAudio()
      if (busy === 'voice') {
        controller.current?.abort()
        setBusy(undefined)
      }
    }
  }

  const researching = busy === 'brief' || (!mission && !problem)

  return (
    <section className={styles.deck} data-researching={researching || undefined} data-paused={paused || undefined} aria-label="Real-world mission" onKeyDown={event => {
      if (event.key === 'Escape') onClose()
    }}>
      <button className={`${skin.rail} ${styles.back}`} type="button" onClick={onClose}><ArrowLeft size={16} /> Back to outbreak</button>
      <div className={styles.stage}>
        <div className={styles.fan}>
          {neighbors.map(({ item, offset }) => {
            const art = battlefieldForReport(item, country)
            return <button key={item.id} type="button" className={`${styles.card} ${styles.neighbor}`}
              data-offset={offset} onClick={() => selectCard(item)} aria-label={'Select ' + item.title}>
              <span className={styles.banner}>Vision</span>
              <strong className={styles.title}>{item.title}</strong>
              <span className={styles.illustration}>
                <img src={battleImage(art.threat.biome)} alt="" className={styles.landscape} />
                <img src={battleImage(art.threat.art)} alt="" className={styles.threat} />
              </span>
              <span className={styles.tokens}><span className={styles.coin}>{missionReward}<small>XP</small></span></span>
            </button>
          })}

        <article key={reportId} data-enter={direction.current || undefined} className={styles.card} aria-labelledby="mission-title">
          <header className={styles.banner}><PatrolIcon name="flag" /> Mission</header>
          <h2 ref={title} id="mission-title" tabIndex={-1} className={styles.title}>{mission?.title ?? report.title}</h2>
          <div ref={body} className={styles.body} tabIndex={0} aria-label="Mission briefing">
            {researching && <div className={styles.research} role="status">
              <div className={styles.researchSeal}><PatrolIcon name="spyglass" /></div>
              <strong>Researching the outbreak</strong>
              <span>Wisp is checking the report and official sources.</span>
            </div>}
            {!mission && <p className={styles.date}>{reportDate(report.publishedAt)}</p>}
            {problem && !busy && <button className={skin.rail} type="button" onClick={() => void loadBrief(true)}>{mission ? 'Refresh briefing' : 'Retry briefing'}</button>}
            {busy && busy !== 'brief' && <p role="status">{busy === 'review' ? 'Wisp is reviewing your evidence…' : 'Wisp is preparing the narration…'}</p>}
            {deviceNarration && <p role="status">Nova is unavailable. Playing the briefing with your device voice.</p>}
            {(problem || error) && <p role="alert">{problem || error}</p>}
            {mission && <div className={styles.briefing}>
              <p className={styles.greeting}>{missionGreeting(player)}</p>
              <p className={styles.situation}>{mission.situation}</p>
              <div className={styles.objectives}>
                <h3><PatrolIcon name="flag" /> Your objectives</h3>
                <p>{mission.objective}</p>
                <ul>{mission.steps.map((step, index) => <li key={index}>{step}</li>)}</ul>
              </div>
              {completed ? <p role="status">Mission complete. {missionReward} XP awarded.</p> :
                <details className={styles.proof}>
                  <summary><PatrolIcon name="spyglass" /> Mission proof</summary>
                  <form onSubmit={submit} className={styles.evidence}>
                    <p>{mission.evidence} Redact private details before uploading.</p>
                    <div className={styles.controls} role="group" aria-label="Evidence type">
                      <button type="button" aria-pressed={kind === 'link'} onClick={() => setKind('link')}><PatrolIcon name="radio" /> Public link</button>
                      <button type="button" aria-pressed={kind === 'screenshot'} onClick={() => setKind('screenshot')}><PatrolIcon name="spyglass" /> Screenshot</button>
                    </div>
                    {kind === 'link' ? <label>Public HTTPS link<input required name="url" type="url" maxLength={2048} /></label>
                      : <label>Screenshot<input required name="screenshot" type="file" accept="image/png,image/jpeg,image/webp" /></label>}
                    <label className={styles.confirm}><input required name="confirmed" type="checkbox" /> I confirm I completed this action.</label>
                    {expired ? <button className={skin.rail} type="button" disabled={!!busy} onClick={() => void loadBrief(true)}>Refresh briefing</button>
                    : <button className={skin.rail} type="submit" disabled={!!busy}>Ask Wisp to review</button>}
                  </form>
                </details>}
              <p className={styles.sendoff}>{missionSendoff(player)}</p>
              {review && <p role="status">{review.explanation}</p>}
            </div>}
          </div>
          {mission && mission.sources.length > 0 && <section className={styles.sourcePanel} aria-label="Official sources">
            {mission.sources.length > 1 ? <details className={styles.sources}>
              <summary><PatrolIcon name="watchtower" /> Official sources ({mission.sources.length})</summary>
              <ul>{mission.sources.slice(1).map(source => (
                <li key={source.url}>
                  <a className={styles.primarySource} href={source.url} target="_blank" rel="noreferrer">
                    <PatrolIcon name="watchtower" />
                    <span>{source.title}</span>
                    <ExternalLink size={14} aria-hidden="true" />
                  </a>
                </li>
              ))}</ul>
            </details> : <h3 className={styles.sourceLabel}><PatrolIcon name="watchtower" /> Official source</h3>}
            <a className={styles.primarySource} href={mission.sources[0].url} target="_blank" rel="noreferrer">
              <PatrolIcon name="watchtower" />
              <span><strong>{mission.sources[0].title}</strong><small>Official outbreak report</small></span>
              <ExternalLink size={14} aria-hidden="true" />
            </a>
          </section>}
          <footer className={styles.reward}>
            <span className={styles.rewardLabel}>Reward</span>
            <div className={styles.tokens}>
            <span className={styles.coin} aria-label={missionReward + ' Patrol XP'}>{missionReward}<small>XP</small></span>
            <span className={styles.seal}>{completed ? <Check aria-label="Complete" /> : <img src={battleImage(field.threat.art)} alt="" />}</span>
            </div>
          </footer>
        </article>
        </div>
        {deck.length > 1 && <nav className={styles.browse} aria-label="Browse country missions">
          <button className={skin.rail} type="button" disabled={!selected} onClick={() => selectCard(deck[selected - 1])}><ArrowLeft size={15} /> Previous</button>
          <span aria-live="polite">{selected + 1} / {deck.length}</span>
          <button className={skin.rail} type="button" disabled={selected === deck.length - 1} onClick={() => selectCard(deck[selected + 1])}>Next <ArrowLeft size={15} className={styles.nextArrow} /></button>
        </nav>}
        <aside aria-label="Wisp" className={styles.guide}>
          <div ref={guideArt} className={styles.guideArt} data-reading={researching || undefined} data-moving={!paused} data-speaking={speaking || undefined} aria-hidden="true" />
          <button className={`${skin.rail} ${styles.narration}`} type="button"
            disabled={!mission || (busy !== undefined && busy !== 'voice')}
            onClick={() => {
              if (expired) {
                void loadBrief(true)
              } else if (speaking || busy === 'voice') {
                toggleVoice()
              } else if (voice && mission) {
                void readBrief(mission)
              } else {
                toggleVoice()
              }
            }}>
            {speaking || busy === 'voice' ? <VolumeX size={17} aria-hidden="true" /> : <PatrolIcon name="radio" />}
            {expired ? 'Refresh briefing' : speaking || busy === 'voice' ? 'Stop narration' : 'Read aloud'}
          </button>
        </aside>
      </div>
    </section>
  )
}
