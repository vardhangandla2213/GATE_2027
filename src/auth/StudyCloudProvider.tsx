import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Outlet } from 'react-router-dom'
import { AlertTriangle, CheckCircle2, Cloud, Database, LogOut, RefreshCw } from 'lucide-react'
import { Button, Card } from '../components/common/UI'
import { useAuth } from './AuthContext'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { hasMeaningfulStudyData, parseStudySnapshot, toStudySnapshot, type StudySnapshot } from '../lib/studySnapshot'
import { useStudyStore } from '../store/useStudyStore'

type SyncStatus = 'loading' | 'migration' | 'saved' | 'saving' | 'error'
type Phase = 'loading' | 'migration' | 'ready' | 'error'

interface StudyCloudContextValue {
  status: SyncStatus
  error: string | null
  retrySync: () => Promise<void>
  flushBeforeSignOut: () => Promise<boolean>
  resumeSync: () => void
}

const StudyCloudContext = createContext<StudyCloudContextValue | null>(null)

const errorMessage = (error: unknown) => error instanceof Error ? error.message : String(error)

async function saveSnapshot(userId: string, snapshot: StudySnapshot) {
  if (!supabase) throw new Error('Cloud database is not configured.')
  const { error } = await supabase.from('user_study_data').upsert({
    user_id: userId,
    data: snapshot,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'user_id' })
  if (error) throw error
}

export function StudyCloudProvider({ children }: { children?: ReactNode }) {
  const { user, signOut } = useAuth()
  const userId = user?.id ?? ''
  const [phase, setPhase] = useState<Phase>('loading')
  const [status, setStatus] = useState<SyncStatus>('loading')
  const [error, setError] = useState<string | null>(null)
  const [candidate, setCandidate] = useState<StudySnapshot | null>(null)
  const [reloadVersion, setReloadVersion] = useState(0)
  const flushRef = useRef<() => Promise<boolean>>(async () => true)
  const pausedRef = useRef(false)

  useEffect(() => {
    let active = true
    const load = async () => {
      setPhase('loading')
      setStatus('loading')
      setError(null)
      setCandidate(null)
      if (!supabase || !userId) {
        setError('Authentication is not configured. Add the Supabase project values and try again.')
        setPhase('error')
        setStatus('error')
        return
      }
      try {
        await useStudyStore.persist.rehydrate()
        const { data: row, error: readError } = await supabase.from('user_study_data')
          .select('data')
          .eq('user_id', userId)
          .maybeSingle()
        if (readError) throw readError
        if (!active) return
        if (row) {
          const saved = parseStudySnapshot(row.data)
          if (!saved) throw new Error('Your cloud study data has an unsupported or invalid format. Contact the app owner before resetting it.')
          useStudyStore.getState().importState(saved)
          setPhase('ready')
          setStatus('saved')
          return
        }
        const local = toStudySnapshot(useStudyStore.getState())
        if (hasMeaningfulStudyData(local)) {
          setCandidate(local)
          setPhase('migration')
          setStatus('migration')
          return
        }
        useStudyStore.getState().resetProgress()
        const displayName = user?.user_metadata?.name
        if (typeof displayName === 'string' && displayName.trim()) useStudyStore.getState().setName(displayName.trim())
        await saveSnapshot(userId, toStudySnapshot(useStudyStore.getState()))
        if (!active) return
        setPhase('ready')
        setStatus('saved')
      } catch (loadError) {
        if (!active) return
        setError(errorMessage(loadError))
        setPhase('error')
        setStatus('error')
      }
    }
    void load()
    return () => { active = false }
  }, [reloadVersion, userId])

  useEffect(() => {
    if (phase !== 'ready' || !userId || !supabase) return
    let disposed = false
    let timeout: ReturnType<typeof setTimeout> | undefined
    let pending: StudySnapshot | null = null
    let queue: Promise<boolean> = Promise.resolve(true)
    pausedRef.current = false

    const flush = () => {
      if (timeout) { clearTimeout(timeout); timeout = undefined }
      if (!pending) return queue
      const payload = pending
      pending = null
      setStatus('saving')
      queue = queue.then(async () => {
        try {
          await saveSnapshot(userId, payload)
          if (!disposed) { setStatus('saved'); setError(null) }
          return true
        } catch (saveError) {
          pending = payload
          if (!disposed) { setStatus('error'); setError(errorMessage(saveError)) }
          return false
        }
      })
      return queue
    }

    const unsubscribe = useStudyStore.subscribe((state, previous) => {
      if (pausedRef.current) return
      const nextSnapshot = toStudySnapshot(state)
      if (JSON.stringify(nextSnapshot) === JSON.stringify(toStudySnapshot(previous))) return
      pending = nextSnapshot
      setStatus('saving')
      if (timeout) clearTimeout(timeout)
      timeout = setTimeout(() => { void flush() }, 700)
    })
    flushRef.current = flush
    return () => {
      disposed = true
      if (timeout) clearTimeout(timeout)
      unsubscribe()
      if (flushRef.current === flush) flushRef.current = async () => true
    }
  }, [phase, userId])

  const finishInitialSetup = useCallback(async (useLocalData: boolean) => {
    if (!userId) return
    setPhase('loading')
    setStatus('saving')
    setError(null)
    try {
      if (useLocalData && candidate) {
        useStudyStore.getState().importState(candidate)
      } else {
        useStudyStore.getState().resetProgress()
        const displayName = user?.user_metadata?.name
        if (typeof displayName === 'string' && displayName.trim()) useStudyStore.getState().setName(displayName.trim())
      }
      await saveSnapshot(userId, toStudySnapshot(useStudyStore.getState()))
      setCandidate(null)
      setPhase('ready')
      setStatus('saved')
    } catch (setupError) {
      setError(errorMessage(setupError))
      setPhase('error')
      setStatus('error')
    }
  }, [candidate, user?.user_metadata?.name, userId])

  const retrySync = useCallback(async () => {
    if (phase !== 'ready' || !userId) { setReloadVersion((version) => version + 1); return }
    const success = await flushRef.current()
    if (success) return
    // A failed queued write remains pending and can be retried by the next flush.
  }, [phase, userId])

  const flushBeforeSignOut = useCallback(async () => {
    if (phase !== 'ready') return true
    const success = await flushRef.current()
    if (success) pausedRef.current = true
    return success
  }, [phase])

  const resumeSync = useCallback(() => { pausedRef.current = false }, [])

  const value = useMemo(() => ({ status, error, retrySync, flushBeforeSignOut, resumeSync }), [status, error, retrySync, flushBeforeSignOut, resumeSync])

  if (phase === 'loading') return <CloudGate icon={<Cloud size={21} />} title="Loading your study space" description="Signing in and syncing your personal roadmap…" />
  if (phase === 'migration' && candidate) {
    const completed = candidate.tasks.filter((task) => task.completed).length
    return <CloudGate icon={<Database size={21} />} title="Choose your starting data" description="This browser already has study records, but your new account has no cloud data yet.">
      <p className="cloud-migration-summary">{completed} completed tasks · {candidate.sessions.length} sessions · {candidate.tests.length} tests · {candidate.errors.length} errors</p>
      <div className="cloud-migration-warning"><AlertTriangle size={15} /><span>Only import this browser’s records if they belong to you. Importing copies them into this account.</span></div>
      <div className="cloud-gate-actions"><Button onClick={() => void finishInitialSetup(true)}>Import this progress</Button><Button variant="secondary" onClick={() => void finishInitialSetup(false)}>Start with a fresh plan</Button></div>
      <button className="auth-text-button cloud-signout" onClick={async () => { const signOutError = await signOut(); if (!signOutError) useStudyStore.getState().resetProgress() }}><LogOut size={14} />Sign out</button>
    </CloudGate>
  }
  if (phase === 'error') return <CloudGate icon={<AlertTriangle size={21} />} title="Could not load your cloud study data" description={error ?? 'Check your database setup and connection, then retry.'}>
    <div className="cloud-gate-actions"><Button onClick={() => setReloadVersion((version) => version + 1)}><RefreshCw size={14} />Retry</Button><Button variant="secondary" onClick={async () => { const signOutError = await signOut(); if (!signOutError) useStudyStore.getState().resetProgress() }}><LogOut size={14} />Sign out</Button></div>
  </CloudGate>

  return <StudyCloudContext.Provider value={value}>
    {children ?? <Outlet />}
  </StudyCloudContext.Provider>
}

function CloudGate({ icon, title, description, children }: { icon: ReactNode; title: string; description: string; children?: ReactNode }) {
  return <main className="cloud-gate"><Card className="cloud-gate-card"><div className="cloud-gate-icon">{icon}</div><span className="eyebrow">GATE DA 2027 · PERSONAL ACCOUNT</span><h1>{title}</h1><p>{description}</p>{children}</Card></main>
}

export function useStudyCloud() {
  const value = useContext(StudyCloudContext)
  if (!value) throw new Error('useStudyCloud must be used inside StudyCloudProvider')
  return value
}

