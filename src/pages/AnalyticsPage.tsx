import { useMemo, useState } from 'react'
import { format, parseISO } from 'date-fns'
import { Activity, ArrowRight, BarChart3, BookOpenCheck, CalendarDays, CheckCircle2, Clock3, FilePlus2, Filter, ListChecks, Plus, Target, Trash2, TrendingUp, Trophy } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { roadmap } from '../data/roadmap'
import { syllabus } from '../data/syllabus'
import type { TestRecord, TestType } from '../types'
import { useStudyStore } from '../store/useStudyStore'
import { dailyMinutes, displayDate, formatDuration, testAccuracy, todayISO } from '../utils/stats'
import { notify } from '../utils/ui'
import { Badge, Button, Card, EmptyState, Modal, ProgressBar } from '../components/common/UI'

const testTypes: TestType[] = ['Topic Test', 'Weekly Test', 'Subject Test', 'Mock Test', 'Full-Length GATE Mock']
const testSubjects = ['All Subjects', ...syllabus.map((subject) => subject.name), 'General Aptitude']

function TestEditor({ onClose }: { onClose: () => void }) {
  const addTest = useStudyStore((state) => state.addTest)
  const [name, setName] = useState('')
  const [testType, setTestType] = useState<TestType>('Weekly Test')
  const [date, setDate] = useState(todayISO())
  const [subject, setSubject] = useState('All Subjects')
  const [totalMarks, setTotalMarks] = useState(100)
  const [score, setScore] = useState(0)
  const [correct, setCorrect] = useState(0)
  const [incorrect, setIncorrect] = useState(0)
  const [unattempted, setUnattempted] = useState(0)
  const [durationMinutes, setDurationMinutes] = useState(60)
  const [notes, setNotes] = useState('')
  const [weakAreas, setWeakAreas] = useState('')
  const attempted = correct + incorrect
  const save = () => {
    if (!name.trim() || score < 0 || score > totalMarks || totalMarks <= 0) return
    const record: TestRecord = { id: crypto.randomUUID(), name: name.trim(), testType, date, subject, totalMarks, score, attempted, correct, incorrect, unattempted, durationMinutes, notes, weakAreas }
    addTest(record)
    notify('Test score saved. Analytics are updated.')
    onClose()
  }
  return <Modal open onClose={onClose} title="Record a test" size="lg"><div className="form-grid">
    <label className="field field-full"><span>Test name</span><input value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Probability — weekly test" autoFocus /></label>
    <label className="field"><span>Test type</span><select value={testType} onChange={(event) => setTestType(event.target.value as TestType)}>{testTypes.map((value) => <option key={value}>{value}</option>)}</select></label><label className="field"><span>Date</span><input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label>
    <label className="field field-full"><span>Subject</span><select value={subject} onChange={(event) => setSubject(event.target.value)}>{testSubjects.map((value) => <option key={value}>{value}</option>)}</select></label>
    <label className="field"><span>Total marks</span><input type="number" min="1" value={totalMarks} onChange={(event) => setTotalMarks(Number(event.target.value))} /></label><label className="field"><span>Marks obtained</span><input type="number" min="0" value={score} onChange={(event) => setScore(Number(event.target.value))} /></label>
    <label className="field"><span>Correct</span><input type="number" min="0" value={correct} onChange={(event) => setCorrect(Math.max(0, Number(event.target.value)))} /></label><label className="field"><span>Incorrect</span><input type="number" min="0" value={incorrect} onChange={(event) => setIncorrect(Math.max(0, Number(event.target.value)))} /></label>
    <label className="field"><span>Attempted <small>Calculated</small></span><input value={attempted} readOnly /></label><label className="field"><span>Unattempted</span><input type="number" min="0" value={unattempted} onChange={(event) => setUnattempted(Math.max(0, Number(event.target.value)))} /></label>
    <label className="field"><span>Time spent (minutes)</span><input type="number" min="0" value={durationMinutes} onChange={(event) => setDurationMinutes(Math.max(0, Number(event.target.value)))} /></label><label className="field"><span>Weak areas</span><input value={weakAreas} onChange={(event) => setWeakAreas(event.target.value)} placeholder="Comma separated" /></label>
    <label className="field field-full"><span>Notes</span><textarea rows={3} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="What should you carry into the next review?" /></label>
  </div><div className="modal-actions"><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={save} disabled={!name.trim() || score > totalMarks}>Save test record</Button></div></Modal>
}

function TestHistory({ tests, onDelete }: { tests: TestRecord[]; onDelete: (id: string) => void }) {
  return <Card className="test-history-card"><div className="section-heading"><div><span className="eyebrow">TEST LOG</span><h3>Recent results</h3></div><Badge tone="blue">{tests.length} RECORDS</Badge></div>{tests.length ? <div className="test-table-wrap"><table className="test-table"><thead><tr><th>TEST</th><th>DATE</th><th>TYPE</th><th>SCORE</th><th>ACCURACY</th><th>TIME</th><th /></tr></thead><tbody>{[...tests].sort((a, b) => b.date.localeCompare(a.date)).map((test) => <tr key={test.id}><td><strong>{test.name}</strong><small>{test.subject}</small></td><td>{displayDate(test.date, 'MMM d, yyyy')}</td><td><Badge tone={test.testType.includes('Mock') ? 'rose' : 'neutral'}>{test.testType}</Badge></td><td><b>{test.score}</b><span className="table-muted"> / {test.totalMarks}</span></td><td>{testAccuracy(test.correct, test.attempted)}%</td><td>{formatDuration(test.durationMinutes)}</td><td><button className="icon-button tiny danger-icon" aria-label="Delete test" onClick={() => { if (confirm(`Delete “${test.name}”?`)) onDelete(test.id) }}><Trash2 size={14} /></button></td></tr>)}</tbody></table></div> : <EmptyState icon={<BarChart3 size={21} />} title="Your test log is ready" description="Record a test to build your score and accuracy history." />}</Card>
}

function WeeklyReview() {
  const [weekId, setWeekId] = useState(() => roadmap.find((week) => todayISO() >= week.startDate && todayISO() <= week.endDate)?.id ?? roadmap[0].id)
  const tasks = useStudyStore((state) => state.tasks)
  const sessions = useStudyStore((state) => state.sessions)
  const tests = useStudyStore((state) => state.tests)
  const topics = useStudyStore((state) => state.topics)
  const reviews = useStudyStore((state) => state.reviews)
  const updateReview = useStudyStore((state) => state.updateReview)
  const week = roadmap.find((item) => item.id === weekId) ?? roadmap[0]
  const review = reviews.find((item) => item.weekId === weekId)
  const weekTasks = tasks.filter((task) => task.weekId === week.id)
  const actualMinutes = weekTasks.reduce((sum, task) => sum + task.actualMinutes, 0) + sessions.filter((session) => !session.taskId && session.date >= week.startDate && session.date <= week.endDate).reduce((sum, session) => sum + session.durationMinutes, 0)
  const plannedMinutes = weekTasks.reduce((sum, task) => sum + task.plannedMinutes, 0)
  const done = weekTasks.filter((task) => task.completed).length
  const completion = weekTasks.length ? Math.round(done / weekTasks.length * 100) : 0
  const questions = weekTasks.reduce((sum, task) => sum + (task.questionsSolved ?? 0), 0)
  const pyqs = weekTasks.reduce((sum, task) => sum + (task.pyqsSolved ?? 0), 0)
  const test = tests.filter((item) => item.date >= week.startDate && item.date <= week.endDate).sort((a, b) => b.date.localeCompare(a.date))[0]
  const topicsComplete = topics.filter((topic) => topic.status === 'Completed').length
  const weakAreas = topics.filter((topic) => topic.confidence > 0 && topic.confidence <= 2).map((topic) => topic.topic).slice(0, 4)
  const write = (field: keyof NonNullable<typeof review>['reflection'], value: string) => updateReview(weekId, { wentWell: review?.reflection.wentWell ?? '', difficult: review?.reflection.difficult ?? '', improve: review?.reflection.improve ?? '', nextGoal: review?.reflection.nextGoal ?? '', [field]: value })
  const fields: [keyof NonNullable<typeof review>['reflection'], string, string][] = [['wentWell', 'What went well?', 'A win, a concept that clicked, or a strong habit…'], ['difficult', 'What was difficult?', 'Name the friction so you can respond to it…'], ['improve', 'What needs improvement?', 'One adjustment to make next week…'], ['nextGoal', 'Next week’s goal', 'A specific, realistic priority…']]
  const nextWeek = roadmap[Math.min(week.weekNumber, roadmap.length - 1)]
  return <Card className="weekly-review-card"><div className="section-heading"><div><span className="eyebrow">WEEKLY REVIEW</span><h3>Close the loop. Plan the next move.</h3></div><select className="review-week-select" value={weekId} onChange={(event) => setWeekId(event.target.value)}>{roadmap.map((item) => <option key={item.id} value={item.id}>Week {item.weekNumber} · {format(parseISO(item.startDate), 'MMM d')}</option>)}</select></div>
    <div className="review-metrics-grid"><div><span>PLANNED HOURS</span><strong>{formatDuration(plannedMinutes)}</strong><small>{weekTasks.length} scheduled blocks</small></div><div><span>ACTUAL TIME</span><strong>{formatDuration(actualMinutes)}</strong><small>{Math.round(actualMinutes / Math.max(1, plannedMinutes) * 100)}% of plan</small></div><div><span>TASK COMPLETION</span><strong>{completion}%</strong><small>{done} of {weekTasks.length} complete</small></div><div><span>QUESTIONS / PYQs</span><strong>{questions}<small> / {pyqs}</small></strong><small>Recorded on planner tasks</small></div><div><span>TEST SCORE</span><strong>{test ? `${test.score}/${test.totalMarks}` : '—'}</strong><small>{test ? `${testAccuracy(test.correct, test.attempted)}% accuracy` : 'No test recorded'}</small></div><div><span>TOPICS COMPLETE</span><strong>{topicsComplete}<small> / {topics.length}</small></strong><small>Overall syllabus</small></div></div>
    <div className="review-mid-row"><div className="review-weak-areas"><span className="eyebrow">WEAK AREAS TO REVISIT</span>{weakAreas.length ? <div>{weakAreas.map((area) => <Badge key={area} tone="amber">{area}</Badge>)}</div> : <p>No low-confidence topics recorded yet.</p>}</div><div className="review-next-goal"><span className="eyebrow">NEXT WEEK PRIORITY</span><strong>{nextWeek.title}: {nextWeek.subject}</strong><p>{nextWeek.topic}</p></div></div>
    <div className="review-reflection"><div className="review-reflection-head"><div><span className="eyebrow">YOUR REFLECTION</span><h4>Make the next week easier to start.</h4></div><span>{review?.updatedAt ? `Saved ${format(parseISO(review.updatedAt), 'MMM d, h:mm a')}` : 'Autosaves as you write'}</span></div><div className="reflection-grid">{fields.map(([key, label, placeholder]) => <label className="field" key={key}><span>{label}</span><textarea rows={3} value={review?.reflection[key] ?? ''} onChange={(event) => write(key, event.target.value)} placeholder={placeholder} /></label>)}</div></div>
    {reviews.length > 0 && <div className="review-history"><span className="eyebrow">REVIEW HISTORY</span><div>{[...reviews].sort((a, b) => b.weekId.localeCompare(a.weekId)).map((item) => <button key={item.id} onClick={() => setWeekId(item.weekId)}><span>{item.weekId.replace('week-', 'Week ')}</span><small>{item.reflection.nextGoal || 'Reflection saved'}</small><ArrowRight size={13} /></button>)}</div></div>}
  </Card>
}

export default function AnalyticsPage() {
  const [showForm, setShowForm] = useState(false)
  const tasks = useStudyStore((state) => state.tasks)
  const sessions = useStudyStore((state) => state.sessions)
  const tests = useStudyStore((state) => state.tests)
  const topics = useStudyStore((state) => state.topics)
  const deleteTest = useStudyStore((state) => state.deleteTest)
  const totalQuestions = Math.max(topics.reduce((sum, topic) => sum + topic.questionsSolved, 0), tasks.reduce((sum, task) => sum + (task.questionsSolved ?? 0), 0))
  const totalPYQs = Math.max(topics.reduce((sum, topic) => sum + topic.pyqsSolved, 0), tasks.reduce((sum, task) => sum + (task.pyqsSolved ?? 0), 0))
  const avgAccuracy = tests.length ? Math.round(tests.reduce((sum, test) => sum + testAccuracy(test.correct, test.attempted), 0) / tests.length) : 0
  const avgScore = tests.length ? Math.round(tests.reduce((sum, test) => sum + (test.totalMarks ? test.score / test.totalMarks * 100 : 0), 0) / tests.length) : 0
  const studyByWeek = useMemo(() => roadmap.map((week) => {
    const minutes = tasks.filter((task) => task.date >= week.startDate && task.date <= week.endDate).reduce((sum, task) => sum + task.actualMinutes, 0) + sessions.filter((session) => !session.taskId && session.date >= week.startDate && session.date <= week.endDate).reduce((sum, session) => sum + session.durationMinutes, 0)
    return { name: `W${week.weekNumber}`, hours: Math.round(minutes / 60 * 10) / 10, planned: Math.round(week.plannedHours) }
  }), [tasks, sessions])
  const scoreTrend = useMemo(() => [...tests].sort((a, b) => a.date.localeCompare(b.date)).map((test, index) => ({ name: format(parseISO(test.date), 'MMM d'), score: test.totalMarks ? Math.round(test.score / test.totalMarks * 100) : 0, accuracy: testAccuracy(test.correct, test.attempted), label: test.name, index: index + 1 })), [tests])
  const subjectPerformance = useMemo(() => syllabus.map((subject) => {
    const records = tests.filter((test) => test.subject === subject.name)
    return { subject: subject.shortName, average: records.length ? Math.round(records.reduce((sum, test) => sum + test.score / Math.max(1, test.totalMarks) * 100, 0) / records.length) : 0, tests: records.length }
  }).filter((item) => item.tests), [tests])
  const questionsFromTests = tests.reduce((sum, test) => sum + test.attempted, 0)
  const bestSubject = [...subjectPerformance].sort((a, b) => b.average - a.average)[0]
  return <div className="page-enter">
    <div className="page-heading-row"><div><span className="eyebrow">MEASURE WHAT YOU PRACTICE</span><h2>Tests & analytics</h2><p>Your study data, score history and weekly reflections in one place.</p></div><Button onClick={() => setShowForm(true)}><Plus size={15} />Record a test</Button></div>
    <div className="analytics-stat-grid"><Card className="analytics-stat"><div className="analytics-stat-icon violet"><Trophy size={17} /></div><span>AVERAGE TEST SCORE</span><strong>{tests.length ? `${avgScore}%` : '—'}</strong><small>{tests.length ? `${tests.length} tests recorded` : 'No test results yet'}</small></Card><Card className="analytics-stat"><div className="analytics-stat-icon cyan"><Target size={17} /></div><span>AVERAGE ACCURACY</span><strong>{tests.length ? `${avgAccuracy}%` : '—'}</strong><small>{tests.length ? `${questionsFromTests} attempted questions` : 'Accuracy appears after a test'}</small></Card><Card className="analytics-stat"><div className="analytics-stat-icon blue"><BookOpenCheck size={17} /></div><span>QUESTIONS SOLVED</span><strong>{totalQuestions}</strong><small>{totalPYQs} PYQs recorded</small></Card><Card className="analytics-stat"><div className="analytics-stat-icon green"><TrendingUp size={17} /></div><span>BEST SUBJECT</span><strong className="best-subject-value">{bestSubject?.subject ?? '—'}</strong><small>{bestSubject ? `${bestSubject.average}% average across ${bestSubject.tests} tests` : 'Record subject tests to compare'}</small></Card></div>
    <div className="analytics-charts-grid"><Card className="analytics-chart-card"><div className="section-heading compact-heading"><div><span className="eyebrow">TEST HISTORY</span><h3>Score and accuracy trend</h3></div><Activity size={16} /></div>{scoreTrend.length ? <div className="analytics-chart"><ResponsiveContainer width="100%" height="100%"><LineChart data={scoreTrend} margin={{ top: 12, right: 14, left: -18, bottom: 0 }}><CartesianGrid stroke="rgba(148,163,184,.09)" vertical={false} /><XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#75839b', fontSize: 10 }} /><YAxis domain={[0, 100]} axisLine={false} tickLine={false} tick={{ fill: '#75839b', fontSize: 10 }} /><Tooltip labelFormatter={(label) => String(label)} contentStyle={{ background: '#121a2b', border: '1px solid #273148', borderRadius: 10, color: '#eef2ff' }} formatter={(value, name) => [`${value}%`, name === 'score' ? 'Score' : 'Accuracy']} /><Line type="monotone" dataKey="score" name="score" stroke="#9d7bff" strokeWidth={2.5} dot={{ r: 3, fill: '#9d7bff' }} /><Line type="monotone" dataKey="accuracy" name="accuracy" stroke="#22d3ee" strokeWidth={2.5} dot={{ r: 3, fill: '#22d3ee' }} /></LineChart></ResponsiveContainer></div> : <EmptyState icon={<TrendingUp size={21} />} title="No score trend yet" description="Your test history will form this chart when you add results." />}</Card>
      <Card className="analytics-chart-card"><div className="section-heading compact-heading"><div><span className="eyebrow">PLANNED VS ACTUAL</span><h3>Study hours by roadmap week</h3></div><Clock3 size={16} /></div>{studyByWeek.some((item) => item.hours > 0) ? <div className="analytics-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={studyByWeek} margin={{ top: 12, right: 8, left: -22, bottom: 0 }}><CartesianGrid stroke="rgba(148,163,184,.09)" vertical={false} /><XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#75839b', fontSize: 10 }} /><YAxis axisLine={false} tickLine={false} tick={{ fill: '#75839b', fontSize: 10 }} /><Tooltip contentStyle={{ background: '#121a2b', border: '1px solid #273148', borderRadius: 10, color: '#eef2ff' }} formatter={(value, name) => [`${value} hrs`, name === 'hours' ? 'Actual study' : 'Planned']} /><Bar dataKey="planned" fill="rgba(148,163,184,.22)" radius={[4, 4, 0, 0]} /><Bar dataKey="hours" fill="#8b5cf6" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div> : <EmptyState icon={<Clock3 size={20} />} title="No study hours recorded" description="Only actual minutes from tasks and sessions appear here." />}</Card></div>
    {subjectPerformance.length > 0 && <Card className="subject-performance-card"><div className="section-heading compact-heading"><div><span className="eyebrow">SUBJECT PERFORMANCE</span><h3>Average scores by subject</h3></div><Filter size={15} /></div><div className="subject-performance-grid">{subjectPerformance.map((item) => <div className="subject-performance-item" key={item.subject}><div><strong>{item.subject}</strong><span>{item.tests} test{item.tests === 1 ? '' : 's'}</span></div><ProgressBar value={item.average} color="#22d3ee" /><b>{item.average}%</b></div>)}</div></Card>}
    <TestHistory tests={tests} onDelete={deleteTest} />
    <WeeklyReview />
    {showForm && <TestEditor onClose={() => setShowForm(false)} />}
  </div>
}
