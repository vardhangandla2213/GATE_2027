import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { addDays, addMonths, addWeeks, endOfMonth, format, getDay, isSameMonth, parseISO, startOfMonth, startOfWeek, subDays, subMonths, subWeeks } from 'date-fns'
import { ArrowDown, ArrowRight, ArrowUpRight, CalendarDays, CalendarRange, Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, CircleDot, Clock3, Grid2X2, List, MapPin, Sparkles, Target } from 'lucide-react'
import type { RoadmapWeek } from '../types'
import { roadmap } from '../data/roadmap'
import { useStudyStore } from '../store/useStudyStore'
import { dailyMinutes, displayDate, formatDuration, todayISO } from '../utils/stats'
import { Badge, Button, Card, Modal, ProgressBar } from '../components/common/UI'

type ViewType = 'timeline' | 'grid' | 'calendar'

const accents = ['#a78bfa', '#8b5cf6', '#60a5fa', '#22d3ee', '#34d399', '#4ade80', '#fbbf24', '#fb7185', '#f472b6', '#c084fc']

function getStatus(week: RoadmapWeek, percent: number) {
  const today = todayISO()
  if (percent === 100) return { label: 'Completed', tone: 'green' as const }
  if (today >= week.startDate && today <= week.endDate) return { label: 'In progress', tone: 'purple' as const }
  if (today > week.endDate) return { label: 'Needs revision', tone: 'amber' as const }
  return { label: 'Upcoming', tone: 'blue' as const }
}

function WeekCard({ week, index, active, onOpen }: { week: RoadmapWeek; index: number; active: boolean; onOpen: () => void }) {
  const allTasks = useStudyStore((state) => state.tasks)
  const tasks = allTasks.filter((task) => task.weekId === week.id)
  const completed = tasks.filter((task) => task.completed).length
  const percent = tasks.length ? Math.round(completed / tasks.length * 100) : 0
  const status = getStatus(week, percent)
  return <button className={`roadmap-week-card ${active ? 'roadmap-week-active' : ''}`} onClick={onOpen} style={{ '--week-accent': accents[index % accents.length] } as React.CSSProperties}>
    <div className="roadmap-card-top"><div className="week-marker"><span>{String(week.weekNumber).padStart(2, '0')}</span></div><Badge tone={status.tone}>{status.label}</Badge></div>
    <div className="roadmap-card-date">{displayDate(week.startDate, 'MMM d')} — {displayDate(week.endDate, 'MMM d')}</div><h3>{week.subject}</h3><p>{week.topic}</p>
    <div className="roadmap-card-progress"><span>Weekly completion</span><b>{percent}%</b></div><ProgressBar value={percent} color={accents[index % accents.length]} />
    <div className="roadmap-card-foot"><span><Clock3 size={13} />{week.plannedHours}h planned</span><span><Target size={13} />{week.testQuestionTarget + 10} Q test</span><ChevronRight size={15} /></div>
    {active && <div className="you-are-here"><MapPin size={13} fill="currentColor" /> You are here</div>}
  </button>
}

function WeekDetail({ week, onClose }: { week: RoadmapWeek; onClose: () => void }) {
  const navigate = useNavigate()
  const allTasks = useStudyStore((state) => state.tasks)
  const tasks = allTasks.filter((task) => task.weekId === week.id)
  const completed = tasks.filter((task) => task.completed).length
  const percent = tasks.length ? Math.round(completed / tasks.length * 100) : 0
  const status = getStatus(week, percent)
  return <Modal open onClose={onClose} title={`${week.title} · ${week.subject}`} size="lg">
    <div className="week-detail-hero"><div><Badge tone={status.tone}>{status.label}</Badge><p>{displayDate(week.startDate, 'MMM d, yyyy')} — {displayDate(week.endDate, 'MMM d, yyyy')}</p><h3>{week.topic}</h3><span>{week.topicDetails}</span></div><div className="week-detail-score"><strong>{percent}%</strong><small>{completed} / {tasks.length} blocks done</small><ProgressBar value={percent} /></div></div>
    <div className="week-detail-targets"><div><span>Planned study</span><strong>{week.plannedHours} hours</strong></div><div><span>Weekly timed test</span><strong>10 GA + {week.testQuestionTarget} topic Q</strong></div><div><span>Question format</span><strong>MCQ · MSQ · NAT</strong></div></div>
    <div className="week-plan-heading"><div><span className="eyebrow">DAY-BY-DAY PLAN</span><h4>Follow the prompts. Adjust the pace.</h4></div><Badge tone="blue">{week.dailyPlan.length} DAYS</Badge></div>
    <div className="week-detail-days">{week.dailyPlan.map((day) => {
      const dayTasks = tasks.filter((task) => task.originalDate === day.date)
      const dayDone = dayTasks.filter((task) => task.completed).length
      return <div className="week-detail-day" key={day.date}><div className="week-day-date"><b>{format(parseISO(day.date), 'dd')}</b><span>{format(parseISO(day.date), 'EEE')}</span></div><div className="week-day-info"><strong>{day.focus}</strong><small>{day.subject}{day.generatedBreakdown ? ' · generated time split' : ''}</small><div className="week-day-task-tags">{day.tasks.map((task) => <span key={task.id}>{task.title} <i>{formatDuration(task.plannedMinutes)}</i></span>)}</div></div><div className={`week-day-check ${dayDone === dayTasks.length && dayTasks.length ? 'done' : ''}`}>{dayDone === dayTasks.length && dayTasks.length ? <Check size={14} /> : `${dayDone}/${dayTasks.length}`}</div><button className="icon-button tiny" title="Open daily planner" onClick={() => { navigate(`/today?date=${day.date}`); onClose() }}><ArrowUpRight size={15} /></button></div>
    })}</div>
    <div className="week-detail-note"><Sparkles size={14} /><p><b>Roadmap source:</b> Weekly dates, subject order, day focus prompts and test progression follow the uploaded PDF. Any labeled generated time split breaks down its flexible weekend or analysis block for the planner.</p></div>
    <div className="modal-actions"><Button variant="secondary" onClick={onClose}>Close</Button><Button onClick={() => { navigate(`/today?date=${week.startDate}`); onClose() }}>Open week <ArrowRight size={14} /></Button></div>
  </Modal>
}

export function RoadmapCalendar() {
  const navigate = useNavigate()
  const [mode, setMode] = useState<'month' | 'week' | 'day'>('month')
  const [selectedDate, setSelectedDate] = useState(todayISO())
  const tasks = useStudyStore((state) => state.tasks)
  const sessions = useStudyStore((state) => state.sessions)
  const errors = useStudyStore((state) => state.errors)
  const topics = useStudyStore((state) => state.topics)
  const selected = parseISO(selectedDate)
  const month = startOfMonth(selected)
  const monthGridStart = subDays(month, (getDay(month) + 6) % 7)
  const monthDays = Array.from({ length: 42 }, (_, index) => addDays(monthGridStart, index))
  const weekStart = startOfWeek(selected, { weekStartsOn: 1 })
  const weekDays = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index))
  const selectedTasks = tasks.filter((task) => task.date === selectedDate)
  const dueErrors = errors.filter((error) => error.status !== 'Resolved' && error.nextReview === selectedDate)
  const dueTopics = topics.filter((topic) => topic.nextRevision === selectedDate)
  const selectedWeek = roadmap.find((week) => selectedDate >= week.startDate && selectedDate <= week.endDate)
  const move = (direction: number) => {
    const next = mode === 'month' ? addMonths(selected, direction) : mode === 'week' ? addWeeks(selected, direction) : addDays(selected, direction)
    setSelectedDate(format(next, 'yyyy-MM-dd'))
  }
  const dayEvents = (date: string) => {
    const dayTasks = tasks.filter((task) => task.date === date)
    const dayErrors = errors.filter((error) => error.status !== 'Resolved' && error.nextReview === date)
    const dayTopics = topics.filter((topic) => topic.nextRevision === date)
    const testCount = dayTasks.filter((task) => task.category === 'Test').length
    const actual = dailyMinutes({ tasks, sessions }, date)
    return { dayTasks, dayErrors, dayTopics, testCount, actual }
  }
  const openDay = (date: string) => setSelectedDate(date)
  return <div className="calendar-view-card surface-card">
    <div className="calendar-controls calendar-view-controls"><button className="icon-button" onClick={() => move(-1)} aria-label="Previous period"><ChevronLeft size={16} /></button><div className="calendar-title-wrap"><h3>{mode === 'month' ? format(month, 'MMMM yyyy') : mode === 'week' ? `${format(weekStart, 'MMM d')} – ${format(addDays(weekStart, 6), 'MMM d, yyyy')}` : displayDate(selectedDate, 'EEEE, MMM d, yyyy')}</h3>{selectedWeek && <small>Week {selectedWeek.weekNumber} · {selectedWeek.subject}</small>}</div><button className="icon-button" onClick={() => move(1)} aria-label="Next period"><ChevronRight size={16} /></button><button className="today-reset" onClick={() => setSelectedDate(todayISO())}>Today</button><div className="calendar-mode-toggle">{(['month', 'week', 'day'] as const).map((item) => <button key={item} className={mode === item ? 'selected' : ''} onClick={() => setMode(item)}>{item}</button>)}</div></div>
    {mode === 'month' && <><div className="calendar-grid calendar-weekdays">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => <div key={day}>{day}</div>)}</div><div className="calendar-grid">{monthDays.map((day) => {
      const date = format(day, 'yyyy-MM-dd')
      const week = roadmap.find((item) => date >= item.startDate && date <= item.endDate)
      const events = dayEvents(date)
      return <button key={date} className={`calendar-day ${!isSameMonth(day, month) ? 'calendar-day-muted' : ''} ${week ? 'calendar-day-planned' : ''} ${date === todayISO() ? 'calendar-day-today' : ''} ${date === selectedDate ? 'calendar-day-selected' : ''} ${events.actual ? 'calendar-day-studied' : ''}`} style={week ? { '--week-accent': accents[week.weekNumber - 1] } as React.CSSProperties : undefined} onClick={() => navigate(`/today?date=${date}`)} aria-label={`Open planner for ${displayDate(date, 'MMMM d, yyyy')}`}><span>{format(day, 'd')}</span>{week && <small>W{week.weekNumber}</small>}<div className="calendar-day-markers">{events.testCount > 0 && <i className="calendar-marker-test" title="Test scheduled" />}{events.dayErrors.length + events.dayTopics.length > 0 && <i className="calendar-marker-review" title="Revision due" />}{events.actual > 0 && <i className="calendar-marker-study" title="Study recorded" />}</div><em>{events.dayTasks.length ? `${events.dayTasks.length} blocks` : ''}</em></button>
    })}</div><div className="calendar-legend"><span><i className="calendar-marker-test" />Test</span><span><i className="calendar-marker-review" />Revision reminder</span><span><i className="calendar-marker-study" />Study logged</span><small>Select any date to inspect it</small></div></>}
    {mode === 'week' && <div className="calendar-week-view">{weekDays.map((day) => {
      const date = format(day, 'yyyy-MM-dd')
      const events = dayEvents(date)
      const week = roadmap.find((item) => date >= item.startDate && date <= item.endDate)
      return <button key={date} className={`calendar-week-day ${date === selectedDate ? 'calendar-week-day-selected' : ''} ${date === todayISO() ? 'calendar-week-day-today' : ''}`} onClick={() => navigate(`/today?date=${date}`)}><div className="calendar-week-day-head"><span>{format(day, 'EEE')}</span><b>{format(day, 'd')}</b></div><small>{week ? `W${week.weekNumber} · ${week.subject}` : 'No roadmap block'}</small>{events.dayTasks.slice(0, 4).map((task) => <span key={task.id} className={`calendar-task-chip ${task.category === 'Test' ? 'calendar-chip-test' : task.completed ? 'calendar-chip-done' : ''}`}>{task.completed && <Check size={9} />}{task.title}</span>)}{events.dayTasks.length > 4 && <em>+{events.dayTasks.length - 4} blocks</em>}{events.dayErrors.length + events.dayTopics.length > 0 && <span className="calendar-reminder-chip">{events.dayErrors.length + events.dayTopics.length} review due</span>}{events.actual > 0 && <span className="calendar-hours-chip">{formatDuration(events.actual)} studied</span>}</button>
    })}</div>}
    {mode === 'day' && <div className="calendar-day-detail"><div className="calendar-day-detail-top"><div className="calendar-selected-date-mark"><CalendarDays size={18} /></div><div><span className="eyebrow">{selectedDate === todayISO() ? 'TODAY' : selectedDate > todayISO() ? 'PLANNED DAY' : 'PAST DATE'}</span><h4>{displayDate(selectedDate, 'EEEE, MMMM d')}</h4><p>{selectedWeek ? `Week ${selectedWeek.weekNumber} · ${selectedWeek.subject}` : 'Outside the roadmap schedule'}</p></div><div className="calendar-day-hours"><strong>{formatDuration(dailyMinutes({ tasks, sessions }, selectedDate))}</strong><span>actual study</span></div></div>
      {selectedTasks.length ? <div className="calendar-day-task-list">{selectedTasks.map((task) => <div key={task.id}><span className={`calendar-task-status ${task.completed ? 'done' : ''}`}>{task.completed && <Check size={10} />}</span><div><strong>{task.title}</strong><small>{task.subject} · {formatDuration(task.plannedMinutes)} planned{task.actualMinutes ? ` · ${formatDuration(task.actualMinutes)} actual` : ''}</small></div><Badge tone={task.category === 'Test' ? 'rose' : 'neutral'}>{task.category}</Badge></div>)}</div> : <div className="calendar-day-no-tasks">No roadmap task is scheduled for this date. You can add a personal block in the planner.</div>}
      {(dueErrors.length > 0 || dueTopics.length > 0) && <div className="calendar-day-reviews"><span className="eyebrow">REVISION REMINDERS</span>{dueErrors.map((error) => <div key={error.id}><i className="calendar-marker-review" /><span>{error.question || error.subject}</span><Badge tone="amber">Error</Badge></div>)}{dueTopics.map((topic) => <div key={topic.id}><i className="calendar-marker-review" /><span>{topic.topic}</span><Badge tone="purple">Syllabus</Badge></div>)}</div>}
      <div className="calendar-day-actions"><Button variant="secondary" onClick={() => { setMode('week'); setSelectedDate(format(weekStart, 'yyyy-MM-dd')) }}>Open week view</Button><Button onClick={() => navigate(`/today?date=${selectedDate}`)}>Open daily planner <ArrowRight size={13} /></Button></div></div>}
  </div>
}

export function CalendarSideNote() {
  return <Card className="calendar-side-note"><div className="calendar-note-icon"><CalendarDays size={17} /></div><span className="eyebrow">CALENDAR NOTE</span><h3>Monthly · weekly · daily</h3><p>View roadmap blocks, weekly tests, recorded study and spaced-revision reminders. Select a date to inspect its tasks or open the daily planner to edit and reschedule.</p><div className="calendar-side-legend"><span><i className="calendar-marker-test" />Tests & mocks</span><span><i className="calendar-marker-review" />Revision reminders</span><span><i className="calendar-marker-study" />Study completed</span></div></Card>
}

export default function RoadmapPage() {
  const [view, setView] = useState<ViewType>('timeline')
  const [selected, setSelected] = useState<RoadmapWeek | null>(null)
  const today = todayISO()
  const activeWeek = roadmap.find((week) => today >= week.startDate && today <= week.endDate)?.id
  const completedTasks = useStudyStore((state) => state.tasks.filter((task) => task.completed).length)
  const allTasks = useStudyStore((state) => state.tasks.length)
  const allTopics = useStudyStore((state) => state.topics)
  const completedTopics = allTopics.filter((topic) => topic.status === 'Completed').length
  return <div className="page-enter">
    <div className="page-heading-row"><div><span className="eyebrow">THE PREPARATION JOURNEY</span><h2>Study roadmap</h2><p>Ten weeks. Seven subjects. A plan anchored in the schedule you shared.</p></div><div className="roadmap-view-toggle">{([['timeline', List, 'Timeline'], ['grid', Grid2X2, 'Grid'], ['calendar', CalendarRange, 'Calendar']] as const).map(([id, Icon, label]) => <button key={id} className={view === id ? 'selected' : ''} onClick={() => setView(id)}><Icon size={15} /><span>{label}</span></button>)}</div></div>
    <Card className="roadmap-summary"><div className="roadmap-summary-copy"><div className="summary-route-mark"><CircleDot size={21} /></div><div><span className="eyebrow">CURRENT CAMPAIGN</span><h3>From fundamentals to final revision</h3><p>Dec 1, 2026 — Feb 5, 2027 <span>·</span> Official exam weekends: Feb 6–21</p></div></div><div className="roadmap-summary-stats"><div><strong>{roadmap.length}</strong><span>WEEKS</span></div><div><strong>{completedTasks}<small>/{allTasks}</small></strong><span>TASK BLOCKS</span></div><div><strong>{completedTopics}<small>/{allTopics.length}</small></strong><span>TOPICS COMPLETE</span></div></div></Card>
    {view === 'calendar' ? <div className="roadmap-calendar-wrap"><RoadmapCalendar /><CalendarSideNote /></div> : <div className={`roadmap-weeks roadmap-${view}`}>{roadmap.map((week, index) => <div key={week.id} className="roadmap-node-wrap"><div className="roadmap-connector"><div className={`roadmap-node ${week.id === activeWeek ? 'node-current' : ''} ${today > week.endDate ? 'node-past' : ''}`}>{today > week.endDate ? <Check size={14} /> : week.weekNumber}</div>{index < roadmap.length - 1 && <div className="roadmap-line" />}</div><WeekCard week={week} index={index} active={week.id === activeWeek} onOpen={() => setSelected(week)} /></div>)}</div>}
    <div className="roadmap-source-note"><Sparkles size={15} /><span><b>Plan integrity:</b> weekly dates, subjects, daily focus prompts, Saturday test cadence, Sunday review, and final mock dates are transcribed from the PDF. Topic summaries are generated overviews because the PDF schedules by subject rather than individual subtopics; flexible weekend time splits are labeled as generated.</span><a href="https://gate2027.iitm.ac.in/important_dates" target="_blank" rel="noreferrer">Official exam dates <ArrowUpRight size={13} /></a></div>
    {selected && <WeekDetail week={selected} onClose={() => setSelected(null)} />}
  </div>
}
