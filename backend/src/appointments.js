import mongoose from 'mongoose'
import { Appointment } from './models.js'
import { assertOpen, fail } from '../../shared/rules.js'

export const assertId = (id, label = 'Record') =>
  mongoose.isValidObjectId(id) ? id : fail(404, `${label} not found`)

export async function findAppointment(id, owner = {}) {
  const a = await Appointment.findOne({ _id: assertId(id, 'Appointment'), ...owner })
  return a ?? fail(404, 'Appointment not found')
}

/** Applies a change only if the appointment is still open, so two clicks cannot conflict. */
export async function closeAppointment(a, change, stillTrue = {}) {
  const updated = await Appointment.findOneAndUpdate(
    { _id: a._id, cancelled: false, completed: false, ...stillTrue }, change, { returnDocument: 'after' },
  )
  return updated ?? fail(409, 'This appointment has just changed. Refresh and try again')
}

/** Cancellation by the clinic (a doctor or the admin). Flags paid visits for a refund. */
export async function cancelByClinic(id, owner) {
  const a = await findAppointment(id, owner)
  assertOpen(a)
  return closeAppointment(a, { cancelled: true, refundDue: a.paid }, { paid: a.paid })
}
