import { addDays, clinicNow } from './rules.js'

// Fictional people. `.test` addresses can never receive real mail.
export const DEMO_PASSWORD = 'demo1234'
export const DEMO_PATIENT = {
  name: 'Sam Rivera', email: 'patient@demo.test', phone: '555-0142', gender: 'Other', dob: '1994-04-18',
  address: { line1: '12 Orchard Lane', line2: 'Riverside' }, image: '',
}
export const DEMO_ADMIN = { email: 'admin@demo.test' }

const rows = [
  ['Amara Osei', 'General physician', 'MBBS', '6 years', 40, 'Sees adults and older patients for check-ups, long-term conditions and anything that does not yet have a name. Likes to start with your history and only order the tests that would change the plan.'],
  ['Elena Petrova', 'Gynecologist', 'MD', '11 years', 65, 'Covers routine screening, contraception advice and menopause care. Explains each step before it happens and leaves time for questions at the end.'],
  ['Hassan Raza', 'Dermatologist', 'MBBS, FCPS', '8 years', 55, 'Treats acne, eczema and psoriasis, and checks moles. Bring a list of the products you use; it usually shortens the visit.'],
  ['Mei Tanaka', 'Pediatrician', 'MD', '9 years', 45, 'Looks after children from newborn to sixteen, including growth checks and vaccinations.'],
  ['Daniel Weiss', 'Neurologist', 'MD, PhD', '15 years', 90, 'Works with migraine, epilepsy and nerve pain. Keeping a symptom diary for two weeks before the visit is a good start.'],
  ['Priya Nair', 'Gastroenterologist', 'MBBS, MD', '12 years', 75, 'Helps with reflux, IBS and food intolerance. Works alongside a dietitian when the plan involves changing what you eat.'],
  ['Lucas Ferreira', 'General physician', 'MBBS', '4 years', 35, 'Handles same-week concerns, sports medicals and travel vaccines. Consults in English and Portuguese.'],
  ['Noor Siddiqui', 'Pediatrician', 'MBBS, DCH', '7 years', 42, 'Focuses on asthma, allergies and feeding problems in young children. Sends parents home with a one-page written plan.'],
  ['Grace Mwangi', 'Dermatologist', 'MD', '10 years', 60, 'Specialises in hair and scalp conditions and in skin care for darker skin tones.'],
  ['Oliver Grant', 'Neurologist', 'MBBS, MRCP', '13 years', 85, 'Assesses memory changes, tremor and balance problems. Family members are welcome in the consultation.'],
  ['Sofia Marino', 'Gynecologist', 'MD', '5 years', 50, 'Supports patients through pregnancy planning, PCOS and endometriosis.'],
  ['Kenji Alvarez', 'Gastroenterologist', 'MD', '8 years', 70, 'Carries out endoscopy and manages liver and bowel conditions over the long term.'],
]

export const seedDoctors = rows.map(([name, speciality, degree, experience, fees, about], i) => ({
  name: `Dr. ${name}`,
  email: `${name.split(' ')[0].toLowerCase()}@demo.test`,
  speciality, degree, experience, fees, about,
  address: { line1: `Room ${101 + i}, MediBook Clinic`, line2: '48 Harbour Street' },
  available: i !== 9,
  image: '',
}))

/** A few appointments so the dashboards are not empty. */
export const seedAppointments = () => {
  const { date } = clinicNow()
  return [
    [0, -6, '11:00', { completed: true, paid: true }],
    [2, -3, '15:30', { completed: true }],
    [4, -1, '10:30', { cancelled: true }],
    [0, 2, '12:00', { paid: true }],
    [3, 3, '16:00', {}],
  ].map(([doctor, offset, slotTime, state]) => ({
    doctor, slotDate: addDays(date, offset), slotTime,
    cancelled: false, completed: false, paid: false, refundDue: false, ...state,
  }))
}
