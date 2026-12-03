export type TaskCategory = 'Concept Learning' | 'Practice' | 'PYQ' | 'General Aptitude' | 'Revision' | 'Test' | 'Test Analysis' | 'Backlog'
export type TopicStatus = 'Not Started' | 'Learning' | 'Practiced' | 'Completed' | 'Needs Revision'
export type TestType = 'Topic Test' | 'Weekly Test' | 'Subject Test' | 'Mock Test' | 'Full-Length GATE Mock'
export type MistakeType = 'Concept Gap' | 'Formula Mistake' | 'Calculation Error' | 'Misread Question' | 'Wrong Method' | 'Time Management' | 'Guessing' | 'Coding Error'

export interface DailyTaskPlan {
  id: string
  title: string
  category: TaskCategory
  plannedMinutes: number
  generatedBreakdown?: boolean
  questionTarget?: number
}

export interface RoadmapDay {
  date: string
  subject: string
  focus: string
  tasks: DailyTaskPlan[]
  plannedMinutes: number
  generatedBreakdown?: boolean
}

export interface RoadmapWeek {
  id: string
  weekNumber: number
  startDate: string
  endDate: string
  title: string
  subject: string
  topic: string
  topicDetails: string
  dailyPlan: RoadmapDay[]
  plannedHours: number
  testDetails: string
  testQuestionTarget: number
  status?: 'Upcoming' | 'In Progress' | 'Completed' | 'Needs Revision'
}

export interface StudyTask {
  id: string
  date: string
  originalDate: string
  weekId: string
  title: string
  subject: string
  topic: string
  category: TaskCategory
  plannedMinutes: number
  actualMinutes: number
  completed: boolean
  completedAt?: string
  xpAwarded: boolean
  notes: string
  difficulty: 'Easy' | 'Medium' | 'Hard'
  questionTarget?: number
  questionsSolved?: number
  pyqsSolved?: number
  generatedBreakdown?: boolean
}

export interface TopicProgress {
  id: string
  subject: string
  topic: string
  status: TopicStatus
  confidence: number
  difficulty: 'Easy' | 'Medium' | 'Hard'
  questionsSolved: number
  pyqsSolved: number
  accuracy?: number
  lastStudied?: string
  nextRevision?: string
  notes: string
}

export interface StudySession {
  id: string
  date: string
  subject: string
  topic: string
  durationMinutes: number
  sessionType: TaskCategory
  notes: string
  taskId?: string
}

export interface TestRecord {
  id: string
  name: string
  testType: TestType
  date: string
  subject: string
  totalMarks: number
  score: number
  attempted: number
  correct: number
  incorrect: number
  unattempted: number
  durationMinutes: number
  notes: string
  weakAreas: string
}

export interface ErrorEntry {
  id: string
  question: string
  subject: string
  source: string
  mistakeType: MistakeType
  incorrectApproach: string
  correctApproach: string
  solution: string
  createdAt: string
  nextReview: string
  status: 'New' | 'Unresolved' | 'Resolved'
  reviewStage: number
}

export interface WeeklyReview {
  id: string
  weekId: string
  reflection: { wentWell: string; difficult: string; improve: string; nextGoal: string }
  updatedAt?: string
}

export interface UserProfile {
  name: string
  startDate: string
  examDate: string
  examWindowEnd: string
  dailyTargetMinutes: number
  xp: number
  longestStreak: number
  settings: {
    weekdayMinutes: number[]
    weekendMinutes: number
    soundEffects: boolean
    animations: boolean
    theme: 'dark' | 'light'
    xpRewards: Record<string, number>
  }
}

export interface ActiveTimer {
  mode: 'countdown' | 'stopwatch'
  status: 'running' | 'paused'
  durationSeconds: number
  remainingSeconds: number
  startedAt: number
  endsAt?: number
  subject: string
  topic: string
  sessionType: TaskCategory
  taskId?: string
  isBreak?: boolean
}

export interface StudyState {
  schemaVersion: number
  profile: UserProfile
  tasks: StudyTask[]
  topics: TopicProgress[]
  sessions: StudySession[]
  tests: TestRecord[]
  errors: ErrorEntry[]
  reviews: WeeklyReview[]
  xpEvents: string[]
  activeTimer: ActiveTimer | null
  pendingSessionId: string | null
  setName: (name: string) => void
  updateProfile: (patch: Partial<UserProfile>) => void
  updateSettings: (patch: Partial<UserProfile['settings']>) => void
  updateTask: (id: string, patch: Partial<StudyTask>) => void
  toggleTask: (id: string, actualMinutes?: number) => void
  addTask: (task: StudyTask) => void
  deleteTask: (id: string) => void
  updateTopic: (id: string, patch: Partial<TopicProgress>) => void
  addSession: (session: StudySession) => void
  updateSession: (id: string, patch: Partial<StudySession>) => void
  dismissSession: () => void
  addTest: (test: TestRecord) => void
  deleteTest: (id: string) => void
  addError: (error: ErrorEntry) => void
  updateError: (id: string, patch: Partial<ErrorEntry>) => void
  deleteError: (id: string) => void
  updateReview: (weekId: string, reflection: WeeklyReview['reflection']) => void
  startTimer: (timer: ActiveTimer) => void
  pauseTimer: () => void
  resumeTimer: () => void
  resetTimer: () => void
  finishTimer: () => void
  importState: (state: Partial<StudyState>) => void
  resetProgress: () => void
}
