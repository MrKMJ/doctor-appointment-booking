// Runs the whole API with a throwaway in-memory MongoDB: no database or .env needed.
import { randomBytes } from 'node:crypto'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { DEMO_ADMIN, DEMO_PASSWORD } from '../../shared/seed.js'

const defaults = {
  JWT_SECRET: randomBytes(32).toString('hex'),
  ADMIN_EMAIL: DEMO_ADMIN.email, ADMIN_PASSWORD: DEMO_PASSWORD,
  FRONTEND_URL: 'http://localhost:5173', ADMIN_URL: 'http://localhost:5174',
}
for (const [k, v] of Object.entries(defaults)) process.env[k] ||= v
process.env.MONGODB_URI = (await MongoMemoryServer.create()).getUri('medibook')

await import('./server.js')
const { seed } = await import('./seed-data.js')
await seed()
console.log('In-memory database seeded. Data is lost when this stops.')
