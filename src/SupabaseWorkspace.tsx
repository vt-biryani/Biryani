import { useEffect, useRef, useState, type ReactNode } from 'react'
import { supabase } from './lib/supabase'

const KEYS = ['mrk-menu', 'mrk-orders', 'mrk-tables', 'mrk-stock', 'mrk-recipes', 'mrk-expenses', 'mrk-suppliers', 'mrk-purchases'] as const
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
  const [alertsEnabled, setAlertsEnabled] = useState(false)
  const [alertMessage, setAlertMessage] = useState(() => typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted' ? 'Browser notifications are already allowed. Activate the order sound for this session.' : '')
  const alertAudioRef = useRef<AudioContext | null>(null)
  const enableAlerts = async () => {
    try {
      const AudioContextClass = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (AudioContextClass) { alertAudioRef.current = new AudioContextClass(); await alertAudioRef.current.resume() }
      let permission: NotificationPermission | 'unsupported' = 'unsupported'
      if ('Notification' in window) { permission = Notification.permission; if (permission === 'default') permission = await Notification.requestPermission() }
      setAlertsEnabled(true)
      setAlertMessage(permission === 'granted' ? 'Sound enabled for this session. Browser notifications are already allowed.' : permission === 'denied' ? 'Sound enabled for this session. Notifications are blocked; allow them in your browser site settings.' : 'Sound enabled for this session. Browser notifications are not available.')
    } catch { setAlertMessage('Could not enable alerts. Please check browser settings.') }
  }
  useEffect(() => {
    const client = supabase
    if (!client) { setMessage('Supabase is not configured.'); setReady(true); return }
    let active = true
    let remoteUpdate = false
    let saveTimer: number | undefined
    const playOrderAlert = () => {
      const alertAudio = alertAudioRef.current
      if (!alertAudio || alertAudio.state !== 'running') return
      const now = alertAudio.currentTime
      ;[0, 0.22, 0.44].forEach((offset, index) => {
        const oscillator = alertAudio!.createOscillator()
        const gain = alertAudio!.createGain()
        oscillator.type = 'sine'; oscillator.frequency.value = index === 1 ? 1046 : 880
        gain.gain.setValueAtTime(0.0001, now + offset)
        gain.gain.exponentialRampToValueAtTime(0.22, now + offset + 0.025)
        gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.18)
        oscillator.connect(gain); gain.connect(alertAudio!.destination)
        oscillator.start(now + offset); oscillator.stop(now + offset + 0.19)
      })
    }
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
        const previousOrders = Array.isArray(current['mrk-orders']) ? current['mrk-orders'] as Array<{ id?: string }> : []
        const incomingOrders = Array.isArray(incoming['mrk-orders']) ? incoming['mrk-orders'] as Array<{ id?: string; table?: string }> : []
        const knownIds = new Set(previousOrders.map(order => order.id))
        const newQrOrders = incomingOrders.filter(order => order.id?.startsWith('QR-') && !knownIds.has(order.id))
        if (newQrOrders.length) {
          playOrderAlert()
          if ('Notification' in window && Notification.permission === 'granted') {
            newQrOrders.forEach(order => new Notification('New order from ' + (order.table || 'your table'), {
              body: 'QR order ' + order.id + ' received. Open POS to view order details.',
              tag: order.id || 'mrk-qr-order', icon: '/favicon.ico'
            }))
          }
        }
        remoteUpdate = true
        applyWorkspace(incoming)
        remoteUpdate = false
        if (newQrOrders.length) {
          window.dispatchEvent(new CustomEvent('mrk-workspace-orders-updated', { detail: newQrOrders }))
        } else {
          window.location.reload()
        }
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
  return <><div style={{ padding: '7px 16px', background: alertsEnabled ? '#eaf8ef' : '#fff7e8', color: alertsEnabled ? '#176534' : '#80520b', fontSize: 13, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}><span>{alertMessage || (alertsEnabled ? 'Order alerts are active.' : 'Get an alert sound and browser notification when a QR order arrives.')}</span>{!alertsEnabled && <button onClick={() => { void enableAlerts() }} style={{ border: 0, borderRadius: 7, padding: '6px 11px', background: '#202b25', color: 'white', fontWeight: 700, cursor: 'pointer' }}>{'Notification' in window && Notification.permission === 'granted' ? 'Activate Order Sound' : 'Enable Order Alerts'}</button>}</div>{message && <div role="status" style={{ padding: '8px 16px', background: '#fff4e5', color: '#7a4b00', fontSize: 13 }}>{message}</div>}{children}</>
}
