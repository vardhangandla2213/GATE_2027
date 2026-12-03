import { useEffect, useMemo, useState } from 'react'
import { useStudyStore } from '../store/useStudyStore'
import { syllabus } from '../data/syllabus'
import type { ActiveTimer, TaskCategory } from '../types'
import { dailyMinutes, displayDate, formatDuration, todayISO } from '../utils/stats'
import { notify, playChime } from '../utils/ui'
import { Activity, ArrowRight, CheckCircle2, Clock3, Coffee, Focus, Pause, Play, RotateCcw, Settings2, Sparkles, Timer, Volume2, VolumeX } from 'lucide-react'
import { Badge, Button, Card, ProgressBar } from '../components/common/UI'

type TimerPreset = '25' | '50' | 'custom' | 'stopwatch'
const categories: TaskCategory[] = ['Concept Learning', 'Practice', 'PYQ', 'General Aptitude', 'Revision', 'Test', 'Test Analysis']

const displaySeconds = (timer: ActiveTimer) => {
  if (timer.mode === 'countdown') return Math.max(0, Math.ceil(((timer.endsAt ?? Date.now() + timer.remainingSeconds * 1000) - Date.now()) / 1000))
  return timer.durationSeconds + (timer.status === 'running' ? Math.floor((Date.now() - timer.startedAt) / 1000) : 0)
}

export default function FocusPage() {
  const timer = useStudyStore((state) => state.activeTimer)
  const sessions = useStudyStore((state) => state.sessions)
  const tasks = useStudyStore((state) => state.tasks)
  const startTimer = useStudyStore((state) => state.startTimer)
  const pauseTimer = useStudyStore((state) => state.pauseTimer)
  const resumeTimer = useStudyStore((state) => state.resumeTimer)
  const resetTimer = useStudyStore((state) => state.resetTimer)
  const finishTimer = useStudyStore((state) => state.finishTimer)
  const profile = useStudyStore((state) => state.profile)
  const updateSettings = useStudyStore((state) => state.updateSettings)
  const today = todayISO()
  const todaysTasks = tasks.filter((task) => task.date === today)
  const firstOpenTask = todaysTasks.find((task) => !task.completed)
  const [preset, setPreset] = useState<TimerPreset>('25')
  const [customMinutes, setCustomMinutes] = useState(35)
  const [subject, setSubject] = useState(firstOpenTask?.subject ?? syllabus[0].name)
  const [topic, setTopic] = useState(firstOpenTask?.topic ?? '')
  const [sessionType, setSessionType] = useState<TaskCategory>(firstOpenTask?.category ?? 'Concept Learning')
  const [linkedTaskId, setLinkedTaskId] = useState<string | undefined>()
  const [soundOn, setSoundOn] = useState(profile.settings.soundEffects)
  const [tick, setTick] = useState(0)
  useEffect(() => {
    if (timer?.status !== 'running') return
    const id = window.setInterval(() => setTick((value) => value + 1), 500)
    return () => window.clearInterval(id)
  }, [timer?.status, timer?.endsAt, timer?.startedAt])
  const elapsed = timer ? displaySeconds(timer) : 0
  const mmss = `${String(Math.floor(elapsed / 60)).padStart(2, '0')}:${String(elapsed % 60).padStart(2, '0')}`
  const durationForPreset = preset === '25' ? 25 : preset === '50' ? 50 : customMinutes
  const totalToday = dailyMinutes({ tasks, sessions }, today)
  const todaySessions = sessions.filter((session) => session.date === today && session.durationMinutes > 0)
  const studyProgress = Math.min(100, Math.round(totalToday / Math.max(1, profile.dailyTargetMinutes) * 100))
  const circleProgress = timer ? timer.mode === 'countdown' ? Math.max(0, Math.min(100, ((timer.durationSeconds - elapsed) / Math.max(1, timer.durationSeconds)) * 100)) : Math.min(100, (elapsed % 3600) / 3600 * 100) : 0
  const start = (mode: 'countdown' | 'stopwatch' = 'countdown') => {
    if (timer) { notify('A timer is already active. Finish or reset it first.', 'info'); return }
    const now = Date.now()
    const seconds = mode === 'stopwatch' ? 0 : Math.max(1, durationForPreset) * 60
    startTimer({ mode, status: 'running', durationSeconds: seconds, remainingSeconds: seconds, startedAt: now, endsAt: mode === 'countdown' ? now + seconds * 1000 : undefined, subject, topic: topic || 'Study session', sessionType, taskId: linkedTaskId })
    if (soundOn) playChime()
  }
  const onFinish = () => {
    if (timer?.isBreak) notify('Break timer stopped.', 'info')
    else {
      const seconds = timer ? timer.mode === 'countdown' ? timer.durationSeconds - elapsed : elapsed : 0
      finishTimer()
      if (seconds < 60) notify('Sessions under one minute are not added to your study log.', 'info')
      else notify('Session saved. Your focused minutes are in your log.', 'success')
    }
  }
  void tick
  return <div className="page-enter focus-page">
    <div className="page-heading-row focus-page-heading"><div><span className="eyebrow">PROTECT YOUR ATTENTION</span><h2>Focus mode</h2><p>A quiet space for deliberate, distraction-free work.</p></div><button className={`sound-toggle ${soundOn ? 'sound-enabled' : ''}`} onClick={() => { const next = !soundOn; setSoundOn(next); updateSettings({ soundEffects: next }) }}>{soundOn ? <Volume2 size={15} /> : <VolumeX size={15} />}{soundOn ? 'Sounds on' : 'Sounds off'}</button></div>
    <div className="focus-layout"><section className="focus-main-column"><Card className={`focus-timer-card ${timer ? 'focus-timer-active' : ''}`}>
      <div className="focus-atmosphere"><div className="focus-glow" /><div className="focus-orbit orbit-a" /><div className="focus-orbit orbit-b" /></div>
      <div className="focus-timer-head"><div><Badge tone={timer ? timer.isBreak ? 'amber' : 'purple' : 'neutral'}>{timer ? timer.isBreak ? 'BREAK IN PROGRESS' : timer.mode === 'stopwatch' ? 'STOPWATCH' : 'FOCUS SESSION' : 'READY WHEN YOU ARE'}</Badge><span className="focus-date-label">{displayDate(today, 'EEEE, MMM d')}</span></div><button className="icon-button" onClick={() => document.getElementById('focus-settings')?.scrollIntoView({ behavior: 'smooth', block: 'center' })} aria-label="Timer settings"><Settings2 size={16} /></button></div>
      <div className="timer-stage"><div className="timer-circle-wrap"><svg viewBox="0 0 260 260" className="timer-circle-svg"><circle className="timer-circle-track" cx="130" cy="130" r="112" /><circle className="timer-circle-progress" cx="130" cy="130" r="112" style={{ strokeDasharray: `${Math.max(0, Math.min(1, circleProgress / 100)) * 704} 704` }} /></svg><div className="timer-circle-content"><span className="timer-topic-label">{timer?.isBreak ? 'Take a breath' : timer?.topic || topic || 'Choose a topic to begin'}</span><strong className="timer-digits">{mmss}</strong><span className="timer-subject-label">{timer?.subject ?? subject}</span><div className="timer-focus-dot"><span /></div></div></div></div>
      {!timer ? <><div className="timer-presets">{([['25', '25 / 5', 'FOCUS'], ['50', '50 / 10', 'DEEP WORK'], ['custom', 'Custom', 'MINUTES'], ['stopwatch', 'Stopwatch', 'OPEN ENDED']] as const).map(([value, label, detail]) => <button key={value} className={`timer-preset ${preset === value ? 'timer-preset-active' : ''}`} onClick={() => setPreset(value)}><strong>{label}</strong><span>{detail}</span></button>)}</div>{preset === 'custom' && <div className="custom-duration"><span>Session length</span><input type="number" min="1" max="240" value={customMinutes} onChange={(event) => setCustomMinutes(Math.max(1, Math.min(240, Number(event.target.value))))} /><span>minutes</span></div>}<div className="timer-actions"><Button className="timer-start-button" onClick={() => start(preset === 'stopwatch' ? 'stopwatch' : 'countdown')}><Play size={15} fill="currentColor" />Begin focus session</Button><span className="timer-hint"><Sparkles size={13} />{preset === '25' ? 'A 25 minute focus block followed by a 5 minute break.' : preset === '50' ? 'A 50 minute deep work block followed by a 10 minute break.' : preset === 'stopwatch' ? 'Track an open ended session at your own pace.' : 'Choose a length that fits the work in front of you.'}</span></div></> : <div className="timer-actions timer-running-actions">{timer.status === 'running' ? <Button variant="secondary" onClick={pauseTimer}><Pause size={15} fill="currentColor" />Pause</Button> : <Button onClick={resumeTimer}><Play size={15} fill="currentColor" />Resume</Button>}<Button variant="secondary" onClick={onFinish}><CheckCircle2 size={15} />Complete session</Button><button className="timer-reset-button" onClick={() => { if (confirm('Reset the active timer? The session will not be recorded.')) resetTimer() }}><RotateCcw size={14} />Reset</button></div>}
      <div className="focus-session-context"><div className="context-chip"><span>SUBJECT</span><strong>{timer?.subject ?? subject}</strong></div><div className="context-chip"><span>SESSION TYPE</span><strong>{timer?.sessionType ?? sessionType}</strong></div><div className="context-chip"><span>TODAY'S TARGET</span><strong>{formatDuration(totalToday)} <small>/ {formatDuration(profile.dailyTargetMinutes)}</small></strong></div></div>
    </Card>
      <Card id="focus-settings" className="focus-setup-card"><div className="section-heading compact-heading"><div><span className="eyebrow">SESSION CONTEXT</span><h3>Set your intention</h3></div><Sparkles size={16} className="setup-sparkle" /></div><div className="focus-setup-grid"><label className="field"><span>Subject</span><select value={subject} onChange={(event) => { setSubject(event.target.value); setLinkedTaskId(undefined) }}>{syllabus.map((item) => <option key={item.id}>{item.name}</option>)}<option>General Aptitude</option></select></label><label className="field"><span>Topic or task</span><input value={topic} onChange={(event) => { setTopic(event.target.value); setLinkedTaskId(undefined) }} placeholder={firstOpenTask?.topic ?? 'What will you focus on?'} /></label><label className="field"><span>Session type</span><select value={sessionType} onChange={(event) => { setSessionType(event.target.value as TaskCategory); setLinkedTaskId(undefined) }}>{categories.map((item) => <option key={item}>{item}</option>)}</select></label></div>{firstOpenTask && <div className="focus-suggested-task"><div><span className="eyebrow">TODAY'S NEXT BLOCK</span><strong>{firstOpenTask.title}</strong><small>{firstOpenTask.subject} · {firstOpenTask.plannedMinutes} min planned</small></div><button onClick={() => { setSubject(firstOpenTask.subject); setTopic(firstOpenTask.topic); setSessionType(firstOpenTask.category); setLinkedTaskId(firstOpenTask.id); notify('Focus context loaded from your next roadmap block.', 'info') }}>Use this block <ArrowRight size={13} /></button></div>}</Card></section>
    <aside className="focus-side-column"><Card className="focus-day-card"><div className="focus-side-heading"><div className="today-focus-icon"><Activity size={16} /></div><div><span className="eyebrow">TODAY'S MOMENTUM</span><h3>Keep showing up</h3></div></div><div className="focus-total"><strong>{formatDuration(totalToday)}</strong><span>logged today</span><Badge tone={studyProgress >= 100 ? 'green' : 'purple'}>{studyProgress}% of target</Badge></div><ProgressBar value={studyProgress} color="linear-gradient(90deg,#8b5cf6,#22d3ee)" /><div className="focus-goal-label"><span>Daily target</span><strong>{formatDuration(profile.dailyTargetMinutes)}</strong></div><div className="focus-today-stats"><div><strong>{todaySessions.length}</strong><span>sessions</span></div><div><strong>{todaySessions.reduce((sum, session) => sum + session.durationMinutes, 0)}</strong><span>session min</span></div><div><strong>{tasks.filter((task) => task.date === today && task.completed).length}</strong><span>tasks done</span></div></div></Card>
      <Card className="focus-session-log"><div className="section-heading compact-heading"><div><span className="eyebrow">SESSION LOG</span><h3>Today’s focus</h3></div><Clock3 size={15} /></div>{todaySessions.length ? <div className="session-history">{[...todaySessions].reverse().slice(0, 5).map((session) => <div className="session-history-row" key={session.id}><div className="session-history-dot" /><div><strong>{session.topic}</strong><small>{session.subject} · {session.sessionType}</small></div><span>{formatDuration(session.durationMinutes)}</span></div>)}</div> : <div className="focus-empty-log"><div><Timer size={19} /></div><strong>No sessions logged yet</strong><p>Complete your first focus session to start your personal log.</p></div>}</Card>
      <div className="focus-quote"><div className="quote-mark">“</div><p>Do the next right thing. Then do it again tomorrow.</p><span>YOUR PREPARATION PRINCIPLE</span></div>
      <Card className="focus-pomodoro-note"><Coffee size={16} /><div><strong>Breaks are part of the plan.</strong><p>25 / 5 and 50 / 10 sessions are presets. After a completed session, start a 5-minute break from the recap.</p></div></Card></aside></div>
  </div>
}
