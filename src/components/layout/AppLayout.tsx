import { useEffect, useMemo, useRef, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Bell, CalendarDays, CheckCircle2, ChevronDown, Clock3, Cloud, Command, LogOut, Moon, Search, Sparkles, Sun } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { Sidebar, MobileNavigation, navigation } from './Navigation'
import { ToastHost } from '../common/UI'
import { useStudyStore } from '../../store/useStudyStore'
import { useAuth } from '../../auth/AuthContext'
import { useStudyCloud } from '../../auth/StudyCloudProvider'
import { allTopics } from '../../data/syllabus'
import { roadmap } from '../../data/roadmap'
import { notify, playChime } from '../../utils/ui'
import { Button, Modal } from '../common/UI'

function TimerController() {
  const timer = useStudyStore((state) => state.activeTimer)
  const finishTimer = useStudyStore((state) => state.finishTimer)
  const soundEffects = useStudyStore((state) => state.profile.settings.soundEffects)
  useEffect(() => {
    if (!timer || timer.mode !== 'countdown' || timer.status !== 'running' || !timer.endsAt) return
    const check = () => { if (Date.now() >= (timer.endsAt ?? Infinity)) { if (soundEffects) playChime(); if (timer.isBreak) notify('Break complete. Ready for your next block?', 'info'); finishTimer() } }
    check()
    const id = window.setInterval(check, 1000)
    return () => window.clearInterval(id)
  }, [timer?.endsAt, timer?.status, timer?.mode, timer?.isBreak, finishTimer, soundEffects])
  return null
}

function SessionCompletionPrompt() {
  const id = useStudyStore((state) => state.pendingSessionId)
  const session = useStudyStore((state) => id ? state.sessions.find((item) => item.id === id) : undefined)
  const updateSession = useStudyStore((state) => state.updateSession)
  const dismiss = useStudyStore((state) => state.dismissSession)
  const startTimer = useStudyStore((state) => state.startTimer)
  const [notes, setNotes] = useState('')
  const breakMinutes = session && session.durationMinutes >= 45 ? 10 : 5
  useEffect(() => { setNotes(session?.notes ?? '') }, [session?.id])
  if (!session) return null
  return <Modal open onClose={dismiss} title="Focus session complete">
    <div className="session-complete-content"><div className="session-complete-icon"><CheckCircle2 size={25} /></div><span className="eyebrow">NICE WORK · SESSION LOGGED</span><h3>{session.durationMinutes} minutes of focused work.</h3><p>{session.subject} · {session.topic}</p><label className="field"><span>Session notes <small>Optional</small></span><textarea rows={3} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="What did you finish? Anything to revisit?" /></label></div>
    <div className="modal-actions"><Button variant="secondary" onClick={dismiss}>Skip notes</Button><Button variant="ghost" onClick={() => { updateSession(session.id, { notes }); dismiss(); const now = Date.now(); const seconds = breakMinutes * 60; startTimer({ mode: 'countdown', status: 'running', durationSeconds: seconds, remainingSeconds: seconds, startedAt: now, endsAt: now + seconds * 1000, subject: 'Break', topic: 'Short break', sessionType: 'Revision', isBreak: true }) }}>Start {breakMinutes}-minute break</Button><Button onClick={() => { updateSession(session.id, { notes }); dismiss() }}>Save session</Button></div>
  </Modal>
}

function Topbar() {
  const navigate = useNavigate()
  const location = useLocation()
  const [query, setQuery] = useState('')
  const [notifOpen, setNotifOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const profile = useStudyStore((state) => state.profile)
  const errors = useStudyStore((state) => state.errors)
  const topics = useStudyStore((state) => state.topics)
  const timer = useStudyStore((state) => state.activeTimer)
  const theme = useStudyStore((state) => state.profile.settings.theme)
  const updateSettings = useStudyStore((state) => state.updateSettings)
  const { user, signOut } = useAuth()
  const { status: syncStatus, error: syncError, retrySync, flushBeforeSignOut, resumeSync } = useStudyCloud()
  const today = format(new Date(), 'yyyy-MM-dd')
  const dueErrors = errors.filter((error) => error.status !== 'Resolved' && error.nextReview <= today)
  const dueTopics = topics.filter((topic) => topic.nextRevision && topic.nextRevision <= today)
  const page = navigation.find((item) => item.to === location.pathname)?.label ?? 'Mission Control'
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    const pages = navigation.filter((item) => item.label.toLowerCase().includes(q)).slice(0, 4).map((item) => ({ label: item.label, detail: 'Go to page', to: item.to }))
    const topics = allTopics.filter((item) => item.topic.toLowerCase().includes(q)).slice(0, 5).map((item) => ({ label: item.topic, detail: item.subject, to: `/syllabus?q=${encodeURIComponent(item.topic)}` }))
    return [...pages, ...topics].slice(0, 7)
  }, [query])
  const searchInput = useRef<HTMLInputElement>(null)
  const timerLabel = timer ? timer.mode === 'countdown' ? Math.max(0, Math.ceil(((timer.endsAt ?? Date.now() + timer.remainingSeconds * 1000) - Date.now()) / 1000)) : timer.durationSeconds + (timer.status === 'running' ? Math.floor((Date.now() - timer.startedAt) / 1000) : 0) : 0
  const syncLabel = syncStatus === 'saving' ? 'Saving' : syncStatus === 'error' ? 'Sync issue' : 'Synced'
  const handleSignOut = async () => {
    const flushed = await flushBeforeSignOut()
    if (!flushed) { notify('Your latest changes could not sync. Stay signed in and retry before signing out.', 'error'); return }
    const signOutError = await signOut()
    if (signOutError) { resumeSync(); notify(`Could not sign out: ${signOutError}`, 'error'); return }
    setAccountOpen(false)
    useStudyStore.getState().resetProgress()
  }
  useEffect(() => { if (!timer || timer.status !== 'running') return; const id = window.setInterval(() => setTick((v) => v + 1), 1000); return () => window.clearInterval(id) }, [timer])
  const [, setTick] = useState(0)
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); searchInput.current?.focus(); setSearchOpen(true) }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])
  return <header className="topbar">
    <div className="topbar-title"><span className="eyebrow">PERSONAL STUDY SYSTEM</span><h1>{page}</h1></div>
    <div className="topbar-tools">
      {timer && <button className="active-timer-pill" onClick={() => navigate('/focus')}><span className="pulse-dot" />{String(Math.floor(timerLabel / 60)).padStart(2, '0')}:{String(timerLabel % 60).padStart(2, '0')}<span className="timer-pill-label">Focus in progress</span></button>}
      <div className="search-wrap"><Search size={16} /><input ref={searchInput} value={query} placeholder="Search topics or pages" onChange={(event) => { setQuery(event.target.value); setSearchOpen(true) }} onFocus={() => setSearchOpen(true)} onKeyDown={(event) => { if (event.key === 'Escape') setSearchOpen(false); if (event.key === 'Enter' && matches[0]) { navigate(matches[0].to); setSearchOpen(false); setQuery('') } }} /><kbd>⌘ K</kbd>{searchOpen && query && <><button className="click-catcher" aria-label="Close search suggestions" onClick={() => setSearchOpen(false)} /><div className="search-results">{matches.length ? matches.map((match) => <button key={`${match.to}:${match.label}`} onClick={() => { navigate(match.to); setQuery(''); setSearchOpen(false) }}><span><strong>{match.label}</strong><small>{match.detail}</small></span><Command size={14} /></button>) : <div className="search-no-results">No matching topics or pages</div>}</div></>}</div>
      <button className="icon-button theme-toggle" aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`} title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`} onClick={() => updateSettings({ theme: theme === 'dark' ? 'light' : 'dark' })}>{theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}</button>
      <button className={`cloud-sync-status cloud-sync-${syncStatus}`} onClick={() => { if (syncStatus === 'error') void retrySync() }} title={syncError ? `${syncLabel}: ${syncError}` : `Cloud database ${syncLabel.toLowerCase()}`} aria-label={`Cloud database ${syncLabel.toLowerCase()}`}><Cloud size={15} /><span>{syncLabel}</span></button>
      <div className="notification-wrap"><button className={`icon-button notification-button ${notifOpen ? 'icon-button-active' : ''}`} aria-label="Notifications" onClick={() => setNotifOpen(!notifOpen)}><Bell size={17} />{dueErrors.length + dueTopics.length > 0 && <span className="notification-count">{dueErrors.length + dueTopics.length}</span>}</button>{notifOpen && <div className="notification-popover"><div className="notification-head"><strong>Reminders</strong><span>{dueErrors.length + dueTopics.length} due</span></div>{dueErrors.slice(0, 3).map((error) => <button key={error.id} onClick={() => { navigate('/errors'); setNotifOpen(false) }}><span className="reminder-marker reminder-amber" /><span><b>Review mistake</b><small>{error.question || error.subject} · due {format(parseISO(error.nextReview), 'MMM d')}</small></span></button>)}{dueTopics.slice(0, 3).map((topic) => <button key={topic.id} onClick={() => { navigate(`/syllabus?q=${encodeURIComponent(topic.topic)}`); setNotifOpen(false) }}><span className="reminder-marker reminder-purple" /><span><b>Revise topic</b><small>{topic.topic} · {topic.subject}</small></span></button>)}{dueErrors.length + dueTopics.length === 0 && <div className="notification-empty"><Sparkles size={16} />No revision reminders due</div>}<button className="notification-footer" onClick={() => { navigate('/errors'); setNotifOpen(false) }}>Open error notebook <ChevronDown size={13} /></button></div>}</div>
      <div className="topbar-date"><CalendarDays size={15} /><span>{format(new Date(), 'EEE, MMM d')}</span></div><div className="account-wrap"><button className="avatar avatar-small account-trigger" aria-label="Open account menu" aria-expanded={accountOpen} onClick={() => setAccountOpen(!accountOpen)}>{(user?.email || profile.name || 'S').slice(0, 1).toUpperCase()}</button>{accountOpen && <div className="account-popover"><span className="eyebrow">SIGNED IN AS</span><strong>{profile.name || 'Scholar'}</strong><small>{user?.email}</small><button onClick={() => void handleSignOut()}><LogOut size={14} />Sign out</button></div>}</div>
    </div>
  </header>
}

export default function AppLayout() {
  const profile = useStudyStore((state) => state.profile)
  const location = useLocation()
  const [welcomeShown, setWelcomeShown] = useState(false)
  useEffect(() => {
    document.documentElement.dataset.theme = profile.settings.theme
    document.documentElement.dataset.motion = profile.settings.animations ? 'on' : 'off'
  }, [profile.settings.theme, profile.settings.animations])
  useEffect(() => {
    if (!welcomeShown && location.pathname === '/dashboard') {
      const hasSeen = localStorage.getItem('gate-da-welcome')
      if (!hasSeen) { window.setTimeout(() => { notify('Your roadmap is loaded. Start with today’s first block.', 'info'); localStorage.setItem('gate-da-welcome', '1') }, 600) }
      setWelcomeShown(true)
    }
  }, [location.pathname, welcomeShown])
  return <div className="app-shell"><Sidebar /><div className="app-main"><Topbar /><main className="page-content"><Outlet /></main><footer className="app-footer"><span>GATE DA 2027 · MISSION CONTROL</span><span>Roadmap dates sourced from your preparation plan</span></footer></div><MobileNavigation /><ToastHost /><TimerController /><SessionCompletionPrompt /></div>
}
