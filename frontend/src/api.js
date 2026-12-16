import { createClient, DEMO } from '../../shared/client.js'

export { DEMO }
export const api = createClient('medibook-patient')
export const STAFF_URL = import.meta.env.VITE_ADMIN_URL || (DEMO ? './admin/' : 'http://localhost:5174')
