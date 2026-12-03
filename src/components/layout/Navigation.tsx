import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { Activity, Award, BrainCircuit, CalendarDays, CheckSquare, ChevronLeft, ChevronRight, CircleHelp, Clock3, Command, Database, LayoutDashboard, Menu, NotebookPen, Settings2, Sparkles, X } from 'lucide-react'
import { useStudyStore } from '../../store/useStudyStore'

export const navigation = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { label: 'Study Roadmap', to: '/roadmap', icon: Command },
  { label: 'Calendar', to: '/calendar', icon: CalendarDays },
  { label: "Today's Mission", to: '/today', icon: CheckSquare },
  { label: 'Syllabus Explorer', to: '/syllabus', icon: Database },
  { label: 'Focus Mode', to: '/focus', icon: Clock3 },
  { label: 'Tests & Analytics', to: '/analytics', icon: Activity },
  { label: 'Error Notebook', to: '/errors', icon: NotebookPen },
  { label: 'Achievements', to: '/achievements', icon: Award },
  { label: 'Settings', to: '/settings', icon: Settings2 },
]

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false)
  const profile = useStudyStore((state) => state.profile)
  return <aside className={`sidebar ${collapsed ? 'sidebar-collapsed' : ''}`}>
    <div className="brand-lockup"><div className="brand-mark"><BrainCircuit size={20} /></div><div className="brand-copy"><strong>MISSION<span>CONTROL</span></strong><small>GATE DA · 2027</small></div><button className="collapse-button" onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>{collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}</button></div>
    <div className="side-section-label">Workspace</div>
    <nav className="side-nav">{navigation.map(({ label, to, icon: Icon }) => <NavLink key={to} to={to} title={collapsed ? label : undefined} className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}><Icon size={18} strokeWidth={1.8} /><span>{label}</span>{to === '/today' && <i className="nav-live-dot" />}</NavLink>)}</nav>
    <div className="sidebar-bottom"><div className="side-divider" /><div className="sidebar-quote"><div className="quote-icon"><Sparkles size={14} /></div><p>One mission.<br /><b>Every day counts.</b></p></div><div className="profile-mini"><div className="avatar">{(profile.name || 'Scholar').trim().slice(0, 1).toUpperCase()}</div><div className="profile-label"><strong>{profile.name || 'Scholar'}</strong><small>GATE DA 2027</small></div><CircleHelp size={15} className="muted-icon" /></div></div>
  </aside>
}

export function MobileNavigation() {
  const [open, setOpen] = useState(false)
  const mobile = navigation.filter((item) => ['/dashboard', '/today', '/calendar', '/focus'].includes(item.to))
  return <><nav className="mobile-nav">{mobile.map(({ label, to, icon: Icon }) => <NavLink key={to} to={to} className={({ isActive }) => `mobile-nav-link ${isActive ? 'mobile-nav-active' : ''}`}><Icon size={19} /><span>{label === "Today's Mission" ? 'Today' : label}</span></NavLink>)}<button className={`mobile-nav-link ${open ? 'mobile-nav-active' : ''}`} onClick={() => setOpen(!open)}><Menu size={19} /><span>More</span></button></nav>
  {open && <div className="mobile-menu-overlay"><div className="mobile-menu-sheet"><div className="mobile-sheet-header"><div><span className="eyebrow">MISSION CONTROL</span><h3>Navigate</h3></div><button className="icon-button" onClick={() => setOpen(false)} aria-label="Close menu"><X size={18} /></button></div>{navigation.map(({ label, to, icon: Icon }) => <NavLink key={to} to={to} onClick={() => setOpen(false)} className={({ isActive }) => `mobile-menu-link ${isActive ? 'nav-link-active' : ''}`}><Icon size={18} /><span>{label}</span><ChevronRight size={15} className="menu-arrow" /></NavLink>)}</div></div>}</>}
