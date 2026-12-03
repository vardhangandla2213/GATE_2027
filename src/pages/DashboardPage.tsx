import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { addDays, differenceInCalendarDays, endOfWeek, format, isAfter, isBefore, parseISO, startOfWeek, subDays, subWeeks } from 'date-fns'
import { Activity, ArrowDownRight, ArrowRight, ArrowUpRight, BookOpenCheck, BrainCircuit, CalendarCheck2, Check, CheckCircle2, ChevronRight, Circle, Clock3, Flame, ListTodo, Play, Sparkles, Target, TimerReset, Trophy, Zap } from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { roadmap } from '../data/roadmap'
import { useStudyStore } from '../store/useStudyStore'
import { currentLevel, dailyMinutes, displayDate, formatDuration, roadmapProgress, streakStats, subjectProgress, todayISO, totalTopics } from '../utils/stats'
import { Badge, Button, Card, EmptyState, ProgressBar } from '../components/common/UI'

const weekdayGreeting = () => {
  const hour = new Date().getHours()
  return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
}

function SummaryTile({ label, value, note, icon: Icon, tone, href }: { label: string; value: string; note: string; icon: React.ElementType; tone: string; href?: string }) {
  const content = <Card className="metric-card"><div className={`metric-icon ${tone}`}><Icon size={18} /></div><div className="metric-label">{label}</div><div className="metric-value">{value}</div><div className="metric-note">{note}</div></Card>
  return href ? <Link to={href} className="metric-link">{content}</Link> : content
}

function CountdownCard() {
  const profile = useStudyStore((state) => state.profile)
  const days = Math.max(0, differenceInCalendarDays(parseISO(profile.examDate), new Date()))
  return <Card className="countdown-card">
    <div className="countdown-orb"><div className="orb-ring orb-ring-one" /><div className="orb-ring orb-ring-two" /><span><strong>{days}</strong><small>DAYS</small></span></div>
    <div className="countdown-copy"><div className="eyebrow eyebrow-light"><span className="live-indicator" />GATE 2027 COUNTDOWN</div><h2>The next milestone<br /><em>is yours to reach.</em></h2><div className="countdown-meta"><span><CalendarCheck2 size={14} /> Exam weekends</span><b>Feb 6–7, 13–14, 20–21</b></div><div className="exam-format-chips"><span><Clock3 size={11} />3 hours</span><span>65 questions · 100 marks</span><span>10 GA · 55 DA</span></div><p>MCQ-only negative marking. Official dates can change; confirm your paper date and slot on the admit card.</p></div>
    <div className="countdown-decoration"><div className="orbit-dot" /><span>DA</span></div>
  </Card>
}

function MissionCard() {
  const navigate = useNavigate()
  const tasks = useStudyStore((state) => state.tasks)
  const today = todayISO()
  const todayTasks = tasks.filter((task) => task.date === today)
  const fallback = isBefore(parseISO(today), parseISO(roadmap[0].startDate)) ? roadmap[0].startDate : tasks.filter((task) => task.date > today).sort((a, b) => a.date.localeCompare(b.date))[0]?.date
  const missionDate = todayTasks.length ? today : fallback
  const mission = missionDate ? tasks.filter((task) => task.date === missionDate).sort((a, b) => a.plannedMinutes - b.plannedMinutes) : []
  const done = mission.filter((task) => task.completed).length
  const total = mission.length
  const firstTask = mission.find((task) => !task.completed)
  const subject = mission[0]?.subject ?? 'No scheduled day'
  const percent = total ? Math.round(done / total * 100) : 0
  const planned = mission.reduce((sum, task) => sum + task.plannedMinutes, 0)
  return <Card className="mission-card">
    <div className="card-topline"><div><span className="eyebrow">TODAY'S MISSION</span><h3>{missionDate ? displayDate(missionDate, 'EEEE, MMM d') : 'Plan complete'}</h3></div><Badge tone={missionDate === today ? 'purple' : 'blue'}>{missionDate === today ? 'DAY OF PLAN' : 'UP NEXT'}</Badge></div>
    {total ? <><div className="mission-subject"><div className="subject-mark"><BrainCircuit size={17} /></div><div><strong>{subject}</strong><span>{mission[0]?.topic}</span></div><div className="mission-time"><Clock3 size={14} />{formatDuration(planned)}</div></div>
      <div className="mission-progress-label"><span>Mission progress</span><strong>{done}<i>/{total} tasks</i></strong></div><ProgressBar value={percent} color="linear-gradient(90deg,#8b5cf6,#22d3ee)" />
      <div className="mission-task-list">{mission.slice(0, 3).map((task) => <div className={`mission-task ${task.completed ? 'mission-task-done' : ''}`} key={task.id}><span className="tiny-check">{task.completed ? <Check size={11} /> : <Circle size={10} />}</span><span>{task.title}</span><small>{formatDuration(task.plannedMinutes)}</small></div>)}{total > 3 && <div className="mission-extra">+{total - 3} more blocks in today’s planner</div>}</div>
      <div className="mission-actions"><Button onClick={() => navigate('/focus')}><Play size={14} fill="currentColor" />{firstTask ? 'Start studying' : 'Open focus mode'}</Button><button className="text-button" onClick={() => navigate('/today')}>Open mission <ArrowRight size={14} /></button></div>
    </> : <EmptyState icon={<CheckCircle2 size={22} />} title="Your roadmap is complete" description="You have reached the end of the current preparation calendar." />}
  </Card>
}

function HeatmapCard() {
  const tasks = useStudyStore((state) => state.tasks)
  const sessions = useStudyStore((state) => state.sessions)
  const dates = useMemo(() => Array.from({ length: 84 }, (_, index) => format(addDays(startOfWeek(subWeeks(new Date(), 11), { weekStartsOn: 1 }), index), 'yyyy-MM-dd')), [])
  const intensity = (date: string) => {
    const mins = dailyMinutes({ tasks, sessions }, date)
    return mins === 0 ? 0 : mins < 30 ? 1 : mins < 90 ? 2 : mins < 150 ? 3 : 4
  }
  return <Card className="heatmap-card"><div className="section-heading compact-heading"><div><span className="eyebrow">CONSISTENCY</span><h3>Show up, one square at a time</h3></div><span className="heatmap-period">LAST 12 WEEKS</span></div>
    <div className="heatmap-wrap"><div className="heatmap-weekdays"><span>Mon</span><span>Wed</span><span>Fri</span></div><div className="heatmap-grid">{dates.map((date, index) => <div key={date} className={`heat-cell heat-${intensity(date)}`} title={`${displayDate(date, 'MMM d, yyyy')} · ${formatDuration(dailyMinutes({ tasks, sessions }, date))}`} aria-label={`${date}: ${dailyMinutes({ tasks, sessions }, date)} minutes`} />)}</div></div>
    <div className="heatmap-legend"><span>Less</span>{[0, 1, 2, 3, 4].map((level) => <i key={level} className={`heat-cell heat-${level}`} />)}<span>More</span><span className="heatmap-data-note">Based on recorded study minutes</span></div>
  </Card>
}

function StudyHoursCard() {
  const tasks = useStudyStore((state) => state.tasks)
  const sessions = useStudyStore((state) => state.sessions)
  const data = useMemo(() => Array.from({ length: 8 }, (_, index) => {
    const start = startOfWeek(subDays(new Date(), 7 * (7 - index)), { weekStartsOn: 1 })
    const end = endOfWeek(start, { weekStartsOn: 1 })
    const dates = Array.from({ length: 7 }, (_, day) => format(addDays(start, day), 'yyyy-MM-dd'))
    const minutes = dates.reduce((sum, date) => sum + dailyMinutes({ tasks, sessions }, date), 0)
    return { week: format(start, 'MMM d'), hours: Math.round(minutes / 60 * 10) / 10 }
  }), [tasks, sessions])
  const total = data.reduce((sum, item) => sum + item.hours, 0)
  return <Card className="study-chart-card"><div className="section-heading compact-heading"><div><span className="eyebrow">WEEKLY STUDY HOURS</span><h3>Time invested</h3></div><strong className="chart-total">{total.toFixed(1)}<small> hrs</small></strong></div>
    {total ? <div className="dashboard-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={data} margin={{ top: 8, right: 4, left: -24, bottom: 0 }}><defs><linearGradient id="hoursGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8b5cf6" stopOpacity={.35} /><stop offset="100%" stopColor="#8b5cf6" stopOpacity={0} /></linearGradient></defs><CartesianGrid stroke="rgba(148,163,184,.08)" vertical={false} /><XAxis dataKey="week" axisLine={false} tickLine={false} tick={{ fill: '#73819a', fontSize: 10 }} /><YAxis axisLine={false} tickLine={false} tick={{ fill: '#73819a', fontSize: 10 }} /><Tooltip contentStyle={{ background: '#121a2b', border: '1px solid #273148', borderRadius: 10, color: '#eef2ff' }} formatter={(value) => [`${value} hours`, 'Study time']} /><Area type="monotone" dataKey="hours" stroke="#9d7bff" strokeWidth={2} fill="url(#hoursGradient)" /></AreaChart></ResponsiveContainer></div> : <EmptyState icon={<Activity size={20} />} title="Your first hour starts here" description="Logged sessions and task time will appear in this weekly trend." />}
  </Card>
}

function SubjectProgressCard() {
  const topics = useStudyStore((state) => state.topics)
  const progress = subjectProgress({ topics })
  return <Card className="subjects-card"><div className="section-heading compact-heading"><div><span className="eyebrow">SYLLABUS COVERAGE</span><h3>Seven subjects. One clear path.</h3></div><Link className="text-button" to="/syllabus">View syllabus <ArrowRight size={14} /></Link></div>
    <div className="subject-progress-grid">{progress.map((subject) => <Link to={`/syllabus?subject=${subject.id}`} className="subject-progress-item" key={subject.id} style={{ '--subject-accent': subject.accent } as React.CSSProperties}><span className="subject-dot" /><div className="subject-progress-copy"><div><strong>{subject.shortName}</strong><span>{subject.completed}/{subject.topicsTotal}</span></div><ProgressBar value={subject.percentage} color={subject.accent} /><small>{subject.weak ? `${subject.weak} weak topic${subject.weak > 1 ? 's' : ''}` : subject.confidence ? `Confidence ${subject.confidence}/5` : 'No topics started'}</small></div><b>{subject.percentage}%</b></Link>)}</div>
  </Card>
}

function UpcomingCard() {
  const today = todayISO()
  const tests = useStudyStore((state) => state.tasks).filter((task) => task.category === 'Test' && task.date >= today && !task.completed).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4)
  return <Card className="upcoming-card"><div className="section-heading compact-heading"><div><span className="eyebrow">UP NEXT</span><h3>Upcoming milestones</h3></div><Link className="icon-link" to="/roadmap"><ChevronRight size={17} /></Link></div>
    {tests.length ? <div className="upcoming-list">{tests.map((task) => <div className="upcoming-row" key={task.id}><div className="upcoming-date"><b>{format(parseISO(task.date), 'dd')}</b><small>{format(parseISO(task.date), 'MMM')}</small></div><div className="upcoming-copy"><strong>{task.title}</strong><span>{task.subject}</span></div><Badge tone={task.title.includes('Full GATE mock') ? 'rose' : 'blue'}>{task.title.includes('Full GATE mock') ? 'MOCK' : 'TEST'}</Badge></div>)}</div> : <EmptyState icon={<CalendarCheck2 size={20} />} title="All caught up" description="There are no open tests on the calendar." />}
    <div className="upcoming-note"><Sparkles size={14} /><span>Weekly tests build from 20 topic questions to 35 by Week 9.</span></div>
  </Card>
}

function WeeklySnapshot() {
  const tasks = useStudyStore((state) => state.tasks)
  const sessions = useStudyStore((state) => state.sessions)
  const topics = useStudyStore((state) => state.topics)
  const tests = useStudyStore((state) => state.tests)
  const today = todayISO()
  const week = roadmap.find((item) => today >= item.startDate && today <= item.endDate) ?? roadmap[0]
  const weekTasks = tasks.filter((task) => task.weekId === week.id)
  const scheduledDates = new Set(weekTasks.map((task) => task.date))
  const actual = weekTasks.reduce((sum, task) => sum + task.actualMinutes, 0) + sessions.filter((session) => session.date >= week.startDate && session.date <= week.endDate && !session.taskId).reduce((sum, session) => sum + session.durationMinutes, 0)
  const planned = weekTasks.reduce((sum, task) => sum + task.plannedMinutes, 0)
  const completion = weekTasks.length ? Math.round(weekTasks.filter((task) => task.completed).length / weekTasks.length * 100) : 0
  const questionCount = weekTasks.reduce((sum, task) => sum + (task.questionsSolved ?? 0), 0)
  const pyqCount = weekTasks.reduce((sum, task) => sum + (task.pyqsSolved ?? 0), 0)
  const latest = tests.filter((test) => test.date >= week.startDate && test.date <= week.endDate).sort((a, b) => b.date.localeCompare(a.date))[0]
  void topics
  return <Card className="weekly-snapshot"><div className="section-heading compact-heading"><div><span className="eyebrow">WEEK {week.weekNumber} · {format(parseISO(week.startDate), 'MMM d')}–{format(parseISO(week.endDate), 'MMM d')}</span><h3>Weekly performance</h3></div><Link className="text-button" to="/analytics">Review data <ArrowRight size={14} /></Link></div>
    <div className="snapshot-grid"><div className="snapshot-stat"><span>Planned hours</span><strong>{formatDuration(planned)}</strong><small>{scheduledDates.size} study days on the plan</small></div><div className="snapshot-stat"><span>Actual study time</span><strong>{formatDuration(actual)}</strong><small>From your logged sessions</small></div><div className="snapshot-stat"><span>Task completion</span><strong>{completion}%</strong><small>{weekTasks.filter((task) => task.completed).length} of {weekTasks.length} blocks done</small></div><div className="snapshot-stat"><span>Questions solved</span><strong>{questionCount}</strong><small>{pyqCount} PYQs logged{latest ? ` · Test ${latest.score}/${latest.totalMarks}` : ''}</small></div></div>
  </Card>
}

export default function DashboardPage() {
  const profile = useStudyStore((state) => state.profile)
  const tasks = useStudyStore((state) => state.tasks)
  const topics = useStudyStore((state) => state.topics)
  const sessions = useStudyStore((state) => state.sessions)
  const xp = profile.xp
  const level = currentLevel(xp)
  const streak = streakStats({ tasks, sessions })
  const topicDone = topics.filter((topic) => topic.status === 'Completed').length
  const hours = taskMinutesFromData(tasks, sessions)
  const roadmapDone = roadmapProgress(tasks)
  const today = todayISO()
  const hoursThisWeek = useMemo(() => {
    const start = format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd')
    const end = format(endOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd')
    return Array.from({ length: 7 }, (_, index) => dailyMinutes({ tasks, sessions }, format(addDays(parseISO(start), index), 'yyyy-MM-dd'))).reduce((sum, value) => sum + value, 0)
  }, [tasks, sessions])
  const consistency = hours ? 'Your logged effort is turning into real momentum.' : 'Your journey starts with your first session. Let’s make today count.'
  return <div className="dashboard-page page-enter">
    <div className="dashboard-welcome"><div><div className="eyebrow"><span className="live-indicator" />{weekdayGreeting()} · {format(new Date(), 'EEEE, MMMM d')}</div><h2>Welcome back, <em>{profile.name || 'Scholar'}.</em></h2><p>{consistency}</p></div><div className="dashboard-quick-actions"><Link to="/today" className="quick-action"><ListTodo size={15} />Plan today</Link><Link to="/focus" className="quick-action quick-action-primary"><Play size={14} fill="currentColor" />Focus session</Link></div></div>
    <CountdownCard />
    <div className="metric-grid">
      <SummaryTile label="ROADMAP COMPLETE" value={`${roadmapDone}%`} note={`${tasks.filter((task) => task.completed).length} task blocks completed`} icon={Target} tone="metric-purple" href="/roadmap" />
      <SummaryTile label="SYLLABUS COMPLETE" value={`${totalTopics ? Math.round(topicDone / totalTopics * 100) : 0}%`} note={`${topicDone} of ${totalTopics} topics marked complete`} icon={BookOpenCheck} tone="metric-blue" href="/syllabus" />
      <SummaryTile label="STUDY TIME" value={formatDuration(hours)} note={`${formatDuration(hoursThisWeek)} this week`} icon={Clock3} tone="metric-cyan" href="/analytics" />
      <SummaryTile label="CURRENT STREAK" value={`${streak.current} day${streak.current === 1 ? '' : 's'}`} note={`${streak.longest} day personal best`} icon={Flame} tone="metric-orange" />
      <SummaryTile label="TOTAL XP" value={xp.toLocaleString()} note={`${level.remaining} XP to next level`} icon={Zap} tone="metric-yellow" href="/achievements" />
      <SummaryTile label="CURRENT LEVEL" value={`LVL ${level.level}`} note={level.title} icon={Trophy} tone="metric-green" href="/achievements" />
    </div>
    <div className="dashboard-primary-grid"><MissionCard /><StudyHoursCard /></div>
    <div className="dashboard-primary-grid dashboard-secondary-grid"><HeatmapCard /><UpcomingCard /></div>
    <SubjectProgressCard />
    <WeeklySnapshot />
    <div className="dashboard-footer-note"><Sparkles size={14} /><span>{today < '2026-12-01' ? 'The preparation calendar begins Dec 1, 2026.' : 'Small progress today. Stronger performance tomorrow.'}</span><Link to="/roadmap">View the full plan <ArrowRight size={13} /></Link></div>
  </div>
}

function taskMinutesFromData(tasks: ReturnType<typeof useStudyStore.getState>['tasks'], sessions: ReturnType<typeof useStudyStore.getState>['sessions']) {
  const taskTotal = tasks.reduce((sum, task) => sum + Math.max(0, task.actualMinutes), 0)
  const standalone = sessions.filter((session) => !session.taskId).reduce((sum, session) => sum + session.durationMinutes, 0)
  return taskTotal + standalone
}
