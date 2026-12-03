import { useMemo, useState } from 'react'
import { addDays, format, parseISO } from 'date-fns'
import { AlertTriangle, ArrowRight, CalendarClock, Check, CheckCheck, ChevronDown, Clock3, FileQuestion, Filter, Plus, RefreshCw, Search, Sparkles, Trash2, X } from 'lucide-react'
import { syllabus } from '../data/syllabus'
import type { ErrorEntry, MistakeType } from '../types'
import { useStudyStore } from '../store/useStudyStore'
import { displayDate, todayISO } from '../utils/stats'
import { notify } from '../utils/ui'
import { Badge, Button, Card, EmptyState, Modal } from '../components/common/UI'

type ErrorFilter = 'All errors' | 'New errors' | 'Unresolved' | 'Due today' | 'Overdue' | 'Resolved'
const mistakeTypes: MistakeType[] = ['Concept Gap', 'Formula Mistake', 'Calculation Error', 'Misread Question', 'Wrong Method', 'Time Management', 'Guessing', 'Coding Error']

function ErrorEditor({ entry, onClose }: { entry?: ErrorEntry; onClose: () => void }) {
  const addError = useStudyStore((state) => state.addError)
  const updateError = useStudyStore((state) => state.updateError)
  const [question, setQuestion] = useState(entry?.question ?? '')
  const [subject, setSubject] = useState(entry?.subject ?? syllabus[0].name)
  const [source, setSource] = useState(entry?.source ?? '')
  const [mistakeType, setMistakeType] = useState<MistakeType>(entry?.mistakeType ?? 'Concept Gap')
  const [incorrectApproach, setIncorrectApproach] = useState(entry?.incorrectApproach ?? '')
  const [correctApproach, setCorrectApproach] = useState(entry?.correctApproach ?? '')
  const [solution, setSolution] = useState(entry?.solution ?? '')
  const [nextReview, setNextReview] = useState(entry?.nextReview ?? format(addDays(new Date(), 1), 'yyyy-MM-dd'))
  const save = () => {
    if (!question.trim()) return
    if (entry) updateError(entry.id, { question: question.trim(), subject, source, mistakeType, incorrectApproach, correctApproach, solution, nextReview })
    else addError({ id: crypto.randomUUID(), question: question.trim(), subject, source, mistakeType, incorrectApproach, correctApproach, solution, createdAt: new Date().toISOString(), nextReview, status: 'New', reviewStage: 0 })
    notify(entry ? 'Error note updated.' : 'Mistake added. Your Day 1 review is scheduled.')
    onClose()
  }
  return <Modal open onClose={onClose} title={entry ? 'Edit error note' : 'Log a mistake'} size="lg"><div className="form-grid">
    <label className="field field-full"><span>Question or topic</span><input value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="What did you get wrong or skip?" autoFocus /></label>
    <label className="field"><span>Subject</span><select value={subject} onChange={(event) => setSubject(event.target.value)}>{syllabus.map((item) => <option key={item.id}>{item.name}</option>)}<option>General Aptitude</option></select></label><label className="field"><span>Source</span><input value={source} onChange={(event) => setSource(event.target.value)} placeholder="PYQ, test, book, topic practice" /></label>
    <label className="field"><span>Mistake type</span><select value={mistakeType} onChange={(event) => setMistakeType(event.target.value as MistakeType)}>{mistakeTypes.map((value) => <option key={value}>{value}</option>)}</select></label><label className="field"><span>Next review date</span><input type="date" value={nextReview} onChange={(event) => setNextReview(event.target.value)} /></label>
    <label className="field"><span>Incorrect approach</span><textarea rows={3} value={incorrectApproach} onChange={(event) => setIncorrectApproach(event.target.value)} placeholder="What did you think or try?" /></label><label className="field"><span>Correct approach</span><textarea rows={3} value={correctApproach} onChange={(event) => setCorrectApproach(event.target.value)} placeholder="What method should you use?" /></label>
    <label className="field field-full"><span>Solution / key takeaway</span><textarea rows={3} value={solution} onChange={(event) => setSolution(event.target.value)} placeholder="Write the core reasoning, formula, or lesson" /></label>
  </div>{!entry && <div className="spaced-review-note"><Sparkles size={14} /><span>Default spaced reviews: Day 1, Day 3, Day 7 and Day 14. You can adjust the revisit date.</span></div>}<div className="modal-actions"><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={save} disabled={!question.trim()}>{entry ? 'Save error' : 'Add to notebook'}</Button></div></Modal>
}

function ErrorCard({ entry, onEdit }: { entry: ErrorEntry; onEdit: () => void }) {
  const updateError = useStudyStore((state) => state.updateError)
  const deleteError = useStudyStore((state) => state.deleteError)
  const today = todayISO()
  const due = entry.status !== 'Resolved' && entry.nextReview <= today
  const overdue = entry.status !== 'Resolved' && entry.nextReview < today
  const reviewAgain = () => {
    const gaps = [3, 7, 14]
    const gap = gaps[Math.min(entry.reviewStage, gaps.length - 1)]
    updateError(entry.id, { status: 'Unresolved', reviewStage: entry.reviewStage + 1, nextReview: format(addDays(new Date(), gap), 'yyyy-MM-dd') })
    notify(`Next review scheduled in ${gap} days.`, 'info')
  }
  return <Card className={`error-card ${due ? 'error-card-due' : ''}`}><div className="error-card-top"><div className="error-card-labels"><Badge tone={entry.status === 'Resolved' ? 'green' : overdue ? 'rose' : due ? 'amber' : 'purple'}>{entry.status === 'Resolved' ? 'Resolved' : overdue ? 'Overdue' : due ? 'Due today' : entry.status}</Badge><Badge tone="neutral">{entry.mistakeType}</Badge></div><div className="error-card-tools"><button className="icon-button tiny" aria-label="Edit error" onClick={onEdit}><FileQuestion size={15} /></button><button className="icon-button tiny danger-icon" aria-label="Delete error" onClick={() => { if (confirm('Delete this error note?')) { deleteError(entry.id); notify('Error note deleted.', 'info') } }}><Trash2 size={14} /></button></div></div>
    <h3>{entry.question}</h3><div className="error-card-meta"><span>{entry.subject}</span>{entry.source && <><i /> <span>{entry.source}</span></>}<i /><span>Added {format(parseISO(entry.createdAt), 'MMM d')}</span></div>
    <div className="error-detail-grid"><div><span>INCORRECT APPROACH</span><p>{entry.incorrectApproach || 'Not recorded'}</p></div><div><span>CORRECT APPROACH</span><p>{entry.correctApproach || 'Not recorded'}</p></div></div>{entry.solution && <div className="error-solution"><strong>Solution / takeaway</strong><p>{entry.solution}</p></div>}
    <div className="error-card-bottom"><div className="error-next-review"><CalendarClock size={14} /><span>{entry.status === 'Resolved' ? 'Resolved' : `Next review ${displayDate(entry.nextReview, 'MMM d, yyyy')}`}</span>{entry.reviewStage > 0 && entry.status !== 'Resolved' && <small>· review {entry.reviewStage + 1}</small>}</div>{entry.status !== 'Resolved' && <div className="error-review-actions"><button className="error-review-later" onClick={reviewAgain}><RefreshCw size={13} />Review again later</button><button className="error-resolve-button" onClick={() => { updateError(entry.id, { status: 'Resolved' }); notify('Mistake marked resolved. Nice recovery.') }}><CheckCheck size={14} />Solved correctly</button></div>}</div>
  </Card>
}

export default function ErrorsPage() {
  const errors = useStudyStore((state) => state.errors)
  const [filter, setFilter] = useState<ErrorFilter>('All errors')
  const [search, setSearch] = useState('')
  const [editor, setEditor] = useState<ErrorEntry | null | false>(false)
  const today = todayISO()
  const dueCount = errors.filter((entry) => entry.status !== 'Resolved' && entry.nextReview <= today).length
  const filtered = useMemo(() => errors.filter((entry) => {
    const match = !search || `${entry.question} ${entry.subject} ${entry.source} ${entry.mistakeType}`.toLowerCase().includes(search.toLowerCase())
    if (!match) return false
    if (filter === 'New errors') return entry.status === 'New'
    if (filter === 'Unresolved') return entry.status !== 'Resolved'
    if (filter === 'Due today') return entry.status !== 'Resolved' && entry.nextReview === today
    if (filter === 'Overdue') return entry.status !== 'Resolved' && entry.nextReview < today
    if (filter === 'Resolved') return entry.status === 'Resolved'
    return true
  }).sort((a, b) => a.nextReview.localeCompare(b.nextReview)), [errors, filter, search, today])
  const counts: Record<ErrorFilter, number> = {
    'All errors': errors.length, 'New errors': errors.filter((entry) => entry.status === 'New').length,
    Unresolved: errors.filter((entry) => entry.status !== 'Resolved').length, 'Due today': errors.filter((entry) => entry.status !== 'Resolved' && entry.nextReview === today).length,
    Overdue: errors.filter((entry) => entry.status !== 'Resolved' && entry.nextReview < today).length, Resolved: errors.filter((entry) => entry.status === 'Resolved').length,
  }
  return <div className="page-enter">
    <div className="page-heading-row"><div><span className="eyebrow">TURN MISTAKES INTO A METHOD</span><h2>Error notebook</h2><p>Capture the error, write the right approach, then revisit it on schedule.</p></div><Button onClick={() => setEditor(null)}><Plus size={15} />Log a mistake</Button></div>
    <div className="error-summary-grid"><Card className="error-summary-card"><div className="error-summary-icon rose"><AlertTriangle size={17} /></div><span>OPEN ERRORS</span><strong>{counts.Unresolved}</strong><small>Not yet solved correctly</small></Card><Card className="error-summary-card"><div className="error-summary-icon amber"><CalendarClock size={17} /></div><span>DUE FOR REVIEW</span><strong>{dueCount}</strong><small>Today or overdue</small></Card><Card className="error-summary-card"><div className="error-summary-icon violet"><RefreshCw size={17} /></div><span>REVIEW PROTOCOL</span><strong>1 · 3 · 7 · 14</strong><small>Day spaced-revision rhythm</small></Card><Card className="error-summary-card"><div className="error-summary-icon green"><CheckCheck size={17} /></div><span>RESOLVED</span><strong>{counts.Resolved}</strong><small>Recovered and closed</small></Card></div>
    <Card className="error-notebook-browser"><div className="error-toolbar"><div className="error-search"><Search size={15} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search errors, subjects or sources" />{search && <button onClick={() => setSearch('')} aria-label="Clear"><X size={14} /></button>}</div><div className="error-filter-tabs">{(['All errors', 'New errors', 'Unresolved', 'Due today', 'Overdue', 'Resolved'] as ErrorFilter[]).map((item) => <button key={item} className={filter === item ? 'selected' : ''} onClick={() => setFilter(item)}>{item}<span>{counts[item]}</span></button>)}</div></div>
      {filtered.length ? <div className="error-list">{filtered.map((entry) => <ErrorCard key={entry.id} entry={entry} onEdit={() => setEditor(entry)} />)}</div> : <EmptyState icon={<FileQuestion size={23} />} title={errors.length ? 'No errors match this view' : 'Your notebook is ready'} description={errors.length ? 'Try another filter or search term.' : 'Add a question you missed, skipped or want to remember.'} action={!errors.length ? <Button onClick={() => setEditor(null)}><Plus size={14} />Add your first error</Button> : undefined} />}
    </Card>
    <div className="error-bottom-note"><Sparkles size={15} /><div><strong>Every wrong or skipped question is a revision prompt.</strong><span>Record what you thought, the correct method, the error type and when to solve it again.</span></div><ArrowRight size={15} /></div>
    {editor !== false && <ErrorEditor entry={editor || undefined} onClose={() => setEditor(false)} />}
  </div>
}
