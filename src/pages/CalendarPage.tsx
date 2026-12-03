import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CalendarSideNote, RoadmapCalendar } from './RoadmapPage'

export default function CalendarPage() {
  return <div className="page-enter">
    <div className="page-heading-row"><div><span className="eyebrow">YOUR STUDY SCHEDULE</span><h2>Calendar</h2><p>See planned study, tests, review reminders and logged time by date.</p></div><Link to="/roadmap" className="button button-secondary">Open roadmap <ArrowUpRight size={14} /></Link></div>
    <div className="roadmap-calendar-wrap"><RoadmapCalendar /><CalendarSideNote /></div>
  </div>
}
