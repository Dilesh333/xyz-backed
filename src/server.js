import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import { connectDB } from './utils/db.js'
import authRoutes from './routes/auth.js'
import servicesRoutes from './routes/services.js'
import messagesRoutes from './routes/messages.js'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 5000

// CORS: in dev, accept whatever origin is making the request
app.use(cors({ origin: true, credentials: true }))
app.use(express.json())

// Very simple request logger (replaces morgan)
app.use((req, res, next) => {
  const start = Date.now()

  res.on('finish', () => {
    const duration = Date.now() - start
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} - ${duration}ms`)
  })

  next()
})

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() })
})

app.use('/api/auth', authRoutes)
app.use('/api/services', servicesRoutes)
app.use('/api/messages', messagesRoutes)

// Local development: start HTTP server only when not running on Vercel
if (process.env.VERCEL !== '1') {
  connectDB()
    .then(() => {
      app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`))
    })
    .catch((err) => {
      console.error('Failed to start server', err)
      process.exit(1)
    })
}

// Vercel serverless handler: Express app as default export
let dbConnected = false

async function ensureDB() {
  if (!dbConnected) {
    await connectDB()
    dbConnected = true
  }
}

export default async function handler(req, res) {
  await ensureDB()
  return app(req, res)
}
