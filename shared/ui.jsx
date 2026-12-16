import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from 'react'

// ---------- formatting ----------
export const money = (n) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: n % 1 ? 2 : 0 }).format(n)
export const formatDate = (iso, opts = { weekday: 'short', day: 'numeric', month: 'short' }) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', ...opts })
export const formatTime = (t) => {
  const [h, m] = t.split(':').map(Number)
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`
}
export const age = (dob) => (dob ? Math.floor((Date.now() - Date.parse(dob)) / 31_557_600_000) : null)

// ---------- hooks ----------
export function useSession(client) {
  return useSyncExternalStore(client.subscribe, () => client.session)
}

/** Loads data on mount and whenever `deps` change; ignores answers that arrive too late. */
export function useLoad(fn, deps = []) {
  const [state, setState] = useState({ data: null, error: null })
  const run = useRef(0)
  const reload = useCallback(async () => {
    const mine = ++run.current
    try {
      const data = await fn()
      if (mine === run.current) setState({ data, error: null })
    } catch (error) {
      if (mine === run.current) setState((s) => ({ ...s, error }))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  useEffect(() => { setState({ data: null, error: null }); reload(); return () => { run.current++ } }, [reload])
  return { ...state, reload }
}

/** Wraps an async action: blocks double clicks and reports failures as a toast. */
export function useAction() {
  const [busy, setBusy] = useState(false)
  const act = async (fn, done) => {
    if (busy) return
    setBusy(true)
    try {
      await fn()
      if (done) toast(done)
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }
  return [act, busy]
}

// ---------- toasts ----------
let push = () => {}
export const toast = (message, kind = 'ok') => push({ message, kind, id: Math.random() })

export function Toasts() {
  const [items, setItems] = useState([])
  useEffect(() => {
    push = (t) => {
      setItems((l) => [...l.slice(-2), t])
      setTimeout(() => setItems((l) => l.filter((x) => x.id !== t.id)), 4500)
    }
    return () => { push = () => {} }
  }, [])
  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-center gap-2">
      {items.map((t) => (
        <p key={t.id} className={`rounded-lg px-4 py-3 text-sm font-medium text-white shadow-lg ${t.kind === 'error' ? 'bg-danger' : 'bg-pine'}`}>
          {t.message}
        </p>
      ))}
    </div>
  )
}

// ---------- pieces ----------
export function Field({ label, as: Tag = 'input', hint, className = '', ...props }) {
  const id = useId()
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">{label}</label>
      <Tag id={id} className="input" aria-describedby={hint ? `${id}-hint` : undefined} {...props} />
      {hint && <p id={`${id}-hint`} className="mt-1 text-sm text-muted">{hint}</p>}
    </div>
  )
}

export function Loading({ error, retry }) {
  if (!error) return <p className="py-16 text-center text-muted">Loading…</p>
  return (
    <div className="py-16 text-center">
      <p className="mb-4">{error.message}</p>
      <button className="btn-quiet" onClick={retry}>Try again</button>
    </div>
  )
}

export function Status({ a }) {
  const [label, tone] = a.refundDue ? ['Cancelled, refund due', 'bg-danger/10 text-danger']
    : a.cancelled ? ['Cancelled', 'bg-line/60 text-muted']
    : a.completed ? ['Completed', 'bg-mint text-leaf']
    : a.paid ? ['Paid', 'bg-mint text-leaf']
    : ['Booked', 'bg-sun/25 text-ink']
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${tone}`}>{label}</span>
}

const SKIN = ['#f2cfb3', '#e0ac86', '#c68a5f', '#9a623d', '#6f4428']
const HAIR = ['#2a211d', '#4b3023', '#7a4a2a', '#1d1d24', '#8d8a88']
const BACK = ['#cfe6dc', '#f7dfa8', '#d5e0f0', '#f0d6cd', '#dcd9ee']

/** A photo when there is one, otherwise a small drawn portrait that is always the same for a name. */
export function Avatar({ person, coat = false, className = '' }) {
  if (person.image) return <img src={person.image} alt="" className={`object-cover ${className}`} />
  let h = 7
  for (const c of person.name) h = (h * 31 + c.charCodeAt(0)) >>> 0
  const skin = SKIN[h % 5], hair = HAIR[(h >>> 3) % 5], back = BACK[(h >>> 6) % 5], long = (h >>> 9) % 2 === 0
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMax slice" aria-hidden="true" className={className} style={{ background: back }}>
      {long && <path d="M28 44c0-17 9-27 22-27s22 10 22 27v25H28z" fill={hair} />}
      <path d="M12 102c1-20 14-29 38-29s37 9 38 29z" fill={coat ? '#fff' : '#1f7a64'} />
      {coat && <path d="M40 73l10 14 10-14-3 29H43z" fill="#8fc3b3" />}
      <path d="M42 58h16v15c0 5-3.5 9-8 9s-8-4-8-9z" fill={skin} />
      <path d="M42 63c5 4 11 4 16 0v5c-5 4-11 4-16 0z" fill="#000" opacity=".1" />
      <ellipse cx="50" cy="46" rx="16" ry="19" fill={skin} />
      <path d="M33 45c-1-17 6-25 17-25s18 8 17 25c-3-6-5-10-8-12-7 3-16 3-21 1-2 2-4 6-5 11z" fill={hair} />
      <circle cx="44" cy="47" r="1.6" fill="#222" /><circle cx="56" cy="47" r="1.6" fill="#222" />
      <path d="M45 55c3 2.5 7 2.5 10 0" stroke="#222" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity=".7" />
      {coat && <path d="M32 77c-1 9 1 13 5 15m31-15c1 7 0 10-2 13" stroke="#33524b" strokeWidth="2" fill="none" strokeLinecap="round" />}
    </svg>
  )
}

/** Shrinks a chosen photo to a 400px square JPEG before it is sent. */
export async function photoToDataUrl(file) {
  let bitmap
  try { bitmap = await createImageBitmap(file) } catch { throw new Error('That file is not an image this browser can read') }
  const side = Math.min(bitmap.width, bitmap.height), size = Math.min(400, side)
  const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size })
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, size, size)
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size)
  return canvas.toDataURL('image/jpeg', 0.85)
}

export function PhotoPicker({ person, onChange, coat }) {
  const pick = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    try { onChange(await photoToDataUrl(file)) } catch (err) { toast(err.message, 'error') }
  }
  return (
    <div className="flex items-center gap-4">
      <Avatar person={person} coat={coat} className="size-24 rounded-xl" />
      <div className="flex flex-wrap gap-2">
        <label className="btn-quiet cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-leaf">
          Choose photo<input type="file" accept="image/*" className="sr-only" onChange={pick} />
        </label>
        {person.image && <button type="button" className="btn-quiet" onClick={() => onChange('')}>Remove</button>}
      </div>
    </div>
  )
}

export function Logo({ suffix }) {
  return (
    <span className="flex items-center gap-2 font-display text-xl font-bold tracking-tight">
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden="true">
        <rect width="32" height="32" rx="9" fill="#1f7a64" /><path d="M13.5 8h5v5.500H24v5h-5.500V24h-5v-5.500H8v-5h5.500z" fill="#fff" />
      </svg>
      MediBook{suffix && <span className="font-body text-sm font-medium text-muted">{suffix}</span>}
    </span>
  )
}
