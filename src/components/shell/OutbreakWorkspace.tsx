import { PatrolReminderAlerts } from '../chat/PatrolReminderAlerts'
import { readChatPatrol } from '../../lib/chatPatrol'
import { MissionDeck } from '../profile/MissionDeck'
import { useCallback, useEffect, useRef, useState } from 'react'
import { reportPublisher, type Outbreak } from '../../lib/outbreaks'
import { FieldOperations } from '../operations/FieldOperations'
import { battlefieldForReport, type Battlefield } from '../battle/battlefield'
import { createOperation, deployOperation, type Difficulty, type Operation } from '../operations/operation'
import { restoreOperation } from '../operations/operationSave'
import { usePatrolProgress } from '../../lib/usePatrolProgress'
import type { Follows } from '../../lib/follows'
import { PatrolProfilePage } from '../profile/PatrolProfilePage'
import { usePatrolProfile } from '../../lib/usePatrolProfile'
import { OutbreakChat } from '../chat/OutbreakChat'
import { OutbreakMap } from '../map/OutbreakMap'
import { FollowedReports } from '../reports/FollowedReports'
import { CountryReports } from '../reports/CountryReports'
import { OutbreakDetails } from '../reports/OutbreakDetails'
import { OutbreakList } from '../reports/OutbreakList'
import { OutbreakTableView } from '../reports/OutbreakTableView'
import { OrganizationRail } from '../organizations/OrganizationRail'
import { OrganizationDirectory } from '../organizations/OrganizationDirectory'
import { diseaseForReport } from '../../lib/diseases'
import { followsReport } from '../../lib/follows'
import { useOutbreakWorkspace } from '../../lib/useOutbreakWorkspace'
import { FeedStatus } from './FeedStatus'
import { SidebarFollowing } from './SidebarFollowing'
import type { WindowAnchor } from '../ui/windowMotion'
import { WorkspaceHeader } from './WorkspaceHeader'
import { WorkspaceShell } from './WorkspaceShell'
import { WorkspaceSidebar } from './WorkspaceSidebar'

export function OutbreakWorkspace({ accountId, accountName, onSignOut }: {
  accountId: string
  accountName: string
  onSignOut: () => Promise<void>
}) {
  const workspace = useOutbreakWorkspace()
  const { profile, profileError, saveProfile } = usePatrolProfile(accountId)
  const { progress, progressError, record } = usePatrolProgress(accountId)
  const [profileOpen, setProfileOpen] = useState(false)
  const [mission, setMission] = useState<{ report: Outbreak; country?: string; returnFocus: () => void }>()
  const [battle, setBattle] = useState<Operation>()
  const [battleArrived, setBattleArrived] = useState(false)
  const [battleVersion, setBattleVersion] = useState(0)
  const battleSessions = useRef(new Map<string, Operation>())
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
  const tableButton = useRef<HTMLButtonElement>(null)
  const chatButton = useRef<HTMLButtonElement>(null)
  const mapButton = useRef<HTMLButtonElement>(null)
  const tableTarget = useRef<WindowAnchor>(null)
  const followingTarget = useRef<WindowAnchor>(null)
  const reportTarget = useRef<WindowAnchor>(null)
  const organizationTarget = useRef<WindowAnchor>(null)
  const activeDisease = followingDisease && workspace.follows.diseaseIds.includes(followingDisease) ? followingDisease : undefined
  const report = workspace.selection
  const visibleChat = chatOpen && !battle && !profileOpen && !mission
  const disease = report && diseaseForReport(report.id)
  const pinned = !!report && workspace.follows.reportIds.includes(report.id)
  const followed = disease ? workspace.follows.diseaseIds.includes(disease.id) : pinned
  const search = query.trim().toLowerCase()
  const reports = workspace.reports.filter(item =>
    (!following || followsReport(workspace.follows, item.id)) &&
    (!search || item.title.toLowerCase().includes(search) || item.point?.name.toLowerCase().includes(search) || item.countries.some(place => place.name.toLowerCase().includes(search))),
  )

  useEffect(() => {
    if (!report || organizations || profileOpen) return
    record({
      kind: 'report', id: report.id, locations: report.countries.map(country => country.id),
      disease: disease?.id ?? null, publisher: reportPublisher(report.id),
    })
  }, [disease, organizations, profileOpen, record, report])

  useEffect(() => {
    if (profile.role) record({ kind: 'class', id: profile.role })
  }, [profile.role, record])

  useEffect(() => {
    if (battle && battleArrived) record({ kind: 'battle', id: battle.field.id })
  }, [battle, battleArrived, record])

  const completeOperation = useCallback((id: string) => { record({ kind: 'operation', id }) }, [record])

  const arriveAtBattle = useCallback(() => setBattleArrived(true), [])

  function clearBattle() {
    setBattle(undefined)
    setBattleArrived(false)
  }

  function openFieldwork(report: Outbreak, country: string | undefined, returnFocus: () => void) {
    clearBattle()
    setProfileOpen(false)
    setMission({ report, country, returnFocus })
  }

  function enterBattle(item: Outbreak) {
    deploy(battlefieldForReport(item, workspace.country))
  }

  function deploy(destination: Battlefield) {
    const session = battleSessions.current.get(destination.id) ?? deployOperation(restoreOperation(accountId, destination))
    battleSessions.current.set(destination.id, session)
    setBattleArrived(false)
    setListMode(false)
    setNavigationOpen(false)
    setBattle(session)
  }

  function restartBattle(difficulty: Difficulty) {
    if (!battle) return
    const session = deployOperation(createOperation(battle.field, undefined, difficulty))
    battleSessions.current.set(battle.field.id, session)
    setBattle(session)
    setBattleVersion(version => version + 1)
  }

  function changeFollow(kind: keyof Follows, id: string, enabled: boolean) {
    if (workspace.changeFollow(kind, id, enabled) && enabled) {
      record({ kind: kind === 'reportIds' ? 'pin' : 'follow', id })
    }
  }

  function sidebarAnchor(trigger: HTMLElement) {
    return navigationButton.current?.getClientRects().length
      ? navigationButton.current
      : trigger.getBoundingClientRect()
  }

  function openChatReport(item: Outbreak, trigger: HTMLElement) {
    reportTarget.current = trigger.getBoundingClientRect()
    setOrganizations(false)
    setOrganizationRailOpen(false)
    setFollowing(false)
    setListMode(false)
    workspace.clearCountry()
    workspace.setSelectedId(item.id)
  }

  function home() {
    setMission(undefined)
    clearBattle()
    setProfileOpen(false)
    setOrganizations(false)
    setOrganizationRailOpen(false)
    setFollowing(false)
    setQuery('')
    setListMode(false)
    workspace.clearCountry()
    workspace.setSelectedId(undefined)
  }

  function selectReport(id?: string, trigger?: HTMLElement) {
    clearBattle()
    if (trigger) reportTarget.current = trigger.getBoundingClientRect()
    workspace.clearCountry()
    workspace.setSelectedId(id)
  }

  function openFollowing(id: string | undefined, trigger: HTMLElement) {
    setProfileOpen(false)
    followingTarget.current = sidebarAnchor(trigger)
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
    onSelect={(id, trigger) => { reportTarget.current = sidebarAnchor(trigger); selectReport(id); setNavigationOpen(false) }}
    loading={workspace.loading}
  />

  return (
    <>
      <WorkspaceShell missionOpen={Boolean(mission)}
        listMode={listMode} chatOpen={visibleChat} chatButton={chatButton} tableTarget={tableTarget} reportTarget={reportTarget}
        following={following} followingTarget={followingTarget} organizations={organizations} onCloseTable={closeFollowing} animationPaused={animationPaused}
        onToggleAnimation={() => setAnimationPaused(paused => !paused)}
        battleSurface={battle && battleArrived && <FieldOperations key={battle.field.id + ':' + battleVersion} state={battle} reducedMotion={animationPaused}
          onRestart={restartBattle} onComplete={completeOperation} accountId={accountId}
          onClose={() => {
            clearBattle()
            requestAnimationFrame(() => mapButton.current?.focus())
          }} />}
        profileSurface={mission ? <MissionDeck key={mission.report.id} accountId={accountId} name={profile.callSign || accountName}
          profile={profile} report={mission.report} reports={workspace.reports.filter(item => mission.country && item.countries.some(place => place.name === mission.country))} country={mission.country} paused={animationPaused}
          progress={progress} error={progressError} onComplete={id => record({ kind: 'fieldwork', id })}
          onClose={() => {
            setMission(undefined)
            requestAnimationFrame(mission.returnFocus)
          }} /> : profileOpen && <PatrolProfilePage name={accountName} profile={profile} profileError={profileError}
          progress={progress} progressError={progressError}
          paused={animationPaused} onToggleMotion={() => setAnimationPaused(paused => !paused)} onSignOut={onSignOut}
          onSave={saveProfile} onClose={() => {
            home()
            requestAnimationFrame(() => mapButton.current?.focus())
          }} onNavigation={() => setNavigationOpen(true)} />}
        sidebar={<WorkspaceSidebar
          open={navigationOpen} navigationButton={navigationButton} onClose={() => setNavigationOpen(false)} onHome={home}
          query={query} onQuery={setQuery}
          organizations={organizations} organizationDrawerOpen={organizations && !listMode && organizationRailOpen}
          reports={listMode} selected={!!report}
          onOrganizations={trigger => {
            clearBattle()
            setProfileOpen(false)
            if (!organizationRailOpen) organizationTarget.current = sidebarAnchor(trigger)
            if (organizations && !listMode) {
              setOrganizationRailOpen(!organizationRailOpen)
            } else {
              home()
              setOrganizations(true)
              setOrganizationRailOpen(true)
            }
          }}
          onReports={trigger => {
            clearBattle()
            setProfileOpen(false)
            if (!listMode || following || organizations) tableTarget.current = sidebarAnchor(trigger)
            if (organizations) setQuery('')
            setOrganizations(false)
            setOrganizationRailOpen(false)
            setFollowing(false)
            workspace.clearCountry()
            setListMode(!listMode || following || organizations)
          }}
          onFollowing={trigger => {
            if (following && !activeDisease) { setNavigationOpen(false); closeFollowing() }
            else openFollowing(undefined, trigger)
          }}
          followingPreview={<SidebarFollowing ids={workspace.follows.diseaseIds} active={following ? activeDisease : undefined}
            pinned={workspace.reports.filter(item => workspace.follows.reportIds.includes(item.id))}
            selectedId={workspace.selectedId} onDisease={openFollowing} onReport={(item, trigger) => {
              reportTarget.current = sidebarAnchor(trigger)
              home()
              setNavigationOpen(false)
              selectReport(item)
            }} />}
          following={following} profileOpen={profileOpen} profile={profile} level={progress.level} levelProgress={progress.levelProgress} onProfile={() => {
            home()
            setNavigationOpen(false)
            setProfileOpen(true)
          }} accountName={accountName} onSignOut={onSignOut}
        >{list}</WorkspaceSidebar>}
        header={<WorkspaceHeader
          navigationButton={navigationButton} mapButton={mapButton} chatButton={chatButton} tableButton={tableButton} organizations={organizations} following={following && listMode} listMode={listMode} chatOpen={visibleChat} loading={workspace.loading}
          feedStatus={<FeedStatus feed={workspace.feed} error={workspace.error} onReload={workspace.reload} />}
          canPin={!!report} pinned={pinned} followError={workspace.followError}
          onPin={() => { if (report) changeFollow('reportIds', report.id, !pinned) }}
          onHome={home} onMenu={() => setNavigationOpen(true)} onMode={table => {
            clearBattle()
            if (table) tableTarget.current = tableButton.current
            if (!table && following) closeFollowing()
            else { workspace.clearCountry(); setListMode(table) }
          }}
          onChat={() => setChatOpen(!chatOpen)} onReload={workspace.reload} onTraining={deploy}
        />}
        mapSurface={<OutbreakMap loading={workspace.loading} chatOpen={visibleChat} reports={workspace.reports} selected={report} allowRotation={!battle && !profileOpen && !mission && !listMode && !animationPaused}
          battle={battle?.field} approaching={!!battle && !battleArrived} animationPaused={animationPaused} onArrival={arriveAtBattle} onCountry={(id, point) => {
          reportTarget.current = point
          setOrganizations(false)
          workspace.selectCountry(id)
        }} onReport={(id, point) => {
          reportTarget.current = point
          setOrganizations(false)
          workspace.clearCountry()
          workspace.setSelectedId(id)
        }} />}
        mapDrawer={<OrganizationRail target={organizationTarget} open={organizations && organizationRailOpen}
          query={query} onQuery={setQuery} onClose={() => setOrganizationRailOpen(false)}
        />}
        reportSurface={organizations ? <OrganizationDirectory query={query} /> : following
          ? <FollowedReports ids={workspace.follows.diseaseIds} reports={reports} selectedId={workspace.selectedId}
            active={activeDisease} onFilter={setFollowingDisease} onSelect={selectReport} onClose={closeFollowing}
            onUnfollow={id => workspace.changeFollow('diseaseIds', id, false)} />
          : <OutbreakTableView initialQuery={query} reports={workspace.reports} selectedId={workspace.selectedId} onSelect={selectReport} onClose={closeFollowing} />}
        detailCountry={workspace.country ?? undefined}
        onCloseDetail={() => selectReport()}
        detailSurface={report && !organizations && !battle && <>
          {workspace.country && workspace.countryReports.length > 1 && <CountryReports key={workspace.country} country={workspace.country} reports={workspace.countryReports}
            selectedId={report.id} onSelect={workspace.setSelectedId} />}
          <OutbreakDetails
          report={report} fetchedAt={workspace.feed?.fetchedAt} diseaseName={disease?.name} followed={followed} onBattle={() => enterBattle(report)} onFieldwork={workspace.country ? () => openFieldwork(report, workspace.country ?? undefined, () => document.getElementById('open-real-world-mission')?.focus()) : undefined}
          onFollow={() => changeFollow(disease ? 'diseaseIds' : 'reportIds', disease?.id ?? report.id, !followed)}
        /></>}
        chatSurface={<OutbreakChat accountId={accountId} open={visibleChat} report={report} reports={workspace.reports} onOpenMap={openChatReport} getPatrol={() => readChatPatrol(accountId, profile.role || undefined, profile.callSign || accountName, workspace.reports, progress)} onOpenMission={(item, country) => openFieldwork(item, country, () => chatButton.current?.focus())} onClose={() => {
          setChatOpen(false)
          chatButton.current?.focus()
        }} />}
      />
      <PatrolReminderAlerts key={accountId} accountId={accountId} />
    </>
  )
}
