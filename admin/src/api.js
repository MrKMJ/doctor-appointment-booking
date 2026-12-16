import { createClient, DEMO } from '../../shared/client.js'

export { DEMO }
// The stored session is { token, role } where role is 'admin' or 'doctor'.
export const api = createClient('medibook-staff')
export const SITE_URL = import.meta.env.VITE_SITE_URL || (DEMO ? '../' : 'http://localhost:5173')
