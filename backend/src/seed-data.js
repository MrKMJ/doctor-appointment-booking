import bcrypt from 'bcryptjs'
import { Appointment, Doctor, User } from './models.js'
import { DEMO_PASSWORD, DEMO_PATIENT, seedAppointments, seedDoctors } from '../../shared/seed.js'
import { doctorSnapshot, patientSnapshot } from '../../shared/rules.js'

export async function seed() {
  await Promise.all([Doctor.init(), User.init(), Appointment.init()])
  if (await Doctor.exists({})) return false // never touch a database that is already in use
  const password = await bcrypt.hash(DEMO_PASSWORD, 10)
  const doctors = await Doctor.insertMany(seedDoctors.map((d) => ({ ...d, password })))
  const user = await User.create({ ...DEMO_PATIENT, password })
  await Appointment.insertMany(seedAppointments().map(({ doctor, ...a }) => ({
    ...a, docId: doctors[doctor]._id, userId: user._id, amount: doctors[doctor].fees,
    doctor: doctorSnapshot(doctors[doctor]), patient: patientSnapshot(user),
  })))
  return true
}
