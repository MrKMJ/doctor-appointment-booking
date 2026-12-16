import { Router } from 'express'
import { Doctor, Appointment } from '../models.js'
import { assertId } from '../appointments.js'
import { bookingDates } from '../../../shared/rules.js'

// Public: the doctor directory and which slots are taken (never by whom).
const router = Router()

router.get('/', async (_req, res) => {
  res.json(await Doctor.find().select('-email').sort({ createdAt: 1, _id: 1 }))
})
router.get('/:id/booked', async (req, res) => {
  const taken = await Appointment.find({
    docId: assertId(req.params.id, 'Doctor'), cancelled: false, slotDate: { $in: bookingDates() },
  })
  res.json(taken.map((a) => `${a.slotDate} ${a.slotTime}`))
})

export default router
