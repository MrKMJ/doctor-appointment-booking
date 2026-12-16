import jwt from 'jsonwebtoken'
import { fail } from '../../shared/rules.js'

export const signToken = (role, id) =>
  jwt.sign({ role }, process.env.JWT_SECRET, { subject: String(id), expiresIn: '7d' })

/** Only lets through tokens issued for the given role. */
export const requireRole = (role) => (req, _res, next) => {
  const token = req.headers.authorization?.replace(/^Bearer /, '')
  let payload
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] })
  } catch {
    fail(401, 'Please sign in')
  }
  if (payload.role !== role) fail(403, 'You do not have access to this')
  req.accountId = payload.sub
  next()
}
