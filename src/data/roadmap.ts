import { addDays, differenceInCalendarDays, format, parseISO } from 'date-fns'
import type { DailyTaskPlan, RoadmapDay, RoadmapWeek, TaskCategory } from '../types'

export const ROADMAP_START = '2026-12-01'
export const ROADMAP_END = '2027-02-05'
export const EXAM_WINDOW_START = '2027-02-06'
export const EXAM_WINDOW_END = '2027-02-21'

const weekdayFocus = [
  'Learn concepts + worked examples',
  'Continue concepts + make short notes',
  'Practice topic questions (timed)',
  'PYQs + identify recurring patterns',
  'Revisit weak points + formula recall',
  'Weekly timed test (GA + current subject) + review',
  'Backlog catch-up, mixed practice, error-log re-solving',
]

const finalFocus: Record<string, string> = {
  '2027-02-02': 'Full mock test (65 Q / 3 hours) + detailed analysis',
  '2027-02-03': 'Practice topic questions (timed)',
  '2027-02-04': 'Full mock test (65 Q / 3 hours) + detailed analysis',
  '2027-02-05': 'Final light revision: formulas, mistakes, confidence; avoid new topics',
}

const weekRows = [
  ['2026-12-01', '2026-12-07', 'Probability & Statistics', 'Probability foundations and descriptive statistics', 20],
  ['2026-12-08', '2026-12-14', 'Probability & Statistics', 'Random variables, distributions and statistical inference', 22],
  ['2026-12-15', '2026-12-21', 'Linear Algebra', 'Vector spaces, matrices and linear systems', 24],
  ['2026-12-22', '2026-12-28', 'Linear Algebra + Calculus', 'Eigen methods, decomposition and single-variable calculus', 26],
  ['2026-12-29', '2027-01-04', 'Calculus + Python/DSA', 'Optimization foundations and Python/DSA transition', 28],
  ['2027-01-05', '2027-01-11', 'Programming, DSA & Algorithms', 'Core data structures, algorithms and graph basics', 30],
  ['2027-01-12', '2027-01-18', 'DBMS & Warehousing', 'Relational systems, SQL and data warehousing', 32],
  ['2027-01-19', '2027-01-25', 'Machine Learning (Supervised)', 'Supervised learning, model selection and neural foundations', 34],
  ['2027-01-26', '2027-02-01', 'Machine Learning (Neural + Unsupervised)', 'Neural networks, clustering and dimensionality reduction', 35],
  ['2027-02-02', '2027-02-05', 'Artificial Intelligence + Final revision', 'Search, logic, uncertainty and final full-syllabus revision', 35],
] as const

const exactTopicNotes: Record<string, string> = {
  'Probability & Statistics': 'Complete the Probability & Statistics checklist, topic practice and PYQs. The source roadmap does not assign individual subtopics to calendar days.',
  'Linear Algebra': 'Complete the Linear Algebra checklist, topic practice and PYQs. The source roadmap does not assign individual subtopics to calendar days.',
  'Linear Algebra + Calculus': 'Work across the Linear Algebra and Calculus & Optimization checklists; split the syllabus into subtopics at your pace.',
  'Calculus + Python/DSA': 'Work across Calculus & Optimization and the Python/DSA checklist; the daily focus is a flexible prompt.',
  'Programming, DSA & Algorithms': 'Complete the Programming, Data Structures & Algorithms checklist, practice and PYQs.',
  'DBMS & Warehousing': 'Complete the Database Management & Warehousing checklist, practice and PYQs.',
  'Machine Learning (Supervised)': 'Focus on regression, classification, model selection and supervised learning topics from the syllabus checklist.',
  'Machine Learning (Neural + Unsupervised)': 'Focus on MLP/feed-forward networks, clustering methods and PCA from the syllabus checklist.',
  'Artificial Intelligence + Final revision': 'Complete AI search, logic and uncertainty topics alongside full-syllabus revision.',
}

function dailyTasks(date: string, focus: string, weekday: number): { tasks: DailyTaskPlan[]; generated: boolean } {
  const mockDay = date === '2027-02-02' || date === '2027-02-04'
  if (mockDay) return { generated: true, tasks: [
    { id: 'mock', title: 'Full GATE mock — 65 questions / 3 hours', category: 'Test', plannedMinutes: 180, generatedBreakdown: false, questionTarget: 65 },
    { id: 'analysis', title: 'Detailed mock analysis', category: 'Test Analysis', plannedMinutes: 60, generatedBreakdown: true },
  ] }
  if (weekday === 0 || weekday === 6) {
    if (weekday === 6) return { generated: true, tasks: [
      { id: 'concept', title: 'Concept completion and revision', category: 'Concept Learning', plannedMinutes: 120, generatedBreakdown: true },
      { id: 'practice', title: 'Topic practice and PYQs', category: 'PYQ', plannedMinutes: 75, generatedBreakdown: true },
      { id: 'test', title: 'Weekly timed test (GA + current subject)', category: 'Test', plannedMinutes: 75, generatedBreakdown: true },
      { id: 'analysis', title: 'Test analysis and backlog', category: 'Test Analysis', plannedMinutes: 60, generatedBreakdown: true },
    ] }
    return { generated: true, tasks: [
      { id: 'concept', title: 'Concept completion and revision', category: 'Concept Learning', plannedMinutes: 120, generatedBreakdown: true },
      { id: 'mixed', title: 'Mixed practice and PYQs', category: 'Practice', plannedMinutes: 90, generatedBreakdown: true },
      { id: 'backlog', title: 'Backlog completion', category: 'Backlog', plannedMinutes: 60, generatedBreakdown: true },
      { id: 'errors', title: 'Error-log re-solving and weekly review', category: 'Revision', plannedMinutes: 60, generatedBreakdown: true },
    ] }
  }
  const weekdayBlocks: [string, TaskCategory, number][] = [
    ['Concept learning', 'Concept Learning', 60], ['Topic practice', 'Practice', 40], ['PYQs / GATE-style questions', 'PYQ', 25],
    ['General Aptitude', 'General Aptitude', 15], ['Revision and error notebook', 'Revision', 10],
  ]
  if (date === '2027-02-05') return { generated: false, tasks: [
    { id: 'light-revision', title: 'Light revision: formulas, mistakes and confidence', category: 'Revision', plannedMinutes: 150, generatedBreakdown: false },
  ] }
  return { generated: false, tasks: weekdayBlocks.map(([title, category, plannedMinutes]) => ({ id: String(category), title, category, plannedMinutes, generatedBreakdown: false })) }
}

const dateToWeek = (date: string) => weekRows.findIndex(([start, end]) => date >= start && date <= end) + 1

const dailyByWeek = weekRows.map(([start, end, subject]) => {
  const days: RoadmapDay[] = []
  const count = differenceInCalendarDays(parseISO(end), parseISO(start)) + 1
  for (let offset = 0; offset < count; offset += 1) {
    const date = format(addDays(parseISO(start), offset), 'yyyy-MM-dd')
    const weekday = parseISO(date).getDay()
    const focus = finalFocus[date] ?? weekdayFocus[weekday]
    const { tasks, generated } = dailyTasks(date, focus, weekday)
    days.push({ date, subject, focus, tasks, plannedMinutes: tasks.reduce((sum, task) => sum + task.plannedMinutes, 0), generatedBreakdown: generated })
  }
  return days
})

export const roadmap: RoadmapWeek[] = weekRows.map(([startDate, endDate, subject, topic, testQuestionTarget], index) => {
  const dailyPlan = dailyByWeek[index].map((day) => ({
    ...day,
    tasks: day.tasks.map((task) => task.category === 'Test' && task.questionTarget === undefined
      ? { ...task, questionTarget: testQuestionTarget + 10 }
      : task),
  }))
  const plannedMinutes = dailyPlan.reduce((sum, day) => sum + day.plannedMinutes, 0)
  const test = `10 General Aptitude + ${testQuestionTarget} topic questions; timed MCQ/MSQ/NAT mix. Adjust question count for topic size.`
  return {
    id: `week-${index + 1}`,
    weekNumber: index + 1,
    startDate,
    endDate,
    title: `Week ${index + 1}`,
    subject,
    topic,
    topicDetails: exactTopicNotes[subject],
    dailyPlan,
    plannedHours: Math.round((plannedMinutes / 60) * 10) / 10,
    testDetails: index === 9 ? `${test} Final-days exception: full mocks on Feb 2 and Feb 4 (3 hours each) with analysis; Feb 5 is light revision. The source schedule ends Feb 5.` : `${test} Saturday timed test; Sunday review and catch-up.`,
    testQuestionTarget,
  }
})

export const testProgression = roadmap.map((week) => ({
  weekId: week.id,
  label: `Week ${week.weekNumber}`,
  questions: week.testQuestionTarget,
  date: week.weekNumber === 10 ? 'Final days: Feb 2–5' : week.dailyPlan.find((day) => parseISO(day.date).getDay() === 6)?.date,
}))

export const allRoadmapDays = roadmap.flatMap((week) => week.dailyPlan)

export const weekForDate = (date: string) => {
  const found = roadmap.find((week) => date >= week.startDate && date <= week.endDate)
  return found ?? roadmap[0]
}

export const weekNumberForDate = (date: string) => dateToWeek(date) || 1
