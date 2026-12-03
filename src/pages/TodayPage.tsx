import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { format, parseISO } from 'date-fns'
import { CalendarClock, Check, CheckCircle2, ChevronLeft, ChevronRight, Clock3, Edit3, ExternalLink, ListPlus, Play, Plus, RotateCcw, Sparkles, Timer, Trash2 } from 'lucide-react'
import { useStudyStore } from '../store/useStudyStore'
import { allRoadmapDays, roadmap } from '../data/roadmap'
import type { StudyTask, TaskCategory } from '../types'
import { displayDate, formatDuration, todayISO } from '../utils/stats'
import { notify } from '../utils/ui'
import { Badge, Button, Card, EmptyState, Modal, ProgressBar } from '../components/common/UI'

const categoryOptions: TaskCategory[] = ['Concept Learning', 'Practice', 'PYQ', 'General Aptitude', 'Revision', 'Test', 'Test Analysis', 'Backlog']

function TaskEditor({ task, date, onClose }: { task?: StudyTask; date: string; onClose: () => void }) {
  const addTask = useStudyStore((state) => state.addTask)
  const updateTask = useStudyStore((state) => state.updateTask)
  const [title, setTitle] = useState(task?.title ?? '')
  const [subject, setSubject] = useState(task?.subject ?? 'Probability & Statistics')
  const [topic, setTopic] = useState(task?.topic ?? '')
  const [taskDate, setTaskDate] = useState(task?.date ?? date)
  const [category, setCategory] = useState<TaskCategory>(task?.category ?? 'Practice')
  const [planned, setPlanned] = useState(task?.plannedMinutes ?? 30)
  const [actual, setActual] = useState(task?.actualMinutes ?? 0)
  const [notes, setNotes] = useState(task?.notes ?? '')
  const [questionsSolved, setQuestionsSolved] = useState(task?.questionsSolved ?? 0)
  const [pyqsSolved, setPyqsSolved] = useState(task?.pyqsSolved ?? 0)
  const [questionTarget, setQuestionTarget] = useState(task?.questionTarget ?? 0)
  const [difficulty, setDifficulty] = useState<StudyTask['difficulty']>(task?.difficulty ?? 'Medium')
  const save = () => {
    if (!title.trim() || planned < 0 || actual < 0) return
    if (task) updateTask(task.id, { title: title.trim(), subject, topic, date: taskDate, category, plannedMinutes: planned, actualMinutes: actual, notes, questionsSolved, pyqsSolved, questionTarget: questionTarget || undefined, difficulty })
    else {
      const week = roadmap.find((item) => taskDate >= item.startDate && taskDate <= item.endDate)
      addTask({ id: `custom:${crypto.randomUUID()}`, date: taskDate, originalDate: taskDate, weekId: week?.id ?? 'custom', title: title.trim(), subject, topic: topic || title.trim(), category, plannedMinutes: planned, actualMinutes: actual, completed: false, xpAwarded: false, notes, difficulty, questionTarget: questionTarget || undefined, questionsSolved, pyqsSolved })
    }
    notify(task ? 'Task updated.' : 'Task added to your planner.')
    onClose()
  }
  return <Modal open onClose={onClose} title={task ? 'Edit study block' : 'Add a study block'}>
    <div className="form-grid">
      <label className="field field-full"><span>Task title</span><input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Revise conditional probability" autoFocus /></label>
      <label className="field"><span>Scheduled date</span><input type="date" value={taskDate} onChange={(event) => setTaskDate(event.target.value)} /></label>
      <label className="field"><span>Category</span><select value={category} onChange={(event) => setCategory(event.target.value as TaskCategory)}>{categoryOptions.map((value) => <option key={value}>{value}</option>)}</select></label>
      <label className="field field-full"><span>Subject</span><select value={subject} onChange={(event) => setSubject(event.target.value)}>{['Probability & Statistics', 'Linear Algebra', 'Calculus & Optimization', 'Programming, Data Structures & Algorithms', 'Database Management & Warehousing', 'Machine Learning', 'Artificial Intelligence', 'General Aptitude'].map((value) => <option key={value}>{value}</option>)}</select></label>
      <label className="field"><span>Topic / focus</span><input value={topic} onChange={(event) => setTopic(event.target.value)} placeholder="Optional" /></label>
      <label className="field"><span>Planned minutes</span><input type="number" min="0" value={planned} onChange={(event) => setPlanned(Number(event.target.value))} /></label>
      <label className="field"><span>Actual minutes logged</span><input type="number" min="0" value={actual} onChange={(event) => setActual(Number(event.target.value))} /></label>
      <label className="field"><span>Questions solved</span><input type="number" min="0" value={questionsSolved} onChange={(event) => setQuestionsSolved(Math.max(0, Number(event.target.value)))} /></label>
      <label className="field"><span>PYQs solved</span><input type="number" min="0" value={pyqsSolved} onChange={(event) => setPyqsSolved(Math.max(0, Number(event.target.value)))} /></label>
      <label className="field"><span>Question target <small>Optional</small></span><input type="number" min="0" value={questionTarget} onChange={(event) => setQuestionTarget(Math.max(0, Number(event.target.value)))} /></label>
      <label className="field"><span>Difficulty</span><select value={difficulty} onChange={(event) => setDifficulty(event.target.value as StudyTask['difficulty'])}>{['Easy', 'Medium', 'Hard'].map((value) => <option key={value}>{value}</option>)}</select></label>
      <label className="field field-full"><span>Notes</span><textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={3} placeholder="Add a note for this block" /></label>
    </div>
    <div className="modal-actions"><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={save} disabled={!title.trim()}>{task ? 'Save changes' : 'Add task'}</Button></div>
  </Modal>
}

export default function TodayPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const storeTasks = useStudyStore((state) => state.tasks)
  const toggleTask = useStudyStore((state) => state.toggleTask)
  const updateTask = useStudyStore((state) => state.updateTask)
  const deleteTask = useStudyStore((state) => state.deleteTask)
  const startTimer = useStudyStore((state) => state.startTimer)
  const [date, setDate] = useState(searchParams.get('date') || todayISO())
  const [editor, setEditor] = useState<StudyTask | null | false>(false)
  const tasks = useMemo(() => storeTasks.filter((task) => task.date === date), [storeTasks, date])
  const sourceDay = allRoadmapDays.find((day) => day.date === date)
  const allDayTasks = tasks.length ? tasks : []
  const completed = allDayTasks.filter((task) => task.completed).length
  const plannedMinutes = allDayTasks.reduce((sum, task) => sum + task.plannedMinutes, 0)
  const actualMinutes = allDayTasks.reduce((sum, task) => sum + task.actualMinutes, 0)
  const percent = allDayTasks.length ? Math.round(completed / allDayTasks.length * 100) : 0
  const week = roadmap.find((item) => date >= item.startDate && date <= item.endDate)
  const previousDay = () => { const next = format(new Date(`${date}T12:00:00`), 'yyyy-MM-dd'); const d = new Date(`${next}T12:00:00`); d.setDate(d.getDate() - 1); const value = format(d, 'yyyy-MM-dd'); setDate(value); setSearchParams({ date: value }) }
  const nextDay = () => { const d = new Date(`${date}T12:00:00`); d.setDate(d.getDate() + 1); const value = format(d, 'yyyy-MM-dd'); setDate(value); setSearchParams({ date: value }) }
  const launchFocus = (task: StudyTask) => {
    startTimer({ mode: 'countdown', status: 'running', durationSeconds: Math.max(1, task.plannedMinutes) * 60, remainingSeconds: Math.max(1, task.plannedMinutes) * 60, startedAt: Date.now(), endsAt: Date.now() + Math.max(1, task.plannedMinutes) * 60_000, subject: task.subject, topic: task.topic || task.title, sessionType: task.category, taskId: task.id })
    notify(`Focus session started: ${task.title}`, 'info')
    navigate('/focus')
  }
  return <div className="page-enter">
    <div className="page-heading-row"><div><span className="eyebrow">DAILY PLANNER</span><h2>Today’s mission</h2><p>One clear block at a time. Your schedule follows the roadmap.</p></div><Button variant="secondary" onClick={() => setEditor(null)}><Plus size={15} />Add task</Button></div>
    <Card className="today-hero"><div className="today-hero-main"><div className="date-switcher"><button className="icon-button" onClick={previousDay} aria-label="Previous day"><ChevronLeft size={16} /></button><div><span className="eyebrow">{date === todayISO() ? 'TODAY' : date > todayISO() ? 'PLANNED DAY' : 'PAST DAY'}</span><h3>{displayDate(date, 'EEEE, MMMM d')}</h3></div><button className="icon-button" onClick={nextDay} aria-label="Next day"><ChevronRight size={16} /></button><button className="today-reset" onClick={() => { setDate(todayISO()); setSearchParams({ date: todayISO() }) }}><RotateCcw size={13} />Today</button></div>
      <div className="today-context"><div className="today-context-icon"><CalendarClock size={18} /></div><div><span>{week ? `WEEK ${week.weekNumber} · ${week.subject}` : 'PERSONAL PLAN'}</span><strong>{sourceDay?.focus ?? 'Custom study day'}</strong>{sourceDay?.generatedBreakdown && <small>Time blocks are a generated breakdown of the PDF’s flexible weekend routine.</small>}</div></div>
    </div><div className="today-hero-stats"><div className="today-progress-ring"><svg viewBox="0 0 72 72"><circle cx="36" cy="36" r="30" /><circle className="ring-active" cx="36" cy="36" r="30" style={{ strokeDasharray: `${(percent / 100) * 188} 188` }} /></svg><span>{percent}%</span></div><div><span>BLOCKS COMPLETE</span><strong>{completed}<small> / {allDayTasks.length}</small></strong></div><div><span>PLANNED</span><strong>{formatDuration(plannedMinutes)}</strong></div><div><span>ACTUAL LOGGED</span><strong>{formatDuration(actualMinutes)}</strong></div></div></Card>
    <div className="planner-layout"><section className="planner-main"><div className="section-heading"><div><span className="eyebrow">YOUR SCHEDULE</span><h3>Study blocks</h3></div>{sourceDay?.generatedBreakdown ? <Badge tone="amber">GENERATED TIME SPLIT</Badge> : <Badge tone="blue">ROADMAP ALIGNED</Badge>}</div>
      {allDayTasks.length ? <div className="task-stack">{allDayTasks.map((task, index) => <Card className={`planner-task-card ${task.completed ? 'planner-task-complete' : ''}`} key={task.id}><div className="task-order">{task.completed ? <Check size={16} /> : String(index + 1).padStart(2, '0')}</div><div className="task-main"><div className="task-card-heading"><div><div className="task-meta"><Badge tone={task.category === 'Test' ? 'rose' : task.category === 'Revision' ? 'amber' : 'purple'}>{task.category}</Badge>{task.generatedBreakdown && <span className="generated-label">Generated block</span>}</div><h4 className={task.completed ? 'line-through' : ''}>{task.title}</h4><p>{task.topic || sourceDay?.focus || task.subject}</p></div><div className="task-card-controls"><button className="icon-button tiny" onClick={() => setEditor(task)} aria-label="Edit task"><Edit3 size={15} /></button><button className="icon-button tiny danger-icon" onClick={() => { if (confirm('Delete this task?')) { deleteTask(task.id); notify('Task removed.', 'info') } }} aria-label="Delete task"><Trash2 size={15} /></button></div></div><div className="task-bottom"><div className="task-time"><Clock3 size={14} /><span>{formatDuration(task.plannedMinutes)} planned</span><label>Actual <input type="number" min="0" aria-label={`Actual minutes for ${task.title}`} value={task.actualMinutes} onChange={(event) => updateTask(task.id, { actualMinutes: Math.max(0, Number(event.target.value)) })} /> min</label></div><div className="task-bottom-actions"><button className="task-start-link" onClick={() => launchFocus(task)}><Play size={12} fill="currentColor" />Focus</button><button className={`task-complete-button ${task.completed ? 'task-complete-active' : ''}`} onClick={() => { toggleTask(task.id, task.actualMinutes); notify(task.completed ? 'Task reopened.' : 'Task complete. Keep the momentum.', task.completed ? 'info' : 'success') }}>{task.completed ? <><CheckCircle2 size={15} />Completed</> : <><Check size={15} />Mark complete</>}</button></div></div>{task.notes && <div className="task-notes"><Sparkles size={12} />{task.notes}</div>}</div></Card>)}</div> : <Card className="empty-planner"><EmptyState icon={<ListPlus size={23} />} title="No tasks on this date" description="Add a study block or move a scheduled block to this day." action={<Button onClick={() => setEditor(null)}><Plus size={14} />Create a task</Button>} /></Card>}
      <button className="add-another-task" onClick={() => setEditor(null)}><Plus size={15} />Add another study block</button>
    </section><aside className="planner-side"><Card className="routine-card"><div className="side-card-title"><div className="routine-icon"><Timer size={16} /></div><div><span className="eyebrow">SOURCE ROUTINE</span><h3>{parseISO(date).getDay() === 0 || parseISO(date).getDay() === 6 ? 'Weekend rhythm' : 'Weekday rhythm'}</h3></div></div>{parseISO(date).getDay() === 0 || parseISO(date).getDay() === 6 ? <><p className="routine-summary">Flexible 5–6 hour study block</p><div className="routine-list"><span>Concept completion / revision <b>2 hours</b></span><span>Practice + PYQs <b>1–1.5 hours</b></span><span>Timed test <b>60–90 min</b></span><span>Analysis / backlog <b>60 min</b></span></div><p className="small-muted">Sunday catch-up and error-log blocks follow the PDF’s daily focus. Time splits are generated estimates.</p></> : <><p className="routine-summary">150 minutes, split across five focused blocks.</p><div className="routine-list">{[['Concept learning', 60], ['Topic practice', 40], ['PYQs / GATE-style', 25], ['General Aptitude', 15], ['Revision + error log', 10]].map(([label, minutes]) => <span key={label}>{label}<b>{minutes} min</b></span>)}</div></>}</Card>
      <Card className="weekly-target-card"><div className="side-card-title"><div className="weekly-target-icon"><Sparkles size={16} /></div><div><span className="eyebrow">WEEKLY TARGET</span><h3>{week ? `Week ${week.weekNumber}` : 'Flex day'}</h3></div></div>{week ? <><p>{week.testDetails}</p><div className="target-question-count"><strong>{week.testQuestionTarget + 10}</strong><span>timed questions<br /><small>including 10 GA</small></span></div><button className="text-button" onClick={() => navigate('/roadmap')}>View week plan <ExternalLink size={13} /></button></> : <p>Use this day for a backlog block, mixed practice, or revision.</p>}</Card>
      <Card className="study-rule-card"><div className="rule-heading"><CheckCircle2 size={17} /><strong>Completion rule</strong></div><p>Mark a topic complete only after concept recall, practice and PYQs. Record actual time so your consistency and analytics stay grounded in your work.</p></Card></aside></div>
    {editor !== false && <TaskEditor task={editor || undefined} date={date} onClose={() => setEditor(false)} />}
  </div>
}
