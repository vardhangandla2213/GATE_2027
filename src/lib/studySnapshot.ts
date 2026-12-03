import { allRoadmapDays, EXAM_WINDOW_END, EXAM_WINDOW_START, ROADMAP_START } from '../data/roadmap'
import type { StudyState } from '../types'

export type StudySnapshot = Pick<StudyState,
  'schemaVersion' | 'profile' | 'tasks' | 'topics' | 'sessions' | 'tests' | 'errors' | 'reviews' | 'xpEvents'
>

export function toStudySnapshot(state: StudyState): StudySnapshot {
  return {
    schemaVersion: state.schemaVersion,
    profile: state.profile,
    tasks: state.tasks,
    topics: state.topics,
    sessions: state.sessions,
    tests: state.tests,
    errors: state.errors,
    reviews: state.reviews,
    xpEvents: state.xpEvents,
  }
}

export function parseStudySnapshot(value: unknown): StudySnapshot | null {
  if (!value || typeof value !== 'object') return null
  const candidate = value as Record<string, unknown>
  const profile = candidate.profile as Record<string, unknown> | undefined
  const settings = profile?.settings as Record<string, unknown> | undefined
  const arrays = ['tasks', 'topics', 'sessions', 'tests', 'errors', 'reviews', 'xpEvents']
  if (candidate.schemaVersion !== 1 || !profile || !settings || typeof profile.name !== 'string') return null
  if (arrays.some((key) => !Array.isArray(candidate[key]))) return null
  if (settings.theme !== 'light' && settings.theme !== 'dark') return null
  return candidate as unknown as StudySnapshot
}

export function hasMeaningfulStudyData(data: StudySnapshot): boolean {
  const seededTaskCount = allRoadmapDays.reduce((sum, day) => sum + day.tasks.length, 0)
  const profile = data.profile
  return profile.name !== 'Scholar'
    || profile.startDate !== ROADMAP_START
    || profile.examDate !== EXAM_WINDOW_START
    || profile.examWindowEnd !== EXAM_WINDOW_END
    || profile.dailyTargetMinutes !== 150
    || profile.xp > 0
    || data.tasks.length !== seededTaskCount
    || data.tasks.some((task) => task.completed || task.actualMinutes > 0 || task.notes || task.date !== task.originalDate || (task.questionsSolved ?? 0) > 0 || (task.pyqsSolved ?? 0) > 0)
    || data.topics.some((topic) => topic.status !== 'Not Started' || topic.confidence !== 0 || topic.questionsSolved > 0 || topic.pyqsSolved > 0 || Boolean(topic.lastStudied || topic.nextRevision || topic.notes))
    || data.sessions.length > 0
    || data.tests.length > 0
    || data.errors.length > 0
    || data.reviews.length > 0
    || data.xpEvents.length > 0
}

