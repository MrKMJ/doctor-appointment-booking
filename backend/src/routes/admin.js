import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { createHash, timingSafeEqual } from 'node:crypto'
import { Doctor, Appointment } from '../models.js'
import { requireRole, signToken } from '../auth.js'
import { assertId, cancelByClinic } from '../appointments.js'
import { fail, summarize, validate } from '../../../shared/rules.js'

const router = Router()
const digest = (s) => createHash('sha256').update(s).digest()
const same = (a, b) => timingSafeEqual(digest(a), digest(b))

router.post('/login', (req, res) => {
  const { email, password } = validate.login(req.body)
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) fail(503, 'The admin account is not set up')
  if (!same(email, ADMIN_EMAIL.toLowerCase()) || !same(password, ADMIN_PASSWORD))
    fail(401, 'Email or password is incorrect')
  res.json({ token: signToken('admin', 'admin') })
})

router.use(requireRole('admin'))
const all = () => Appointment.find().sort({ createdAt: -1 })

router.get('/dashboard', async (_req, res) => {
  res.json({ ...summarize(await all()), doctors: await Doctor.countDocuments() })
})
router.get('/appointments', async (_req, res) => res.json(await all()))
router.post('/appointments/:id/cancel', async (req, res) => res.json(await cancelByClinic(req.params.id)))

router.get('/doctors', async (_req, res) => res.json(await Doctor.find().sort({ createdAt: 1, _id: 1 })))
router.post('/doctors', async (req, res) => {
  const data = validate.doctor(req.body)
  if (await Doctor.exists({ email: data.email })) fail(409, 'An account with this email already exists')
  res.status(201).json(await Doctor.create({ ...data, password: await bcrypt.hash(data.password, 10) }))
})
router.put('/doctors/:id/availability', async (req, res) => {
  const doctor = await Doctor.findByIdAndUpdate(
    assertId(req.params.id, 'Doctor'), { available: req.body?.available === true }, { returnDocument: 'after' },
  )
  res.json(doctor ?? fail(404, 'Doctor not found'))
})

export default router
