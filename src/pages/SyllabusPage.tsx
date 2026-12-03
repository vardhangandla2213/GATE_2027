import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { addDays, format, parseISO } from 'date-fns'
import { BookOpen, Check, ChevronDown, ChevronRight, Circle, Clock3, Filter, Search, SlidersHorizontal, Sparkles, Target, X } from 'lucide-react'
import { syllabus } from '../data/syllabus'
import type { TopicProgress, TopicStatus } from '../types'
import { useStudyStore } from '../store/useStudyStore'
import { todayISO } from '../utils/stats'
import { Badge, Card, ProgressBar } from '../components/common/UI'

type FilterMode = 'All topics' | 'Incomplete' | 'Completed' | 'Weak topics' | 'Due for revision'
const statusOptions: TopicStatus[] = ['Not Started', 'Learning', 'Practiced', 'Completed', 'Needs Revision']

function TopicRow({ topic, expanded, onExpand }: { topic: TopicProgress; expanded: boolean; onExpand: () => void }) {
  const updateTopic = useStudyStore((state) => state.updateTopic)
  const update = (patch: Partial<TopicProgress>) => updateTopic(topic.id, patch)
  const toggleComplete = () => {
    const next = topic.status === 'Completed' ? 'Practiced' : 'Completed'
    update({ status: next, lastStudied: next === 'Completed' ? todayISO() : topic.lastStudied, nextRevision: next === 'Completed' ? format(addDays(new Date(), 1), 'yyyy-MM-dd') : topic.nextRevision })
  }
  return <div className={`topic-row ${expanded ? 'topic-row-expanded' : ''}`}>
    <div className="topic-row-main"><button className={`topic-completion-toggle ${topic.status === 'Completed' ? 'topic-toggle-complete' : ''}`} onClick={toggleComplete} aria-label={topic.status === 'Completed' ? `Reopen ${topic.topic}` : `Mark ${topic.topic} complete`}>{topic.status === 'Completed' ? <Check size={13} /> : <Circle size={13} />}</button><button className="topic-row-title" onClick={onExpand}><strong>{topic.topic}</strong><span>{topic.status === 'Completed' ? 'Recall + practice + PYQs complete' : topic.status}</span></button><div className="topic-row-controls"><select aria-label={`${topic.topic} status`} value={topic.status} onChange={(event) => update({ status: event.target.value as TopicStatus, lastStudied: event.target.value !== 'Not Started' ? todayISO() : topic.lastStudied })}>{statusOptions.map((status) => <option key={status}>{status}</option>)}</select><div className="confidence-control" title="Confidence 1 to 5"><span>Conf.</span><select aria-label={`${topic.topic} confidence`} value={topic.confidence} onChange={(event) => update({ confidence: Number(event.target.value) })}><option value={0}>—</option>{[1, 2, 3, 4, 5].map((score) => <option value={score} key={score}>{score}/5</option>)}</select></div><button className="icon-button tiny topic-expand-button" onClick={onExpand} aria-label={expanded ? 'Collapse topic details' : 'Open topic details'}>{expanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}</button></div></div>
    {expanded && <div className="topic-details"><div className="topic-detail-fields"><label className="field"><span>Difficulty</span><select value={topic.difficulty} onChange={(event) => update({ difficulty: event.target.value as TopicProgress['difficulty'] })}>{['Easy', 'Medium', 'Hard'].map((value) => <option key={value}>{value}</option>)}</select></label><label className="field"><span>Questions practiced</span><input type="number" min="0" value={topic.questionsSolved} onChange={(event) => update({ questionsSolved: Math.max(0, Number(event.target.value)) })} /></label><label className="field"><span>PYQs solved</span><input type="number" min="0" value={topic.pyqsSolved} onChange={(event) => update({ pyqsSolved: Math.max(0, Number(event.target.value)) })} /></label><label className="field"><span>Accuracy %</span><input type="number" min="0" max="100" value={topic.accuracy ?? ''} onChange={(event) => update({ accuracy: event.target.value === '' ? undefined : Math.max(0, Math.min(100, Number(event.target.value))) })} placeholder="—" /></label><label className="field"><span>Last studied</span><input type="date" value={topic.lastStudied ?? ''} onChange={(event) => update({ lastStudied: event.target.value || undefined })} /></label><label className="field"><span>Next revision</span><input type="date" value={topic.nextRevision ?? ''} onChange={(event) => update({ nextRevision: event.target.value || undefined })} /></label></div><label className="field topic-notes-field"><span>Notes</span><textarea rows={2} value={topic.notes} onChange={(event) => update({ notes: event.target.value })} placeholder="Formula, insight, or question to revisit" /></label><div className="topic-rule"><Sparkles size={13} />A topic is complete after concept recall, practice, and PYQs — not just a first read.</div></div>}
  </div>
}

export default function SyllabusPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const topics = useStudyStore((state) => state.topics)
  const [search, setSearch] = useState(searchParams.get('q') ?? '')
  const [subjectFilter, setSubjectFilter] = useState(searchParams.get('subject') ?? 'all')
  const [filter, setFilter] = useState<FilterMode>('All topics')
  const [expandedSubjects, setExpandedSubjects] = useState<string[]>(searchParams.get('subject') ? [searchParams.get('subject')!] : [])
  const [expandedTopic, setExpandedTopic] = useState<string | null>(null)
  const today = todayISO()
  useEffect(() => { const value = searchParams.get('q') ?? ''; setSearch(value) }, [searchParams])
  useEffect(() => { const value = searchParams.get('subject') ?? 'all'; setSubjectFilter(value); if (value !== 'all') setExpandedSubjects([value]) }, [searchParams])
  const subjectStats = useMemo(() => syllabus.map((subject) => {
    const items = topics.filter((topic) => topic.subject === subject.name)
    const complete = items.filter((topic) => topic.status === 'Completed').length
    return { ...subject, complete, total: items.length, percent: items.length ? Math.round(complete / items.length * 100) : 0, weak: items.filter((topic) => topic.confidence > 0 && topic.confidence <= 2).length }
  }), [topics])
  const updateSearch = (value: string) => { setSearch(value); const next = new URLSearchParams(searchParams); if (value) next.set('q', value); else next.delete('q'); setSearchParams(next, { replace: true }) }
  const visibleSubject = (subjectId: string) => subjectFilter === 'all' || subjectFilter === subjectId
  const filteredTopics = (subjectName: string) => topics.filter((topic) => {
    if (topic.subject !== subjectName) return false
    const q = search.trim().toLowerCase()
    if (q && !topic.topic.toLowerCase().includes(q)) return false
    if (filter === 'Incomplete' && topic.status === 'Completed') return false
    if (filter === 'Completed' && topic.status !== 'Completed') return false
    if (filter === 'Weak topics' && !(topic.confidence > 0 && topic.confidence <= 2)) return false
    if (filter === 'Due for revision' && !(topic.nextRevision && topic.nextRevision <= today)) return false
    return true
  })
  const shownCount = subjectStats.filter((subject) => visibleSubject(subject.id)).reduce((sum, subject) => sum + filteredTopics(subject.name).length, 0)
  const doneCount = topics.filter((topic) => topic.status === 'Completed').length
  const questions = topics.reduce((sum, topic) => sum + topic.questionsSolved, 0)
  const pyqs = topics.reduce((sum, topic) => sum + topic.pyqsSolved, 0)
  const setFilterSubject = (id: string) => { setSubjectFilter(id); const next = new URLSearchParams(searchParams); if (id === 'all') next.delete('subject'); else next.set('subject', id); setSearchParams(next, { replace: true }); if (id !== 'all') setExpandedSubjects([id]) }
  return <div className="page-enter">
    <div className="page-heading-row"><div><span className="eyebrow">OFFICIAL SYLLABUS CHECKLIST</span><h2>Syllabus explorer</h2><p>Track recall, practice, confidence and revision across all seven GATE DA sections.</p></div><div className="syllabus-overall"><div className="overall-topic-score"><strong>{doneCount}</strong><span>/{topics.length}</span></div><div><b>{topics.length ? Math.round(doneCount / topics.length * 100) : 0}% covered</b><ProgressBar value={topics.length ? doneCount / topics.length * 100 : 0} /><small>Complete only after recall + practice + PYQs</small></div></div></div>
    <div className="syllabus-stats-grid"><Card className="syllabus-stat"><span>TOPICS COMPLETE</span><strong>{doneCount}<small> / {topics.length}</small></strong><Badge tone="purple">{topics.length ? Math.round(doneCount / topics.length * 100) : 0}%</Badge></Card><Card className="syllabus-stat"><span>QUESTIONS PRACTICED</span><strong>{questions}</strong><BookOpen size={16} /></Card><Card className="syllabus-stat"><span>PYQs SOLVED</span><strong>{pyqs}</strong><Target size={16} /></Card><Card className="syllabus-stat"><span>WEAK TOPICS</span><strong>{topics.filter((topic) => topic.confidence > 0 && topic.confidence <= 2).length}</strong><SlidersHorizontal size={16} /></Card></div>
    <div className="subject-pick-grid">{subjectStats.map((subject, index) => <button key={subject.id} className={`subject-pick-card ${subjectFilter === subject.id ? 'subject-pick-active' : ''}`} style={{ '--subject-accent': subject.accent } as React.CSSProperties} onClick={() => setFilterSubject(subjectFilter === subject.id ? 'all' : subject.id)}><div className="subject-pick-top"><span className="subject-pick-icon">{String(index + 1).padStart(2, '0')}</span><span>{subject.percent}%</span></div><strong>{subject.shortName}</strong><div className="subject-pick-progress"><ProgressBar value={subject.percent} color={subject.accent} /></div><small>{subject.complete}/{subject.total} topics · {subject.weak} weak</small></button>)}</div>
    <Card className="syllabus-browser"><div className="syllabus-toolbar"><div className="syllabus-search"><Search size={16} /><input placeholder="Search any topic" value={search} onChange={(event) => updateSearch(event.target.value)} />{search && <button onClick={() => updateSearch('')} aria-label="Clear search"><X size={14} /></button>}</div><div className="filter-select-wrap"><Filter size={15} /><select value={filter} onChange={(event) => setFilter(event.target.value as FilterMode)}>{(['All topics', 'Incomplete', 'Completed', 'Weak topics', 'Due for revision'] as FilterMode[]).map((option) => <option key={option}>{option}</option>)}</select></div><span className="syllabus-result-count">{shownCount} topics</span></div>
      <div className="syllabus-accordion">{subjectStats.filter((subject) => visibleSubject(subject.id)).map((subject, index) => {
        const isOpen = expandedSubjects.includes(subject.id) || !!search
        const shown = filteredTopics(subject.name)
        return <section className="syllabus-subject" key={subject.id}><button className="syllabus-subject-heading" onClick={() => setExpandedSubjects((existing) => isOpen ? existing.filter((id) => id !== subject.id) : [...existing, subject.id])} style={{ '--subject-accent': subject.accent } as React.CSSProperties}><span className="subject-heading-number">{String(index + 1).padStart(2, '0')}</span><div className="syllabus-subject-name"><strong>{subject.name}</strong><small>{subject.complete}/{subject.total} topics complete · {subject.weak} weak</small></div><div className="syllabus-subject-progress"><ProgressBar value={subject.percent} color={subject.accent} /><span>{subject.percent}%</span></div><ChevronDown size={17} className={isOpen ? 'rotate-down' : ''} /></button>
          {isOpen && <div className="topic-list">{shown.length ? shown.map((topic) => <TopicRow key={topic.id} topic={topic} expanded={expandedTopic === topic.id} onExpand={() => setExpandedTopic(expandedTopic === topic.id ? null : topic.id)} />) : <div className="no-topics-match"><Sparkles size={14} />No topics match this filter.</div>}</div>}
        </section>
      })}</div>
    </Card>
    <div className="syllabus-footer-hint"><Clock3 size={14} /><span>Topics with a next revision date appear in your reminder panel on the due date. Use the Error Notebook for question-level spaced review on Day 1, 3 and 7.</span></div>
  </div>
}
