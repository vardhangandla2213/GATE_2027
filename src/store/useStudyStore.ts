import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { format, parseISO } from 'date-fns'
import { allTopics } from '../data/syllabus'
import { allRoadmapDays, EXAM_WINDOW_END, EXAM_WINDOW_START, ROADMAP_START, roadmap, weekForDate } from '../data/roadmap'
import type { ActiveTimer, StudySession, StudyState, StudyTask, TopicProgress } from '../types'

const DEFAULT_REWARDS: Record<string, number> = {
  'Concept Learning': 20, Practice: 15, PYQ: 25, 'General Aptitude': 10, Revision: 10,
  Test: 50, 'Test Analysis': 10, Backlog: 10, 'Daily Mission': 50, 'Roadmap Milestone': 100,
}

const seedTasks = (): StudyTask[] => allRoadmapDays.flatMap((day) => {
  const week = weekForDate(day.date)
  return day.tasks.map((task) => ({
    id: `${day.date}:${task.id}`,
    date: day.date,
    originalDate: day.date,
    weekId: week.id,
    title: task.title,
    subject: day.subject,
    topic: day.focus,
    category: task.category,
    plannedMinutes: task.plannedMinutes,
    actualMinutes: 0,
    completed: false,
    xpAwarded: false,
    notes: '',
    difficulty: 'Medium',
    questionTarget: task.questionTarget,
    generatedBreakdown: task.generatedBreakdown ?? day.generatedBreakdown,
  }))
})

const seedTopics = (): TopicProgress[] => allTopics.map(({ id, subject, topic }) => ({
  id, subject, topic, status: 'Not Started', confidence: 0, difficulty: 'Medium', questionsSolved: 0, pyqsSolved: 0, notes: '',
}))

const defaultProfile: StudyState['profile'] = {
  name: 'Scholar',
  startDate: ROADMAP_START,
  examDate: EXAM_WINDOW_START,
  examWindowEnd: EXAM_WINDOW_END,
  dailyTargetMinutes: 150,
  xp: 0,
  longestStreak: 0,
  settings: {
    weekdayMinutes: [60, 40, 25, 15, 10],
    weekendMinutes: 330,
    soundEffects: false,
    animations: true,
    theme: 'dark',
    xpRewards: DEFAULT_REWARDS,
  },
}

const initial = (): Omit<StudyState, keyof Actions> => ({
  schemaVersion: 1,
  profile: structuredClone(defaultProfile),
  tasks: seedTasks(),
  topics: seedTopics(),
  sessions: [],
  tests: [],
  errors: [],
  reviews: [],
  xpEvents: [],
  activeTimer: null,
  pendingSessionId: null,
})

type Actions = Pick<StudyState,
  'setName' | 'updateProfile' | 'updateSettings' | 'updateTask' | 'toggleTask' | 'addTask' | 'deleteTask' | 'updateTopic' |
  'addSession' | 'updateSession' | 'dismissSession' | 'addTest' | 'deleteTest' | 'addError' | 'updateError' | 'deleteError' | 'updateReview' |
  'startTimer' | 'pauseTimer' | 'resumeTimer' | 'resetTimer' | 'finishTimer' | 'importState' | 'resetProgress'
>

const today = () => format(new Date(), 'yyyy-MM-dd')
const addXp = (state: StudyState, eventId: string, reward: number) => {
  if (state.xpEvents.includes(eventId)) return { xp: state.profile.xp, xpEvents: state.xpEvents }
  return { xp: state.profile.xp + reward, xpEvents: [...state.xpEvents, eventId] }
}

const actions = (set: (partial: Partial<StudyState> | ((state: StudyState) => Partial<StudyState> | StudyState)) => void, get: () => StudyState): Actions => ({
  setName: (name) => set((state) => ({ profile: { ...state.profile, name } })),
  updateProfile: (patch) => set((state) => ({ profile: { ...state.profile, ...patch, settings: { ...state.profile.settings, ...(patch.settings ?? {}) } } })),
  updateSettings: (patch) => set((state) => ({ profile: { ...state.profile, settings: { ...state.profile.settings, ...patch } } })),
  updateTask: (id, patch) => set((state) => ({ tasks: state.tasks.map((task) => task.id === id ? { ...task, ...patch } : task) })),
  toggleTask: (id, actualMinutes) => set((state) => {
    const selected = state.tasks.find((task) => task.id === id)
    if (!selected) return state
    const completing = !selected.completed
    const eventId = `task:${id}`
    const reward = state.profile.settings.xpRewards[selected.category] ?? 0
    const xpData = completing && !selected.xpAwarded ? addXp(state, eventId, reward) : { xp: state.profile.xp, xpEvents: state.xpEvents }
    const tasks = state.tasks.map((task) => task.id === id ? {
      ...task,
      completed: completing,
      completedAt: completing ? new Date().toISOString() : undefined,
      actualMinutes: actualMinutes === undefined ? task.actualMinutes : Math.max(0, actualMinutes),
      xpAwarded: task.xpAwarded || completing,
    } : task)
    let xp = xpData.xp
    let xpEvents = xpData.xpEvents
    const dayTasks = tasks.filter((task) => task.date === selected.date)
    const missionEvent = `daily:${selected.date}`
    if (dayTasks.length && dayTasks.every((task) => task.completed) && !xpEvents.includes(missionEvent)) {
      const mission = addXp({ ...state, profile: { ...state.profile, xp }, xpEvents }, missionEvent, state.profile.settings.xpRewards['Daily Mission'] ?? 50)
      xp = mission.xp
      xpEvents = mission.xpEvents
    }
    const weekTasks = tasks.filter((task) => task.weekId === selected.weekId)
    const weekEvent = `milestone:${selected.weekId}`
    if (weekTasks.length && weekTasks.every((task) => task.completed) && !xpEvents.includes(weekEvent)) {
      const milestone = addXp({ ...state, profile: { ...state.profile, xp }, xpEvents }, weekEvent, state.profile.settings.xpRewards['Roadmap Milestone'] ?? 100)
      xp = milestone.xp
      xpEvents = milestone.xpEvents
    }
    const recentMinutes = tasks.filter((task) => task.completedAt?.slice(0, 10) === today()).reduce((sum, task) => sum + task.actualMinutes, 0)
    const sessionsToday = state.sessions.filter((session) => session.date === today()).reduce((sum, session) => sum + session.durationMinutes, 0)
    const activeToday = recentMinutes + sessionsToday > 0
    return {
      tasks,
      xpEvents,
      profile: { ...state.profile, xp, longestStreak: activeToday ? Math.max(state.profile.longestStreak, 1) : state.profile.longestStreak },
    }
  }),
  addTask: (task) => set((state) => ({ tasks: [...state.tasks, task] })),
  deleteTask: (id) => set((state) => ({ tasks: state.tasks.filter((task) => task.id !== id) })),
  updateTopic: (id, patch) => set((state) => ({ topics: state.topics.map((topic) => topic.id === id ? { ...topic, ...patch } : topic) })),
  addSession: (session) => set((state) => {
    const reward = state.profile.settings.xpRewards[session.sessionType] ?? 0
    const xpData = addXp(state, `session:${session.id}`, reward)
    const tasks = session.taskId ? state.tasks.map((task) => task.id === session.taskId ? { ...task, actualMinutes: task.actualMinutes + session.durationMinutes } : task) : state.tasks
    return { sessions: [...state.sessions, session], tasks, xpEvents: xpData.xpEvents, profile: { ...state.profile, xp: xpData.xp } }
  }),
  updateSession: (id, patch) => set((state) => ({ sessions: state.sessions.map((session) => session.id === id ? { ...session, ...patch } : session) })),
  dismissSession: () => set({ pendingSessionId: null }),
  addTest: (test) => set((state) => {
    const eventId = `test:${test.testType}:${test.date}:${test.name.trim().toLowerCase()}`
    const xpData = addXp(state, eventId, state.profile.settings.xpRewards.Test ?? 50)
    return { tests: [test, ...state.tests], xpEvents: xpData.xpEvents, profile: { ...state.profile, xp: xpData.xp } }
  }),
  deleteTest: (id) => set((state) => ({ tests: state.tests.filter((test) => test.id !== id) })),
  addError: (error) => set((state) => ({ errors: [error, ...state.errors] })),
  updateError: (id, patch) => set((state) => ({ errors: state.errors.map((error) => error.id === id ? { ...error, ...patch } : error) })),
  deleteError: (id) => set((state) => ({ errors: state.errors.filter((error) => error.id !== id) })),
  updateReview: (weekId, reflection) => set((state) => {
    const existing = state.reviews.find((review) => review.weekId === weekId)
    const review = { id: existing?.id ?? `review-${weekId}`, weekId, reflection, updatedAt: new Date().toISOString() }
    return { reviews: existing ? state.reviews.map((item) => item.weekId === weekId ? review : item) : [...state.reviews, review] }
  }),
  startTimer: (timer) => set({ activeTimer: timer }),
  pauseTimer: () => set((state) => {
    const timer = state.activeTimer
    if (!timer || timer.status !== 'running') return state
    if (timer.mode === 'countdown') {
      const remaining = Math.max(0, Math.ceil(((timer.endsAt ?? Date.now()) - Date.now()) / 1000))
      return { activeTimer: { ...timer, status: 'paused', remainingSeconds: remaining, endsAt: undefined } }
    }
    const elapsed = Math.max(0, Math.floor((Date.now() - timer.startedAt) / 1000))
    return { activeTimer: { ...timer, status: 'paused', durationSeconds: timer.durationSeconds + elapsed, remainingSeconds: 0, startedAt: Date.now() } }
  }),
  resumeTimer: () => set((state) => {
    const timer = state.activeTimer
    if (!timer || timer.status !== 'paused') return state
    if (timer.mode === 'countdown') return { activeTimer: { ...timer, status: 'running', startedAt: Date.now(), endsAt: Date.now() + timer.remainingSeconds * 1000 } }
    return { activeTimer: { ...timer, status: 'running', startedAt: Date.now() } }
  }),
  resetTimer: () => set({ activeTimer: null }),
  finishTimer: () => {
    const timer = get().activeTimer
    if (!timer) return
    if (timer.isBreak) { set({ activeTimer: null }); return }
    let seconds = timer.mode === 'countdown'
      ? timer.durationSeconds - (timer.status === 'paused' ? timer.remainingSeconds : Math.max(0, Math.ceil(((timer.endsAt ?? Date.now()) - Date.now()) / 1000)))
      : timer.durationSeconds + (timer.status === 'running' ? Math.max(0, Math.floor((Date.now() - timer.startedAt) / 1000)) : 0)
    if (seconds < 60) { set({ activeTimer: null }); return }
    const session: StudySession = {
      id: crypto.randomUUID(), date: today(), subject: timer.subject, topic: timer.topic,
      durationMinutes: Math.max(1, Math.round(seconds / 60)), sessionType: timer.sessionType, notes: '', taskId: timer.taskId,
    }
    get().addSession(session)
    set({ activeTimer: null, pendingSessionId: session.id })
  },
  importState: (imported) => set(() => {
    const base = initial()
    return {
      ...base,
      ...imported,
      schemaVersion: 1,
      profile: { ...base.profile, ...(imported.profile ?? {}), settings: { ...base.profile.settings, ...(imported.profile?.settings ?? {}) } },
      tasks: Array.isArray(imported.tasks) ? imported.tasks : base.tasks,
      topics: Array.isArray(imported.topics) ? imported.topics : base.topics,
      sessions: Array.isArray(imported.sessions) ? imported.sessions : [],
      tests: Array.isArray(imported.tests) ? imported.tests : [],
      errors: Array.isArray(imported.errors) ? imported.errors : [],
      reviews: Array.isArray(imported.reviews) ? imported.reviews : [],
      xpEvents: Array.isArray(imported.xpEvents) ? imported.xpEvents : [],
      activeTimer: null,
      pendingSessionId: null,
    } as StudyState
  }),
  resetProgress: () => set(() => initial()),
})

export const useStudyStore = create<StudyState>()(persist(
  (set, get) => ({ ...initial(), ...actions(set, get) }),
  {
    name: 'gate-da-2027-mission-control',
    version: 1,
    storage: createJSONStorage(() => localStorage),
    migrate: (persisted) => ({ ...initial(), ...(persisted as Partial<StudyState>), activeTimer: null }) as StudyState,
    merge: (persisted, current) => ({
      ...current,
      ...(persisted as Partial<StudyState>),
      profile: { ...current.profile, ...((persisted as Partial<StudyState>)?.profile ?? {}), settings: { ...current.profile.settings, ...((persisted as Partial<StudyState>)?.profile?.settings ?? {}) } },
    }),
  },
))

export const getStudyMinutes = (state: Pick<StudyState, 'tasks' | 'sessions'>) => {
  const linkedMinutes = new Map<string, number>()
  state.sessions.forEach((session) => { if (session.taskId) linkedMinutes.set(session.taskId, (linkedMinutes.get(session.taskId) ?? 0) + session.durationMinutes) })
  const taskMinutes = state.tasks.reduce((sum, task) => sum + Math.max(Math.max(0, task.actualMinutes), linkedMinutes.get(task.id) ?? 0), 0)
  const standaloneMinutes = state.sessions.filter((session) => !session.taskId).reduce((sum, session) => sum + session.durationMinutes, 0)
  return taskMinutes + standaloneMinutes
}

export const getStudyDates = (state: Pick<StudyState, 'tasks' | 'sessions'>) => {
  const dates = new Set<string>()
  state.tasks.forEach((task) => { if (task.actualMinutes > 0) dates.add(format(parseISO(task.completedAt?.slice(0, 10) ?? task.date), 'yyyy-MM-dd')) })
  state.sessions.forEach((session) => { if (session.durationMinutes > 0) dates.add(session.date) })
  return dates
}
