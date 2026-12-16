import 'dotenv/config'
import mongoose from 'mongoose'
import { seed } from './seed-data.js'

await mongoose.connect(process.env.MONGODB_URI)
console.log((await seed()) ? 'Sample data added.' : 'Doctors already exist, so nothing was changed.')
await mongoose.disconnect()
