import type { PatrolContext } from '../../lib/chatPatrol'
import { Fragment, useRef, useState } from 'react'
import type { MissionDestination } from "../../lib/chatParts"
import type { Outbreak } from '../../lib/outbreaks'
import { useOutbreakChat } from '../../lib/useOutbreakChat'
import { ChatComposer } from './ChatComposer'
import { ChatHeader } from './ChatHeader'
import { ChatHistory } from './ChatHistory'
import { ChatMessages } from './ChatMessages'
import styles from './OutbreakChat.module.css'

export function OutbreakChat({ accountId, open, report, reports, onClose, onOpenMap, onOpenMission, getPatrol }: {
  accountId: string
  open: boolean
  report?: Outbreak
  reports: Outbreak[]
  getPatrol: () => PatrolContext
  onOpenMission: (report: Outbreak, country?: string) => void
  onClose: () => void
  onOpenMap: (report: Outbreak, trigger: HTMLElement) => void
}) {
  const chat = useOutbreakChat(accountId, report?.id, getPatrol)
  const historyButton = useRef<HTMLButtonElement>(null)
  const [historyOpen, setHistoryOpen] = useState(false)

  function selectReport(next?: Outbreak, trigger?: HTMLElement) {
    chat.setReportId(next?.id)
    if (next && trigger) onOpenMap(next, trigger)
  }

  async function openThread(id?: string) {
    if (await chat.switchThread(id)) {
      setHistoryOpen(false)
      if (id) historyButton.current?.focus()
    }
  }

  function toggleHistory() {
    if (!historyOpen) void chat.refreshHistory()
    setHistoryOpen(!historyOpen)
  }

  return (
    <section className={styles.chat} aria-label="Conversation with Wisp">
      <ChatHeader historyButton={historyButton} historyOpen={historyOpen} onHistory={toggleHistory} onNew={() => void openThread()}
        onClose={() => { setHistoryOpen(false); onClose() }} pending={chat.pending || chat.loading} title={chat.thread.title}
        actions={chat.thread.messages.length > 0} onRename={chat.rename} onDelete={chat.deleteThread} />
      <div className={styles.thread}>
        <Fragment key={chat.thread.id}>
          <ChatMessages accountId={accountId} messages={chat.thread.messages} pending={chat.pending} parts={chat.parts}
            onOpenMission={(mission: MissionDestination) => {
              const item = reports.find(candidate => candidate.id === mission.reportId)
              if (item && (!mission.country || item.countries.some(country => country.name === mission.country))) onOpenMission(item, mission.country)
            }} reportIds={new Set(reports.map(item => item.id))} onOpenReport={(id, trigger) => {
              const item = reports.find(candidate => candidate.id === id)
              if (item) selectReport(item, trigger)
            }} />
          {chat.storageError && <p role="alert" className={styles.error}>{chat.storageError}</p>}
          <ChatComposer accountId={accountId} open={open} pending={chat.pending} loading={chat.loading} error={chat.error} onSend={chat.send} onCancel={chat.cancel}
            report={reports.find(item => item.id === chat.reportId)} reports={reports} onOpenMap={onOpenMap} onSelect={selectReport} />
        </Fragment>
        <button className={styles.scrim} data-open={historyOpen} disabled={!historyOpen}
          aria-label="Dismiss chat history" tabIndex={-1} onClick={() => setHistoryOpen(false)} />
        <ChatHistory target={historyButton} open={historyOpen} threads={chat.history} currentId={chat.thread.id}
          pending={chat.pending} loading={chat.loading} error={chat.storageError} onRetry={chat.refreshHistory}
          onSelect={id => void openThread(id)} onNew={() => void openThread()} />
      </div>
    </section>
  )
}
