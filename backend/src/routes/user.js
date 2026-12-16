import { Router } from 'express'
import bcrypt from 'bcryptjs'
import Stripe from 'stripe'
import { User, Doctor, Appointment } from '../models.js'
import { requireRole, signToken } from '../auth.js'
import { assertId, closeAppointment, findAppointment } from '../appointments.js'
import {
  assertPatientCanCancel, assertPayable, doctorSnapshot, fail, patientSnapshot, validate,
} from '../../../shared/rules.js'

const router = Router()
const stripe = () =>
  process.env.STRIPE_SECRET_KEY
    ? new Stripe(process.env.STRIPE_SECRET_KEY)
    : fail(503, 'Online payment is not set up. Please pay at the clinic')

router.post('/register', async (req, res) => {
  const data = validate.register(req.body)
  if (await User.exists({ email: data.email })) fail(409, 'An account with this email already exists')
  const user = await User.create({ ...data, password: await bcrypt.hash(data.password, 10) })
  res.status(201).json({ token: signToken('patient', user._id) })
})

router.post('/login', async (req, res) => {
  const { email, password } = validate.login(req.body)
  const user = await User.findOne({ email }).select('+password')
  if (!user || !(await bcrypt.compare(password, user.password))) fail(401, 'Email or password is incorrect')
  res.json({ token: signToken('patient', user._id) })
})

router.use(requireRole('patient'))

router.get('/profile', async (req, res) => {
  res.json((await User.findById(req.accountId)) ?? fail(401, 'Please sign in'))
})

router.put('/profile', async (req, res) => {
  const user = await User.findByIdAndUpdate(req.accountId, validate.profile(req.body), { returnDocument: 'after' })
  res.json(user ?? fail(401, 'Please sign in'))
})

router.get('/appointments', async (req, res) => {
  res.json(await Appointment.find({ userId: req.accountId }).sort({ createdAt: -1 }))
})

router.post('/appointments', async (req, res) => {
  const { docId, slotDate, slotTime } = validate.slot(req.body)
  const [doctor, user] = await Promise.all([
    Doctor.findById(assertId(docId, 'Doctor')), User.findById(req.accountId),
  ])
  if (!user) fail(401, 'Please sign in')
  if (!doctor) fail(404, 'Doctor not found')
  if (!doctor.available) fail(409, 'This doctor is not taking bookings right now')
  try {
    const appointment = await Appointment.create({
      userId: user._id, docId: doctor._id, slotDate, slotTime, amount: doctor.fees,
      patient: patientSnapshot(user), doctor: doctorSnapshot(doctor),
    })
    res.status(201).json(appointment)
  } catch (e) {
    if (e.code === 11000) fail(409, 'That time has just been taken. Pick another one')
    throw e
  }
})

router.post('/appointments/:id/cancel', async (req, res) => {
  const a = await findAppointment(req.params.id, { userId: req.accountId })
  assertPatientCanCancel(a)
  res.json(await closeAppointment(a, { cancelled: true }, { paid: false }))
})

router.post('/appointments/:id/pay', async (req, res) => {
  const a = await findAppointment(req.params.id, { userId: req.accountId })
  assertPayable(a)
  const back = `${process.env.FRONTEND_URL}/#/verify?appointment=${a.id}`
  const session = await stripe().checkout.sessions.create({
    mode: 'payment',
    line_items: [{
      quantity: 1,
      price_data: {
        currency: process.env.CURRENCY || 'usd',
        unit_amount: Math.round(a.amount * 100),
        product_data: { name: `Appointment with ${a.doctor.name}` },
      },
    }],
    metadata: { appointmentId: a.id },
    success_url: `${back}&session={CHECKOUT_SESSION_ID}`,
    cancel_url: back,
  })
  res.json({ url: session.url })
})

// The result is read from Stripe, never trusted from the browser's URL.
router.post('/appointments/:id/verify', async (req, res) => {
  const a = await findAppointment(req.params.id, { userId: req.accountId })
  if (a.paid) return res.json(a)
  if (typeof req.body?.session !== 'string' || !req.body.session) fail(400, 'Payment was not completed')
  const session = await stripe().checkout.sessions.retrieve(req.body.session)
  if (session.metadata?.appointmentId !== a.id || session.payment_status !== 'paid')
    fail(402, 'Payment was not completed')
  a.paid = true
  a.refundDue = a.cancelled
  a.stripeSessionId = session.id
  res.json(await a.save())
})

export default router
