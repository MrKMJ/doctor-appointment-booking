import 'dotenv/config'
import mongoose from 'mongoose'
import { createApp } from './app.js'

for (const key of ['MONGODB_URI', 'JWT_SECRET', 'FRONTEND_URL'])
  if (!process.env[key]) {
    console.error(`Missing ${key}. Copy backend/.env.example to backend/.env and fill it in.`)
    process.exit(1)
  }

await mongoose.connect(process.env.MONGODB_URI)
const port = process.env.PORT || 4000
createApp().listen(port, (error) => {
  if (error) throw error // for example, the port is already in use
  console.log(`API ready on http://localhost:${port}`)
})
