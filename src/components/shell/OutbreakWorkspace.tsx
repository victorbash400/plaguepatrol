import { useRef, useState } from 'react'
import type { Outbreak } from '../../lib/outbreaks'
import { OutbreakChat } from '../chat/OutbreakChat'
import { OutbreakMap } from '../map/OutbreakMap'
import { FollowedReports } from '../reports/FollowedReports'
import { CountryReports } from '../reports/CountryReports'
import { OutbreakDetails } from '../reports/OutbreakDetails'
import { OutbreakList } from '../reports/OutbreakList'
import { OutbreakTable } from '../reports/OutbreakTable'
import { OrganizationRail } from '../organizations/OrganizationRail'
import { OrganizationDirectory } from '../organizations/OrganizationDirectory'
import { diseaseForReport } from '../../lib/diseases'
import { followsReport } from '../../lib/follows'
import { useOutbreakWorkspace } from '../../lib/useOutbreakWorkspace'
import { FeedStatus } from './FeedStatus'
import { SidebarFollowing } from './SidebarFollowing'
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
  const [followingDisease, setFollowingDisease] = useState<string>()
  const [animationPaused, setAnimationPaused] = useState(false)
  const [query, setQuery] = useState('')
  const [organizations, setOrganizations] = useState(false)
  const [organizationRailOpen, setOrganizationRailOpen] = useState(false)
  const navigationButton = useRef<HTMLButtonElement>(null)
  const followingButton = useRef<HTMLButtonElement>(null)
  const tableButton = useRef<HTMLButtonElement>(null)
  const chatButton = useRef<HTMLButtonElement>(null)
  const mapButton = useRef<HTMLButtonElement>(null)
  const activeDisease = followingDisease && workspace.follows.diseaseIds.includes(followingDisease) ? followingDisease : undefined
  const report = workspace.selection
  const disease = report && diseaseForReport(report.id)
  const pinned = !!report && workspace.follows.reportIds.includes(report.id)
  const followed = disease ? workspace.follows.diseaseIds.includes(disease.id) : pinned
  const search = query.trim().toLowerCase()
  const reports = workspace.reports.filter(item =>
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

  function selectReport(id?: string) {
    workspace.clearCountry()
    workspace.setSelectedId(id)
  }

  function openFollowing(id?: string) {
    setOrganizations(false)
    setOrganizationRailOpen(false)
    setQuery('')
    setFollowingDisease(id)
    setFollowing(true)
    setListMode(true)
    setNavigationOpen(false)
    selectReport()
  }

  function closeFollowing() {
    home()
    setFollowingDisease(undefined)
    mapButton.current?.focus()
  }

  const list = search && !organizations && <OutbreakList
    feed={workspace.feed} reports={reports} selectedId={workspace.selectedId}
    onSelect={id => { selectReport(id); setNavigationOpen(false) }}
    loading={workspace.loading}
  />

  return (
    <>
      <WorkspaceShell
        listMode={listMode} chatOpen={chatOpen} chatButton={chatButton} tableButton={tableButton} mapButton={mapButton}
        following={following} followingButton={followingButton} onCloseTable={closeFollowing} animationPaused={animationPaused}
        onToggleAnimation={() => setAnimationPaused(paused => !paused)}
        sidebar={<WorkspaceSidebar
          open={navigationOpen} navigationButton={navigationButton} onClose={() => setNavigationOpen(false)} onHome={home}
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
            workspace.clearCountry()
            setListMode(!listMode || following || organizations)
          }}
          followingButton={followingButton} onFollowing={() => {
            if (following && !activeDisease) { setNavigationOpen(false); closeFollowing() }
            else openFollowing()
          }}
          followingPreview={<SidebarFollowing ids={workspace.follows.diseaseIds} active={following ? activeDisease : undefined}
            pinned={workspace.reports.filter(item => workspace.follows.reportIds.includes(item.id))}
            selectedId={workspace.selectedId} onDisease={openFollowing} onReport={item => {
              home()
              setNavigationOpen(false)
              selectReport(item)
            }} />}
          following={following} accountName={accountName} onSignOut={onSignOut}
        >{list}</WorkspaceSidebar>}
        header={<WorkspaceHeader
          navigationButton={navigationButton} mapButton={mapButton} chatButton={chatButton} tableButton={tableButton} organizations={organizations} following={following && listMode} listMode={listMode} chatOpen={chatOpen} loading={workspace.loading}
          feedStatus={<FeedStatus feed={workspace.feed} error={workspace.error} onReload={workspace.reload} />}
          canPin={!!report} pinned={pinned} followError={workspace.followError}
          onPin={() => { if (report) workspace.changeFollow('reportIds', report.id, !pinned) }}
          onHome={home} onMenu={() => setNavigationOpen(true)} onMode={table => {
            if (!table && following) closeFollowing()
            else { workspace.clearCountry(); setListMode(table) }
          }}
          onChat={() => setChatOpen(!chatOpen)} onReload={workspace.reload}
        />}
        mapSurface={<OutbreakMap reports={workspace.reports} selected={report} allowRotation={!listMode && !animationPaused} onCountry={id => {
          setOrganizations(false)
          workspace.selectCountry(id)
        }} onReport={id => {
          setOrganizations(false)
          workspace.clearCountry()
          workspace.setSelectedId(id)
        }} />}
        mapDrawer={<OrganizationRail open={organizations && organizationRailOpen}
          query={query} onQuery={setQuery} onClose={() => setOrganizationRailOpen(false)}
        />}
        reportSurface={organizations ? <OrganizationDirectory query={query} /> : following
          ? <FollowedReports ids={workspace.follows.diseaseIds} reports={reports} selectedId={workspace.selectedId}
            active={activeDisease} onFilter={setFollowingDisease} onSelect={selectReport} onClose={closeFollowing}
            onUnfollow={id => workspace.changeFollow('diseaseIds', id, false)} />
          : <OutbreakTable reports={reports} selectedId={workspace.selectedId} onSelect={selectReport} />}
        onCloseDetail={() => selectReport()}
        detailSurface={report && !organizations && <>
          {workspace.country && <CountryReports key={workspace.country} country={workspace.country} reports={workspace.countryReports}
            selectedId={report.id} onSelect={workspace.setSelectedId} />}
          <OutbreakDetails
          report={report} fetchedAt={workspace.feed?.fetchedAt} diseaseName={disease?.name} followed={followed}
          onFollow={() => workspace.changeFollow(disease ? 'diseaseIds' : 'reportIds', disease?.id ?? report.id, !followed)}
        /></>}
        chatSurface={<OutbreakChat accountId={accountId} open={chatOpen} report={report} reports={workspace.reports} onOpenMap={openChatReport} onClose={() => {
          setChatOpen(false)
          chatButton.current?.focus()
        }} />}
      />
    </>
  )
}
