import { useState } from 'react'
import { diseaseForReport } from '../../lib/diseases'
import type { Outbreak } from '../../lib/outbreaks'
import { FollowedDiseases } from './FollowedDiseases'
import { OutbreakTable } from './OutbreakTable'

export function FollowedReports({ ids, reports, selectedId, onSelect, onUnfollow }: {
  ids: string[]
  reports: Outbreak[]
  selectedId?: string
  onSelect: (id: string) => void
  onUnfollow: (id: string) => void
}) {
  const [filter, setFilter] = useState<string>()
  const disease = filter && ids.includes(filter) ? filter : undefined

  return (
    <>
      <FollowedDiseases ids={ids} active={disease} onSelect={setFilter} onUnfollow={id => {
        onUnfollow(id)
        if (id === filter) setFilter(undefined)
      }} />
      <OutbreakTable reports={disease ? reports.filter(report => diseaseForReport(report.id)?.id === disease) : reports}
        selectedId={selectedId} onSelect={onSelect} />
    </>
  )
}
