import { differenceInCalendarDays, format, isAfter, parseISO, startOfDay } from 'date-fns'
import { roadmap } from '../data/roadmap'
import { syllabus } from '../data/syllabus'
import type { StudyState } from '../types'

export const todayISO = () => format(new Date(), 'yyyy-MM-dd')
export const totalTopics = syllabus.reduce((sum, subject) => sum + subject.topics.length, 0)
export const taskMinutes = (state: Pick<StudyState, 'tasks' | 'sessions'>) => {
  const linkedMinutes = new Map<string, number>()
  state.sessions.forEach((session) => { if (session.taskId) linkedMinutes.set(session.taskId, (linkedMinutes.get(session.taskId) ?? 0) + session.durationMinutes) })
  const taskTotal = state.tasks.reduce((sum, task) => sum + Math.max(Math.max(0, task.actualMinutes), linkedMinutes.get(task.id) ?? 0), 0)
  const standalone = state.sessions.filter((session) => !session.taskId).reduce((sum, session) => sum + session.durationMinutes, 0)
  return taskTotal + standalone
}

export const dailyMinutes = (state: Pick<StudyState, 'tasks' | 'sessions'>, date: string) => {
  const linkedTaskIds = new Set(state.sessions.flatMap((session) => session.taskId ? [session.taskId] : []))
  const manualTaskMinutes = state.tasks.filter((task) => !linkedTaskIds.has(task.id) && (task.completedAt?.slice(0, 10) ?? task.date) === date).reduce((sum, task) => sum + Math.max(0, task.actualMinutes), 0)
  const sessionMinutes = state.sessions.filter((session) => session.date === date).reduce((sum, session) => sum + session.durationMinutes, 0)
  return manualTaskMinutes + sessionMinutes
}

export const studyDates = (state: Pick<StudyState, 'tasks' | 'sessions'>) => {
  const dates = new Set<string>()
  state.tasks.forEach((task) => { if (task.actualMinutes > 0) dates.add(task.completedAt?.slice(0, 10) ?? task.date) })
  state.sessions.forEach((session) => { if (session.durationMinutes > 0) dates.add(session.date) })
  return [...dates].sort()
}

export const streakStats = (state: Pick<StudyState, 'tasks' | 'sessions'>) => {
  const dates = studyDates(state)
  const keys = new Set(dates)
  const today = todayISO()
  let current = 0
  let cursor = parseISO(today)
  if (!keys.has(today)) cursor = new Date(cursor.getTime() - 86400000)
  while (keys.has(format(cursor, 'yyyy-MM-dd'))) {
    current += 1
    cursor = new Date(cursor.getTime() - 86400000)
  }
  let longest = 0
  let streak = 0
  let prev: Date | undefined
  dates.forEach((date) => {
    const parsed = parseISO(date)
    if (prev && differenceInCalendarDays(parsed, prev) === 1) streak += 1
    else streak = 1
    longest = Math.max(longest, streak)
    prev = parsed
  })
  return { current, longest, studyDays: dates.length }
}

export const subjectProgress = (state: Pick<StudyState, 'topics'>) => syllabus.map((subject) => {
  const topics = state.topics.filter((topic) => topic.subject === subject.name)
  const completed = topics.filter((topic) => topic.status === 'Completed').length
  const weak = topics.filter((topic) => topic.confidence > 0 && topic.confidence <= 2).length
  const confidenceValues = topics.filter((topic) => topic.confidence > 0).map((topic) => topic.confidence)
  const confidence = confidenceValues.length ? confidenceValues.reduce((sum, value) => sum + value, 0) / confidenceValues.length : 0
  return { ...subject, topicsTotal: topics.length, completed, percentage: topics.length ? Math.round(completed / topics.length * 100) : 0, weak, confidence: Math.round(confidence * 10) / 10 }
})

export const roadmapProgress = (tasks: StudyState['tasks']) => {
  const all = tasks.filter((task) => roadmap.some((week) => week.id === task.weekId))
  return all.length ? Math.round(all.filter((task) => task.completed).length / all.length * 100) : 0
}

export const currentLevel = (xp: number) => {
  const levels = [
    { level: 1, title: 'Starter', floor: 0, next: 100 },
    { level: 2, title: 'Consistent Learner', floor: 100, next: 300 },
    { level: 3, title: 'Focused Scholar', floor: 300, next: 600 },
    { level: 4, title: 'Problem Solver', floor: 600, next: 1000 },
    { level: 5, title: 'DA Warrior', floor: 1000, next: 1500 },
    { level: 6, title: 'Master Candidate', floor: 1500, next: 2000 },
  ]
  const item = [...levels].reverse().find((level) => xp >= level.floor) ?? levels[0]
  return { ...item, progress: Math.max(0, Math.min(100, (xp - item.floor) / (item.next - item.floor) * 100)), remaining: Math.max(0, item.next - xp) }
}

export const currentWeek = (date = todayISO()) => roadmap.find((week) => date >= week.startDate && date <= week.endDate)
  ?? roadmap.find((week) => isAfter(parseISO(week.startDate), startOfDay(parseISO(date))))
  ?? roadmap[roadmap.length - 1]

export const formatDuration = (minutes: number) => {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return hours ? `${hours}h ${rest ? `${rest}m` : ''}`.trim() : `${rest}m`
}

export const displayDate = (date: string, pattern = 'EEE, MMM d') => format(parseISO(date), pattern)

export const testAccuracy = (correct: number, attempted: number) => attempted ? Math.round((correct / attempted) * 100) : 0
