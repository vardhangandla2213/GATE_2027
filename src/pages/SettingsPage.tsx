import { useMemo, useRef, useState } from 'react'
import { addDays, format, parseISO } from 'date-fns'
import { AlertTriangle, ArrowDownToLine, ArrowUpFromLine, Check, ChevronRight, Download, FileJson2, FileSpreadsheet, Moon, Palette, RotateCcw, Save, Settings2, Sun, Timer, Trash2, Upload, Volume2, WandSparkles } from 'lucide-react'
import { roadmap } from '../data/roadmap'
import { useStudyStore } from '../store/useStudyStore'
import type { StudyState } from '../types'
import { downloadCsv, downloadJson, notify } from '../utils/ui'
import { todayISO } from '../utils/stats'
import { Badge, Button, Card } from '../components/common/UI'

const routineLabels = [
  ['Concept Learning', 'Concept learning'], ['Practice', 'Topic practice'], ['PYQ', 'PYQs / GATE-style'], ['General Aptitude', 'General Aptitude'], ['Revision', 'Revision + error log'],
] as const
const xpKeys = ['Concept Learning', 'Practice', 'PYQ', 'General Aptitude', 'Revision', 'Test', 'Test Analysis', 'Backlog', 'Daily Mission', 'Roadmap Milestone']

export default function SettingsPage() {
  const profile = useStudyStore((state) => state.profile)
  const tasks = useStudyStore((state) => state.tasks)
  const updateProfile = useStudyStore((state) => state.updateProfile)
  const updateSettings = useStudyStore((state) => state.updateSettings)
  const updateTask = useStudyStore((state) => state.updateTask)
  const importState = useStudyStore((state) => state.importState)
  const resetProgress = useStudyStore((state) => state.resetProgress)
  const state = useStudyStore()
  const fileInput = useRef<HTMLInputElement>(null)
  const [name, setName] = useState(profile.name)
  const [startDate, setStartDate] = useState(profile.startDate)
  const [examDate, setExamDate] = useState(profile.examDate)
  const [examWindowEnd, setExamWindowEnd] = useState(profile.examWindowEnd)
  const [weekdayMinutes, setWeekdayMinutes] = useState([...profile.settings.weekdayMinutes])
  const [weekendMinutes, setWeekendMinutes] = useState(profile.settings.weekendMinutes)
  const [dailyTarget, setDailyTarget] = useState(profile.dailyTargetMinutes)
  const [xpRewards, setXpRewards] = useState({ ...profile.settings.xpRewards })
  const savePreferences = () => {
    updateProfile({ name, startDate, examDate, examWindowEnd, dailyTargetMinutes: dailyTarget })
    updateSettings({ weekdayMinutes, weekendMinutes, xpRewards })
    document.documentElement.dataset.theme = profile.settings.theme
    notify('Preferences saved on this device.')
  }
  const applyRoutine = () => {
    const dayTotals = new Map<string, number>()
    tasks.filter((task) => task.date >= todayISO() && !task.completed && roadmap.some((week) => week.id === task.weekId)).forEach((task) => dayTotals.set(task.date, (dayTotals.get(task.date) ?? 0) + 1))
    let changed = 0
    dayTotals.forEach((count, date) => {
      const weekday = parseISO(date).getDay()
      const sameDay = tasks.filter((task) => task.date === date && task.weekId !== 'custom' && !task.completed)
      if (weekday === 0 || weekday === 6) {
        if (sameDay.some((task) => task.id.includes('2027-02-02') || task.id.includes('2027-02-04'))) return
        const total = sameDay.reduce((sum, task) => sum + task.plannedMinutes, 0)
        if (!total) return
        let assigned = 0
        sameDay.forEach((task, index) => {
          const value = index === sameDay.length - 1 ? weekendMinutes - assigned : Math.round(task.plannedMinutes / total * weekendMinutes)
          assigned += value
          updateTask(task.id, { plannedMinutes: Math.max(0, value) })
          changed += 1
        })
      } else {
        sameDay.forEach((task) => {
          if (date === '2027-02-05' || task.category === 'Test' || task.category === 'Test Analysis' || task.category === 'Backlog') return
          const index = routineLabels.findIndex(([category]) => category === task.category)
          if (index >= 0) { updateTask(task.id, { plannedMinutes: weekdayMinutes[index] }); changed += 1 }
        })
      }
    })
    updateProfile({ dailyTargetMinutes: weekdayMinutes.reduce((sum, value) => sum + value, 0) })
    notify(`${changed} future task blocks updated to your routine.`, 'success')
  }
  const saveBackup = () => {
    const payload = {
      app: 'GATE DA 2027 — Mission Control', schemaVersion: state.schemaVersion, exportedAt: new Date().toISOString(),
      profile: state.profile, tasks: state.tasks, topics: state.topics, sessions: state.sessions, tests: state.tests,
      errors: state.errors, reviews: state.reviews, xpEvents: state.xpEvents,
    }
    downloadJson(`gate-da-2027-backup-${todayISO()}.json`, payload)
    notify('Progress backup downloaded.')
  }
  const loadBackup = async (file?: File) => {
    if (!file) return
    try {
      const parsed: unknown = JSON.parse(await file.text())
      const payload = parsed && typeof parsed === 'object' && 'data' in parsed ? (parsed as { data: Partial<StudyState> }).data : parsed as Partial<StudyState>
      if (!payload || typeof payload !== 'object' || !Array.isArray(payload.tasks) || !Array.isArray(payload.topics) || !payload.profile) throw new Error('This file does not look like a Mission Control backup.')
      importState(payload)
      notify('Backup imported. Your app is up to date.')
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Could not read this backup file.', 'error')
    } finally { if (fileInput.current) fileInput.current.value = '' }
  }
  const exportErrors = () => {
    if (!state.errors.length) { notify('Your error notebook is empty.', 'info'); return }
    downloadCsv(`gate-da-errors-${todayISO()}.csv`, state.errors as unknown as Record<string, unknown>[])
    notify('Error notebook exported as CSV.')
  }
  const exportTests = () => {
    if (!state.tests.length) { notify('There are no test records to export.', 'info'); return }
    downloadCsv(`gate-da-test-history-${todayISO()}.csv`, state.tests as unknown as Record<string, unknown>[])
    notify('Test history exported as CSV.')
  }
  const reset = () => {
    if (!confirm('Reset all study progress, tests, errors and settings? This cannot be undone. Export a backup first if you want to keep your data.')) return
    resetProgress()
    notify('Progress reset. Your original roadmap is ready to begin.', 'info')
  }
  const setRoutineValue = (index: number, value: number) => setWeekdayMinutes((current) => current.map((item, itemIndex) => itemIndex === index ? Math.max(0, Math.min(240, value)) : item))
  const theme = profile.settings.theme
  const animations = profile.settings.animations
  const soundEffects = profile.settings.soundEffects
  const totalWeekday = weekdayMinutes.reduce((sum, value) => sum + value, 0)
  return <div className="page-enter">
    <div className="page-heading-row"><div><span className="eyebrow">MAKE THE SYSTEM YOURS</span><h2>Settings</h2><p>Set your dates, study routine, rewards and data backup preferences.</p></div><Button onClick={savePreferences}><Save size={15} />Save preferences</Button></div>
    <Card className="settings-callout"><div className="settings-callout-icon"><Settings2 size={18} /></div><div><strong>Private by default.</strong><span>Your study data is stored locally in this browser. Export a backup regularly if you want to move devices.</span></div><Badge tone="green">LOCAL STORAGE</Badge></Card>
    <div className="settings-layout"><div className="settings-main-column">
      <Card className="settings-card"><div className="settings-card-heading"><div className="settings-icon purple"><CalendarDaysIcon /></div><div><span className="eyebrow">PREPARATION TIMELINE</span><h3>Dates & daily target</h3><p>Roadmap source dates stay visible; your individual paper date can be adjusted.</p></div></div><div className="settings-form-grid"><label className="field"><span>Your display name</span><input value={name} onChange={(event) => setName(event.target.value)} placeholder="Scholar" /></label><label className="field"><span>Study start date</span><input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} /></label><label className="field"><span>Exam date / countdown target</span><input type="date" value={examDate} onChange={(event) => setExamDate(event.target.value)} /></label><label className="field"><span>Exam window ends</span><input type="date" value={examWindowEnd} onChange={(event) => setExamWindowEnd(event.target.value)} /></label><label className="field"><span>Daily study target (minutes)</span><input type="number" min="0" value={dailyTarget} onChange={(event) => setDailyTarget(Math.max(0, Number(event.target.value)))} /></label></div><div className="settings-source-note"><AlertTriangle size={14} /><span>The PDF lists Feb 6–7 and Feb 13–14. IIT Madras currently lists a third exam weekend, Feb 20–21; dates can change. Confirm your paper date and slot on the admit card.</span></div></Card>
      <Card className="settings-card"><div className="settings-card-heading"><div className="settings-icon cyan"><Timer size={18} /></div><div><span className="eyebrow">STUDY ROUTINE</span><h3>Weekday & weekend blocks</h3><p>Defaults match the PDF. Apply changes to incomplete future roadmap blocks.</p></div></div><div className="routine-settings"><div className="routine-settings-column"><div className="routine-settings-title"><strong>Weekday · {totalWeekday} min</strong><span>Source total: 150 min</span></div>{routineLabels.map(([key, label], index) => <label className="routine-setting-row" key={key}><span>{label}</span><div className="minute-input"><input aria-label={`${label} minutes`} type="number" min="0" max="240" value={weekdayMinutes[index] ?? 0} onChange={(event) => setRoutineValue(index, Number(event.target.value))} /><small>min</small></div></label>)}</div><div className="routine-settings-column weekend-setting"><div className="routine-settings-title"><strong>Weekend flexible block</strong><span>Source: 5–6 hours</span></div><label className="field"><span>Planned weekend total (minutes)</span><input type="number" min="0" max="720" value={weekendMinutes} onChange={(event) => setWeekendMinutes(Math.max(0, Math.min(720, Number(event.target.value))))} /></label><div className="weekend-block-summary"><span>Concept completion / revision <b>2 hours</b></span><span>Practice + PYQs <b>1–1.5 hours</b></span><span>Timed test <b>60–90 min</b></span><span>Analysis / backlog <b>60 min</b></span></div><small>Weekend category splits scale to your target when applied; PDF gives flexible ranges.</small></div></div><div className="routine-apply-row"><div><strong>Apply to future roadmap blocks</strong><span>Completed blocks and the source’s final mock/light revision plan are preserved.</span></div><Button variant="secondary" onClick={applyRoutine}><WandSparkles size={14} />Apply routine</Button></div></Card>
      <Card className="settings-card"><div className="settings-card-heading"><div className="settings-icon blue"><Palette size={18} /></div><div><span className="eyebrow">APPEARANCE & FEEDBACK</span><h3>Display preferences</h3><p>Adjust the dashboard’s tone and motion to your preference.</p></div></div><div className="preference-list"><div className="preference-row"><div className="preference-label"><div className="preference-icon">{theme === 'dark' ? <Moon size={16} /> : <Sun size={16} />} </div><div><strong>Theme</strong><small>Choose your dashboard appearance.</small></div></div><div className="segmented-control"><button className={theme === 'dark' ? 'active' : ''} onClick={() => { updateSettings({ theme: 'dark' }); document.documentElement.dataset.theme = 'dark' }}><Moon size={14} />Dark</button><button className={theme === 'light' ? 'active' : ''} onClick={() => { updateSettings({ theme: 'light' }); document.documentElement.dataset.theme = 'light' }}><Sun size={14} />Light</button></div></div><ToggleRow title="Motion and transitions" description="Use interface animation and motion effects." value={animations} onChange={(value) => updateSettings({ animations: value })} /><ToggleRow title="Focus session sound" description="Play a short chime when a focus block starts or ends." value={soundEffects} onChange={(value) => updateSettings({ soundEffects: value })} icon={<Volume2 size={15} />} /></div></Card>
      <Card className="settings-card"><div className="settings-card-heading"><div className="settings-icon amber"><ZapIcon /></div><div><span className="eyebrow">GAMIFICATION</span><h3>XP rewards</h3><p>Configure how much XP each unique completion event awards.</p></div></div><div className="xp-settings-grid">{xpKeys.map((key) => <label className="xp-setting-row" key={key}><span>{key}</span><div className="minute-input"><input type="number" min="0" max="500" value={xpRewards[key] ?? 0} onChange={(event) => setXpRewards((current) => ({ ...current, [key]: Math.max(0, Math.min(500, Number(event.target.value))) }))} /><small>XP</small></div></label>)}</div></Card>
    </div><aside className="settings-side-column"><Card className="backup-card"><div className="backup-card-heading"><div className="backup-icon"><FileJson2 size={17} /></div><div><span className="eyebrow">DATA BACKUP</span><h3>Own your progress.</h3></div></div><p>Export a JSON backup before switching browsers or devices. Your data does not sync to an account or cloud service.</p><Button className="backup-primary" onClick={saveBackup}><Download size={15} />Export JSON backup</Button><Button variant="secondary" className="backup-secondary" onClick={() => fileInput.current?.click()}><Upload size={15} />Import backup</Button><input ref={fileInput} type="file" accept="application/json,.json" hidden onChange={(event) => void loadBackup(event.target.files?.[0])} /><div className="backup-includes"><span>Backup includes</span><small><Check size={12} />Roadmap task progress</small><small><Check size={12} />Syllabus + confidence</small><small><Check size={12} />Sessions, tests + errors</small><small><Check size={12} />Reviews + preferences</small></div><div className="backup-last-export"><span>Local records</span><strong>{state.tasks.filter((task) => task.completed).length} completed tasks · {state.tests.length} tests · {state.errors.length} errors</strong></div></Card>
      <Card className="export-card"><div className="backup-card-heading"><div className="export-icon"><FileSpreadsheet size={17} /></div><div><span className="eyebrow">SPREADSHEET EXPORT</span><h3>Portable logs</h3></div></div><button onClick={exportErrors}><span><FileSpreadsheet size={15} /><b>Error notebook</b></span><ChevronRight size={15} /></button><button onClick={exportTests}><span><FileSpreadsheet size={15} /><b>Test history</b></span><ChevronRight size={15} /></button><small>Downloads as UTF-8 CSV files.</small></Card>
      <Card className="danger-zone-card"><div className="backup-card-heading"><div className="danger-zone-icon"><Trash2 size={16} /></div><div><span className="eyebrow">DANGER ZONE</span><h3>Reset progress</h3></div></div><p>Remove recorded study time, topic progress, tests, mistakes, reviews, XP and settings. The roadmap will be restored to its original state.</p><button className="reset-progress-button" onClick={reset}><RotateCcw size={14} />Reset all progress</button></Card></aside></div>
  </div>
}

function ToggleRow({ title, description, value, onChange, icon }: { title: string; description: string; value: boolean; onChange: (value: boolean) => void; icon?: React.ReactNode }) {
  return <div className="preference-row"><div className="preference-label"><div className="preference-icon">{icon ?? <Settings2 size={15} />}</div><div><strong>{title}</strong><small>{description}</small></div></div><button role="switch" aria-checked={value} className={`toggle-switch ${value ? 'toggle-on' : ''}`} onClick={() => onChange(!value)}><span /></button></div>
}

function CalendarDaysIcon() { return <span>◷</span> }
function ZapIcon() { return <span>✦</span> }
