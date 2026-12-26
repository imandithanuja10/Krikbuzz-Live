
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import dotenv from 'dotenv'
import mongoose from 'mongoose'
import http from 'http'

import authRoutes from './routes/authRoutes.js'
import userRoutes from './routes/userRoutes.js'
import matchRoutes from './routes/matchRoutes.js'
import predictionRoutes from './routes/predictionRoutes.js'
import leaderboardRoutes from './routes/leaderboardRoutes.js'
import chatRoutes from './routes/chatRoutes.js'
import askRoutes from './routes/askRoutes.js'

import { setupWebSocket } from './services/websocketService.js'

dotenv.config()

const app = express()

// Security middleware
app.use(helmet())

// CORS configuration
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
}))

// Parse JSON requests
app.use(express.json({ limit: '1mb' }))

// API routes
app.use('/api/auth', authRoutes)
app.use('/api/users', userRoutes)
app.use('/api/matches', matchRoutes)
app.use('/api/matches', predictionRoutes)
app.use('/api/matches', leaderboardRoutes)
app.use('/api/matches', chatRoutes)
app.use('/api/matches', askRoutes)

// Health check
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
  })
})

// API information
app.get('/', (req, res) => {
  res.json({
    name: 'Krikbuzz Live API',
    version: '1.0.0',
    status: 'running',
  })
})

// Handle unknown API routes
app.use('/api', (req, res) => {
  res.status(404).json({
    message: 'API endpoint not found',
  })
})

// Global error handler
app.use((error, req, res, next) => {
  console.error('Server error:', error.message)

  res.status(error.status || 500).json({
    message: error.status ? error.message : 'Internal server error',
  })
})

// Create HTTP server
const server = http.createServer(app)

// Initialize WebSocket service
setupWebSocket(server)

const PORT = process.env.PORT || 5000

// Connect MongoDB and start server
const startServer = async () => {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error('MONGODB_URI is missing in .env file')
    }

    await mongoose.connect(process.env.MONGODB_URI)

    console.log('MongoDB connected successfully!')

    server.listen(PORT, () => {
      console.log(`Krikbuzz API running on port ${PORT}`)
      console.log('WebSocket endpoint ready at /ws')
    })
  } catch (error) {
    console.error('Server startup failed:', error.message)
    process.exit(1)
  }
}

startServer()
