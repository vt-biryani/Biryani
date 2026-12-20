import { useEffect, useState, type ReactNode } from 'react'
import { supabase } from './lib/supabase'

const KEYS = ['mrk-menu', 'mrk-orders', 'mrk-tables', 'mrk-stock', 'mrk-recipes'] as const
type WorkspaceState = Record<(typeof KEYS)[number], unknown>

function readWorkspace(): WorkspaceState {
  return Object.fromEntries(KEYS.map(key => {
    try { return [key, JSON.parse(localStorage.getItem(key) || 'null')] }
    catch { return [key, null] }
  })) as WorkspaceState
}

function applyWorkspace(state: Partial<WorkspaceState>) {
  for (const key of KEYS) {
    if (state[key] !== undefined && state[key] !== null) {
      localStorage.setItem(key, JSON.stringify(state[key]))
    }
  }
}

export default function SupabaseWorkspace({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [message, setMessage] = useState('')
  useEffect(() => {
    const client = supabase
    if (!client) { setMessage('Supabase is not configured.'); setReady(true); return }
    let active = true
    let remoteUpdate = false
    let saveTimer: number | undefined
    const storage = Storage.prototype
    const originalSetItem = storage.setItem

    const save = async () => {
      if (!active || remoteUpdate) return
      const userResult = await client.auth.getUser()
      if (!userResult.data.user) return
      const { error } = await client.from('pos_workspace_state').upsert({
        id: 1, state: readWorkspace(), updated_by: userResult.data.user.id,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'id' })
      if (error) setMessage('Cloud sync issue: ' + error.message)
      else setMessage('')
    }

    const initialise = async () => {
      const { data, error } = await client.from('pos_workspace_state')
        .select('state').eq('id', 1).maybeSingle()
      if (!active) return
      if (error) {
        setMessage('Supabase setup pending. Run supabase/pos_workspace_state.sql in Supabase SQL Editor.')
        setReady(true)
        return
      }
      if (data?.state && Object.keys(data.state).length) {
        remoteUpdate = true
        applyWorkspace(data.state as Partial<WorkspaceState>)
        remoteUpdate = false
      } else {
        await save()
      }
      if (active) setReady(true)
    }

    storage.setItem = function(key: string, value: string) {
      originalSetItem.call(this, key, value)
      if ((KEYS as readonly string[]).includes(key) && active && !remoteUpdate) {
        if (saveTimer) window.clearTimeout(saveTimer)
        saveTimer = window.setTimeout(() => { void save() }, 500)
      }
    }

    const channel = client.channel('mrk-pos-workspace')
      .on('postgres_changes', {
        event: '*', schema: 'public', table: 'pos_workspace_state', filter: 'id=eq.1',
      }, async payload => {
        const row = payload.new as { state?: Partial<WorkspaceState>; updated_by?: string } | null
        const incoming = row?.state
        if (!incoming || !active) return
        // Ignore this browser's own database echo; reloading on it can create a refresh loop.
        const { data: authData } = await client.auth.getUser()
        if (!active || row?.updated_by === authData.user?.id) return
        const current = readWorkspace()
        if (JSON.stringify(current) === JSON.stringify(incoming)) return
        remoteUpdate = true
        applyWorkspace(incoming)
        remoteUpdate = false
        window.location.reload()
      }).subscribe()

    void initialise()
    return () => {
      active = false
      if (saveTimer) window.clearTimeout(saveTimer)
      storage.setItem = originalSetItem
      void client.removeChannel(channel)
    }
  }, [])

  if (!ready) return <div className="auth-loading">Connecting MRK Biryani workspace…</div>
  return <>{message && <div role="status" style={{ padding: '8px 16px', background: '#fff4e5', color: '#7a4b00', fontSize: 13 }}>{message}</div>}{children}</>
}
