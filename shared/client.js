export const DEMO = import.meta.env.VITE_DEMO === 'true'
const BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000'

/** Small API client that keeps one signed-in session under `storageKey`. */
export function createClient(storageKey) {
  const listeners = new Set()
  let session = null
  try { session = JSON.parse(localStorage.getItem(storageKey)) } catch { /* unreadable: signed out */ }

  const client = {
    get session() { return session },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) },
    setSession(next) {
      session = next
      if (next) localStorage.setItem(storageKey, JSON.stringify(next))
      else localStorage.removeItem(storageKey)
      listeners.forEach((fn) => fn())
    },
    async request(method, path, body) {
      try {
        if (DEMO) {
          const { demoRequest } = await import('./demo-api.js')
          return await demoRequest(method, path, body, session?.token)
        }
        return await send(method, path, body, session?.token)
      } catch (e) {
        if (e.status === 401 && session) client.setSession(null) // expired
        throw e
      }
    },
  }
  for (const m of ['get', 'post', 'put']) client[m] = (path, body) => client.request(m.toUpperCase(), path, body)
  return client
}

async function send(method, path, body, token) {
  let res
  try {
    res = await fetch(`${BASE}/api${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new Error('Cannot reach the server. Check your connection and try again')
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw Object.assign(new Error(data.message || 'Something went wrong'), { status: res.status })
  return data
}
