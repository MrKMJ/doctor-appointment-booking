import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { Doctor, Appointment } from '../models.js'
import { requireRole, signToken } from '../auth.js'
import { cancelByClinic, closeAppointment, findAppointment } from '../appointments.js'
import { assertOpen, fail, summarize, validate } from '../../../shared/rules.js'

const router = Router()

router.post('/login', async (req, res) => {
  const { email, password } = validate.login(req.body)
  const doctor = await Doctor.findOne({ email }).select('+password')
  if (!doctor || !(await bcrypt.compare(password, doctor.password))) fail(401, 'Email or password is incorrect')
  res.json({ token: signToken('doctor', doctor._id) })
})

router.use(requireRole('doctor'))
const mine = (req) => Appointment.find({ docId: req.accountId }).sort({ createdAt: -1 })

router.get('/dashboard', async (req, res) => res.json(summarize(await mine(req))))
router.get('/appointments', async (req, res) => res.json(await mine(req)))

router.post('/appointments/:id/complete', async (req, res) => {
  const a = await findAppointment(req.params.id, { docId: req.accountId })
  assertOpen(a)
  res.json(await closeAppointment(a, { completed: true }))
})
router.post('/appointments/:id/cancel', async (req, res) => {
  res.json(await cancelByClinic(req.params.id, { docId: req.accountId }))
})

router.get('/profile', async (req, res) => {
  res.json((await Doctor.findById(req.accountId)) ?? fail(401, 'Please sign in'))
})
router.put('/profile', async (req, res) => {
  const change = validate.doctorProfile(req.body)
  const doctor = await Doctor.findByIdAndUpdate(req.accountId, change, { returnDocument: 'after' })
  res.json(doctor ?? fail(401, 'Please sign in'))
})

export default router
