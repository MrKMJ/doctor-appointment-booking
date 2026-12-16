import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { rateLimit } from 'express-rate-limit'
import user from './routes/user.js'
import doctor from './routes/doctor.js'
import doctors from './routes/doctors.js'
import admin from './routes/admin.js'

export function createApp({ loginLimit = 30 } = {}) {
  const app = express()
  const origins = [process.env.FRONTEND_URL, process.env.ADMIN_URL].filter(Boolean).map((u) => new URL(u).origin)
  app.use(helmet())
  app.use(cors({ origin: origins }))
  app.use(express.json({ limit: '500kb' }))
  app.use(['/api/user/login', '/api/user/register', '/api/doctor/login', '/api/admin/login'], rateLimit({
    windowMs: 15 * 60_000, limit: loginLimit, standardHeaders: 'draft-7', legacyHeaders: false,
    message: { message: 'Too many attempts. Try again in 15 minutes' },
  }))

  app.get('/', (_req, res) => res.json({ status: 'ok' }))
  app.use('/api/user', user)
  app.use('/api/doctor', doctor)
  app.use('/api/doctors', doctors)
  app.use('/api/admin', admin)
  app.use((_req, res) => res.status(404).json({ message: 'Not found' }))

  app.use((err, _req, res, _next) => {
    let status = err.status || 500
    let message = err.message
    if (err.type?.startsWith('Stripe')) [status, message] = [502, 'The payment service could not be reached']
    else if (err.code === 11000) [status, message] = [409, 'An account with this email already exists']
    else if (status === 500) message = 'Something went wrong on our side'
    if (status === 500 || status === 502) console.error(err)
    res.status(status).json({ message })
  })
  return app
}
