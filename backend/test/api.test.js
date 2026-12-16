import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import mongoose from 'mongoose'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { addDays, bookingDates, clinicNow, slotTimes } from '../../shared/rules.js'
import { DEMO_PASSWORD, DEMO_PATIENT } from '../../shared/seed.js'

Object.assign(process.env, {
  JWT_SECRET: 'test-only', ADMIN_EMAIL: 'admin@demo.test', ADMIN_PASSWORD: DEMO_PASSWORD,
  FRONTEND_URL: 'http://localhost:5173', ADMIN_URL: 'http://localhost:5174', STRIPE_SECRET_KEY: '',
})
const { createApp } = await import('../src/app.js')
const { seed } = await import('../src/seed-data.js')
const { Appointment } = await import('../src/models.js')

let mongo, server, base, patient, doctor, admin, doctors
const tomorrow = bookingDates()[1]

async function call(method, path, body, token) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  })
  return { status: res.status, body: await res.json() }
}
const login = async (role, email) =>
  (await call('POST', `/api/${role}/login`, { email, password: DEMO_PASSWORD })).body.token
const book = (slotTime, token = patient, docId = doctors[0].id) =>
  call('POST', '/api/user/appointments', { docId, slotDate: tomorrow, slotTime }, token)

before(async () => {
  mongo = await MongoMemoryServer.create()
  await mongoose.connect(mongo.getUri())
  await seed()
  server = createApp({ loginLimit: 1000 }).listen(0)
  await new Promise((r) => server.once('listening', r))
  base = `http://127.0.0.1:${server.address().port}`
  doctors = (await call('GET', '/api/doctors')).body
  patient = await login('user', DEMO_PATIENT.email)
  doctor = await login('doctor', 'amara@demo.test')
  admin = await login('admin', 'admin@demo.test')
})
after(async () => {
  server?.close()
  await mongoose.disconnect()
  await mongo?.stop()
})

test('slots: past times today are hidden', () => {
  const noon = new Date('2030-01-01T07:00:00Z') // 12:00 at the clinic
  assert.equal(clinicNow(noon).date, '2030-01-01')
  assert.equal(slotTimes('2030-01-01', noon)[0], '12:30')
  assert.equal(slotTimes('2030-01-02', noon)[0], '10:00')
  assert.equal(slotTimes('2030-01-02', noon).at(-1), '20:30')
  assert.equal(addDays('2030-12-31', 1), '2031-01-01')
})

test('public doctor list hides emails and passwords', () => {
  assert.equal(doctors.length, 12)
  for (const d of doctors) assert.ok(!('password' in d) && !('email' in d))
})

test('registration validates, hashes and refuses duplicates', async () => {
  const good = { name: 'New Person', email: 'New@demo.test', password: 'longenough' }
  assert.equal((await call('POST', '/api/user/register', { ...good, password: 'short' })).status, 400)
  const made = await call('POST', '/api/user/register', good)
  assert.equal(made.status, 201)
  assert.equal((await call('POST', '/api/user/register', good)).status, 409)
  const me = (await call('GET', '/api/user/profile', null, made.body.token)).body
  assert.equal(me.email, 'new@demo.test')
  assert.ok(!('password' in me))
})

test('bad sign-ins fail, including operator injection', async () => {
  assert.equal((await call('POST', '/api/user/login', { email: DEMO_PATIENT.email, password: 'wrongwrong' })).status, 401)
  assert.equal((await call('POST', '/api/user/login', { email: { $ne: null }, password: 'x' })).status, 400)
  assert.equal((await call('POST', '/api/admin/login', { email: 'admin@demo.test', password: 'nope' })).status, 401)
})

test('each role is kept out of the others', async () => {
  assert.equal((await call('GET', '/api/admin/dashboard')).status, 401)
  assert.equal((await call('GET', '/api/admin/dashboard', null, patient)).status, 403)
  assert.equal((await call('GET', '/api/admin/dashboard', null, doctor)).status, 403)
  assert.equal((await call('GET', '/api/doctor/dashboard', null, patient)).status, 403)
  assert.equal((await call('GET', '/api/user/profile', null, admin)).status, 403)
})

test('simultaneous bookings of one slot: exactly one wins', async () => {
  const results = await Promise.all(Array.from({ length: 8 }, () => book('10:00')))
  assert.equal(results.filter((r) => r.status === 201).length, 1)
  assert.equal(results.filter((r) => r.status === 409).length, 7)
  const booked = (await call('GET', `/api/doctors/${doctors[0].id}/booked`)).body
  assert.ok(booked.includes(`${tomorrow} 10:00`))
})

test('invalid slots and unavailable doctors are refused', async () => {
  assert.equal((await book('10:10')).status, 400)
  assert.equal((await book('21:00')).status, 400)
  const past = { docId: doctors[0].id, slotDate: addDays(tomorrow, -2), slotTime: '12:00' }
  assert.equal((await call('POST', '/api/user/appointments', past, patient)).status, 400)
  assert.equal((await book('10:00', patient, doctors[9].id)).status, 409)
  assert.equal((await book('10:00', patient, 'nonsense')).status, 404)
})

test('cancelling frees the slot; strangers cannot cancel', async () => {
  const { body: a } = await book('11:00')
  const other = (await call('POST', '/api/user/register', { name: 'Other', email: 'other@demo.test', password: 'longenough' })).body.token
  assert.equal((await call('POST', `/api/user/appointments/${a.id}/cancel`, {}, other)).status, 404)
  assert.equal((await call('POST', `/api/user/appointments/${a.id}/cancel`, {}, patient)).status, 200)
  assert.equal((await call('POST', `/api/user/appointments/${a.id}/cancel`, {}, patient)).status, 409)
  assert.equal((await book('11:00', other)).status, 201)
})

test('paid visits: patient cannot self-cancel, clinic cancel flags a refund', async () => {
  const { body: a } = await book('13:00')
  assert.equal((await call('POST', `/api/user/appointments/${a.id}/pay`, {}, patient)).status, 503)
  assert.equal((await call('POST', `/api/user/appointments/${a.id}/verify`, {}, patient)).status, 400)
  await Appointment.updateOne({ _id: a.id }, { paid: true })
  assert.equal((await call('POST', `/api/user/appointments/${a.id}/cancel`, {}, patient)).status, 409)
  const cancelled = await call('POST', `/api/admin/appointments/${a.id}/cancel`, {}, admin)
  assert.equal(cancelled.status, 200)
  assert.equal(cancelled.body.refundDue, true)
})

test('doctor completes own appointments only, and earnings follow', async () => {
  const before = (await call('GET', '/api/doctor/dashboard', null, doctor)).body
  const { body: mine } = await book('14:00')
  const { body: theirs } = await book('14:00', patient, doctors[1].id)
  assert.equal((await call('POST', `/api/doctor/appointments/${theirs.id}/complete`, {}, doctor)).status, 404)
  assert.equal((await call('POST', `/api/doctor/appointments/${mine.id}/complete`, {}, doctor)).status, 200)
  assert.equal((await call('POST', `/api/doctor/appointments/${mine.id}/cancel`, {}, doctor)).status, 409)
  const now = (await call('GET', '/api/doctor/dashboard', null, doctor)).body
  assert.equal(now.earnings, before.earnings + doctors[0].fees)
})

test('profiles and availability', async () => {
  const me = (await call('GET', '/api/user/profile', null, patient)).body
  const saved = await call('PUT', '/api/user/profile', { ...me, name: 'Sam R', email: 'hijack@demo.test' }, patient)
  assert.equal(saved.body.name, 'Sam R')
  assert.equal(saved.body.email, DEMO_PATIENT.email)
  assert.equal((await call('PUT', '/api/user/profile', { ...me, image: 'https://x.test/a.png' }, patient)).status, 400)
  const p = await call('PUT', '/api/doctor/profile', { about: 'Hi', fees: 44, address: {}, available: false }, doctor)
  assert.equal(p.body.fees, 44)
  assert.equal((await book('16:00')).status, 409)
  await call('PUT', `/api/admin/doctors/${doctors[0].id}/availability`, { available: true }, admin)
  assert.equal((await book('16:00')).status, 201)
})

test('admin adds a doctor who can then sign in', async () => {
  const d = {
    name: 'Dr. New', email: 'newdoc@demo.test', password: DEMO_PASSWORD, speciality: 'Neurologist',
    degree: 'MD', experience: '3 years', about: 'Hello', fees: '50', address: { line1: 'Room 1' },
  }
  assert.equal((await call('POST', '/api/admin/doctors', d, patient)).status, 403)
  assert.equal((await call('POST', '/api/admin/doctors', { ...d, speciality: 'Wizard' }, admin)).status, 400)
  const made = await call('POST', '/api/admin/doctors', d, admin)
  assert.equal(made.status, 201)
  assert.ok(!('password' in made.body))
  assert.equal((await call('POST', '/api/admin/doctors', d, admin)).status, 409)
  assert.ok(await login('doctor', d.email))
})
