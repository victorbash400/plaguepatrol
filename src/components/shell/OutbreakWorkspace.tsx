import { useState } from 'react'
import type { Outbreak } from '../../lib/outbreaks'
import { OutbreakChat } from '../chat/OutbreakChat'
import { OutbreakMap } from '../map/OutbreakMap'
import { FollowedDiseases } from '../reports/FollowedDiseases'
import { OutbreakDetails } from '../reports/OutbreakDetails'
import { OutbreakList } from '../reports/OutbreakList'
import { OutbreakTable } from '../reports/OutbreakTable'
import { OrganizationRail } from '../organizations/OrganizationRail'
import { OrganizationDirectory } from '../organizations/OrganizationDirectory'
import { diseaseForReport } from '../../lib/diseases'
import { followsReport } from '../../lib/follows'
import { useOutbreakWorkspace } from '../../lib/useOutbreakWorkspace'
import { FeedStatus } from './FeedStatus'
import { WorkspaceHeader } from './WorkspaceHeader'
import { WorkspaceShell } from './WorkspaceShell'
import { WorkspaceSidebar } from './WorkspaceSidebar'

export function OutbreakWorkspace({ accountId, accountName, onSignOut }: {
  accountId: string
  accountName: string
  onSignOut: () => Promise<void>
}) {
  const workspace = useOutbreakWorkspace()
  const [chatOpen, setChatOpen] = useState(() => window.matchMedia('(min-width: 1150px) and (min-height: 580px)').matches)
  const [navigationOpen, setNavigationOpen] = useState(false)
  const [listMode, setListMode] = useState(false)
  const [following, setFollowing] = useState(false)
  const [query, setQuery] = useState('')
  const [organizations, setOrganizations] = useState(false)
  const [organizationRailOpen, setOrganizationRailOpen] = useState(false)
  const report = workspace.selection
  const disease = report && diseaseForReport(report.id)
  const pinned = !!report && workspace.follows.reportIds.includes(report.id)
  const followed = disease ? workspace.follows.diseaseIds.includes(disease.id) : pinned
  const search = query.trim().toLowerCase()
  const reports = workspace.filtered.filter(item =>
    (!following || followsReport(workspace.follows, item.id)) &&
    (!search || item.title.toLowerCase().includes(search) || item.point?.name.toLowerCase().includes(search) || item.countries.some(place => place.name.toLowerCase().includes(search))),
  )

  function openChatReport(item: Outbreak) {
    setOrganizations(false)
    setOrganizationRailOpen(false)
    setFollowing(false)
    setListMode(false)
    workspace.clearCountry()
    workspace.setSelectedId(item.id)
  }

  function home() {
    setOrganizations(false)
    setOrganizationRailOpen(false)
    setFollowing(false)
    setQuery('')
    setListMode(false)
    workspace.clearCountry()
    workspace.setSelectedId(undefined)
  }

  const list = (search || workspace.country) && !organizations && <OutbreakList
    feed={workspace.feed} reports={reports} selectedId={workspace.selectedId}
    country={workspace.country} onClearCountry={workspace.clearCountry}
    onSelect={id => { workspace.setSelectedId(id); setNavigationOpen(false) }}
    loading={workspace.loading}
  />

  return (
    <>
      <WorkspaceShell
        listMode={listMode} chatOpen={chatOpen}
        sidebar={<WorkspaceSidebar
          open={navigationOpen} onClose={() => setNavigationOpen(false)} onHome={home}
          query={query} onQuery={setQuery}
          organizations={organizations} organizationDrawerOpen={organizations && !listMode && organizationRailOpen}
          reports={listMode} selected={!!report}
          onOrganizations={() => {
            if (organizations && !listMode) {
              setOrganizationRailOpen(!organizationRailOpen)
            } else {
              home()
              setOrganizations(true)
              setOrganizationRailOpen(true)
            }
          }}
          onReports={() => {
            if (organizations) setQuery('')
            setOrganizations(false)
            setOrganizationRailOpen(false)
            setFollowing(false)
            setListMode(!listMode || following || organizations)
          }}
          onFollowing={() => { setOrganizations(false); setFollowing(!following); setListMode(!following); setNavigationOpen(false); workspace.clearCountry(); workspace.setSelectedId(undefined) }}
          pinnedItems={!search && !workspace.country && !following && !organizations && <OutbreakList
            reports={workspace.reports.filter(item => workspace.follows.reportIds.includes(item.id))}
            selectedId={workspace.selectedId}
            onSelect={id => { workspace.setSelectedId(id); setNavigationOpen(false) }}
            onClearCountry={workspace.clearCountry}
            loading={false}
          />}
          following={following} accountName={accountName} onSignOut={onSignOut}
        >{list}</WorkspaceSidebar>}
        header={<WorkspaceHeader
          organizations={organizations} listMode={listMode} chatOpen={chatOpen} loading={workspace.loading}
          feedStatus={<FeedStatus feed={workspace.feed} error={workspace.error} onReload={workspace.reload} />}
          canPin={!!report} pinned={pinned} followError={workspace.followError}
          onPin={() => { if (report) workspace.changeFollow('reportIds', report.id, !pinned) }}
          onHome={home} onMenu={() => setNavigationOpen(true)} onMode={setListMode}
          onChat={() => setChatOpen(!chatOpen)} onReload={workspace.reload}
        />}
        mapSurface={<OutbreakMap reports={workspace.reports} selected={report} onCountry={id => {
          setOrganizations(false)
          workspace.selectCountry(id)
        }} onReport={id => {
          setOrganizations(false)
          workspace.clearCountry()
          workspace.setSelectedId(id)
        }} />}
        mapDrawer={organizations && organizationRailOpen && <OrganizationRail
          query={query} onQuery={setQuery} onClose={() => setOrganizationRailOpen(false)}
        />}
        reportSurface={organizations ? <OrganizationDirectory query={query} /> : <>
          {following && <FollowedDiseases ids={workspace.follows.diseaseIds} onUnfollow={id => workspace.changeFollow('diseaseIds', id, false)} />}
          <OutbreakTable reports={reports} selectedId={workspace.selectedId} onSelect={workspace.setSelectedId} />
        </>}
        detailSurface={report && !organizations && <OutbreakDetails
          report={report} fetchedAt={workspace.feed?.fetchedAt} diseaseName={disease?.name} followed={followed}
          onFollow={() => workspace.changeFollow(disease ? 'diseaseIds' : 'reportIds', disease?.id ?? report.id, !followed)}
          onClose={() => workspace.setSelectedId(undefined)}
        />}
        chatSurface={<OutbreakChat accountId={accountId} open={chatOpen} report={report} reports={workspace.reports} onOpenMap={openChatReport} onClose={() => setChatOpen(false)} />}
      />
    </>
  )
}
