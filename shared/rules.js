// Business rules used by BOTH the Express backend and the in-browser demo API,
// so the two can never drift apart.

export const SPECIALITIES = [
  'General physician',
  'Gynecologist',
  'Dermatologist',
  'Pediatrician',
  'Neurologist',
  'Gastroenterologist',
]

// Slots are wall-clock times at the clinic, whatever timezone the visitor is in.
export const CLINIC_TIMEZONE = 'Asia/Karachi'
export const BOOKING_DAYS = 7
const OPENS = 10 * 60
const CLOSES = 21 * 60
const SLOT_MINUTES = 30

const pad = (n) => String(n).padStart(2, '0')

export function clinicNow(now = new Date()) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: CLINIC_TIMEZONE,
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(now).map((x) => [x.type, x.value]),
  )
  return { date: `${p.year}-${p.month}-${p.day}`, minutes: +p.hour * 60 + +p.minute }
}

export function addDays(isoDate, n) {
  const d = new Date(`${isoDate}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

export function bookingDates(now) {
  const { date } = clinicNow(now)
  return Array.from({ length: BOOKING_DAYS }, (_, i) => addDays(date, i))
}

export function slotTimes(date, now) {
  const today = clinicNow(now)
  const out = []
  for (let m = OPENS; m < CLOSES; m += SLOT_MINUTES) {
    if (date === today.date && m <= today.minutes) continue
    out.push(`${pad(Math.floor(m / 60))}:${pad(m % 60)}`)
  }
  return out
}

export const isBookable = (date, time, now) =>
  bookingDates(now).includes(date) && slotTimes(date, now).includes(time)

// ---------- validation ----------
export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}
export const fail = (status, message) => { throw new ApiError(status, message) }

function text(value, label, { max = 120, optional = false } = {}) {
  if (value === undefined || value === null || value === '') {
    if (optional) return ''
    fail(400, `${label} is required`)
  }
  // Rejecting non-strings also blocks query-operator injection such as {"$ne": null}.
  if (typeof value !== 'string') fail(400, `${label} must be text`)
  const t = value.trim()
  if (!t && !optional) fail(400, `${label} is required`)
  if (t.length > max) fail(400, `${label} is too long (${max} characters at most)`)
  return t
}

function email(value) {
  const e = text(value, 'Email').toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) fail(400, 'Enter a valid email address')
  return e
}

function password(value) {
  if (typeof value !== 'string' || value.length < 8) fail(400, 'Password needs at least 8 characters')
  if (value.length > 72) fail(400, 'Password is too long (72 characters at most)')
  return value
}

function image(value) {
  if (!value) return ''
  if (typeof value !== 'string' || !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value))
    fail(400, 'Photo must be a PNG, JPEG or WebP image')
  if (value.length > 400_000) fail(400, 'Photo is too large')
  return value
}

function fees(value) {
  const n = Number(value)
  if (value === '' || value === null || !Number.isFinite(n) || n < 1 || n > 10_000)
    fail(400, 'Fee must be between 1 and 10,000')
  return Math.round(n * 100) / 100
}

const address = (a) => ({
  line1: text(a?.line1, 'Address line 1', { optional: true }),
  line2: text(a?.line2, 'Address line 2', { optional: true }),
})

export const validate = {
  login: (b) => ({
    email: email(b?.email),
    password: typeof b?.password === 'string' && b.password ? b.password : fail(400, 'Password is required'),
  }),
  register: (b) => ({ name: text(b?.name, 'Name', { max: 60 }), email: email(b?.email), password: password(b?.password) }),
  profile: (b) => {
    const dob = text(b?.dob, 'Birthday', { optional: true })
    if (dob && (!/^\d{4}-\d{2}-\d{2}$/.test(dob) || Number.isNaN(Date.parse(dob)) || dob > clinicNow().date))
      fail(400, 'Enter a valid birthday')
    const gender = text(b?.gender, 'Gender', { optional: true })
    if (!['', 'Female', 'Male', 'Other'].includes(gender)) fail(400, 'Choose a listed gender option')
    return {
      name: text(b?.name, 'Name', { max: 60 }),
      phone: text(b?.phone, 'Phone', { max: 30, optional: true }),
      address: address(b?.address), gender, dob, image: image(b?.image),
    }
  },
  doctor: (b) => ({
    name: text(b?.name, 'Name', { max: 60 }),
    email: email(b?.email),
    password: password(b?.password),
    speciality: SPECIALITIES.includes(b?.speciality) ? b.speciality : fail(400, 'Choose a speciality'),
    degree: text(b?.degree, 'Degree', { max: 60 }),
    experience: text(b?.experience, 'Experience', { max: 30 }),
    about: text(b?.about, 'About', { max: 1000 }),
    fees: fees(b?.fees), address: address(b?.address), image: image(b?.image),
  }),
  doctorProfile: (b) => ({
    about: text(b?.about, 'About', { max: 1000 }),
    fees: fees(b?.fees), address: address(b?.address), available: b?.available === true,
  }),
  slot: (b) => {
    const s = { docId: text(b?.docId, 'Doctor'), slotDate: text(b?.slotDate, 'Date'), slotTime: text(b?.slotTime, 'Time') }
    if (!isBookable(s.slotDate, s.slotTime)) fail(400, 'That time is not open for booking')
    return s
  },
}

// ---------- appointment rules ----------
export function assertOpen(a) {
  if (a.cancelled) fail(409, 'This appointment is already cancelled')
  if (a.completed) fail(409, 'This appointment is already completed')
}
export function assertPatientCanCancel(a) {
  assertOpen(a)
  if (a.paid) fail(409, 'This appointment is paid. Contact the clinic to cancel it and arrange a refund')
}
export function assertPayable(a) {
  assertOpen(a)
  if (a.paid) fail(409, 'This appointment is already paid')
}

export const patientSnapshot = (u) => ({ name: u.name, image: u.image || '', dob: u.dob || '' })
export const doctorSnapshot = (d) => ({
  name: d.name, image: d.image || '', speciality: d.speciality,
  address: { line1: d.address?.line1 || '', line2: d.address?.line2 || '' },
})

/** `list` must be newest first. */
export const summarize = (list) => ({
  earnings: list.filter((a) => !a.cancelled && (a.paid || a.completed)).reduce((sum, a) => sum + a.amount, 0),
  appointments: list.length,
  patients: new Set(list.map((a) => String(a.userId))).size,
  latest: list.slice(0, 5),
})
