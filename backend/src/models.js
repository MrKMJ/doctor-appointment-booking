import mongoose from 'mongoose'

const { Schema, model } = mongoose
const text = { type: String, default: '' }
const address = { line1: text, line2: text }

// Passwords are never selected unless a query asks for them, and ids are sent as `id`.
const options = {
  timestamps: true,
  toJSON: {
    transform: (_doc, o) => {
      o.id = String(o._id)
      for (const key of ['_id', '__v', 'password', 'stripeSessionId']) delete o[key]
      return o
    },
  },
}

export const User = model('User', new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true, select: false },
  image: text, phone: text, gender: text, dob: text, address,
}, options))

export const Doctor = model('Doctor', new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true, select: false },
  image: text, speciality: String, degree: String, experience: String, about: String,
  fees: { type: Number, required: true },
  available: { type: Boolean, default: true },
  address,
}, options))

const appointment = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  docId: { type: Schema.Types.ObjectId, ref: 'Doctor', required: true },
  // Copies, so history keeps showing the details as they were when booked.
  patient: { name: String, image: String, dob: String },
  doctor: { name: String, image: String, speciality: String, address },
  amount: { type: Number, required: true },
  slotDate: { type: String, required: true },
  slotTime: { type: String, required: true },
  cancelled: { type: Boolean, default: false },
  completed: { type: Boolean, default: false },
  paid: { type: Boolean, default: false },
  refundDue: { type: Boolean, default: false },
  stripeSessionId: String,
}, options)

// The database itself refuses double bookings, even for two simultaneous requests.
// Cancelled appointments are left out, which is what frees their slot.
appointment.index(
  { docId: 1, slotDate: 1, slotTime: 1 },
  { unique: true, partialFilterExpression: { cancelled: false } },
)
export const Appointment = model('Appointment', appointment)
