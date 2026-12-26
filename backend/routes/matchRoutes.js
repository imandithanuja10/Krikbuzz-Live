
import express from 'express'
import mongoose from 'mongoose'
import Match from '../models/Match.js'
import Ball from '../models/Ball.js'
import { protect, authorize } from '../middleware/auth.js'
import { startDemoSimulator } from '../services/matchSimulator.js'

const router = express.Router()

// Get all available matches
router.get('/', async (req, res) => {
  try {
    const matches = await Match.find()
      .sort({ createdAt: -1 })
      .lean()

    res.status(200).json({ matches })
  } catch (error) {
    res.status(500).json({ message: 'Unable to fetch matches' })
  }
})

// Get ball-by-ball history
router.get('/:id/balls', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid match ID' })
    }

    const lastSeq = Number(req.query.since || 0)

    if (!Number.isInteger(lastSeq) || lastSeq < 0) {
      return res.status(400).json({ message: 'Invalid since sequence' })
    }

    const balls = await Ball.find({
      matchId: req.params.id,
      seq: { $gt: lastSeq },
    }).sort({ seq: 1 }).lean()

    res.status(200).json({ balls })
  } catch (error) {
    res.status(500).json({ message: 'Unable to fetch ball history' })
  }
})

// Create or retrieve demo match (does not start simulation)
router.post('/demo', async (req, res) => {
  try {
    let match = await Match.findOne({ isDemo: true })
      .sort({ createdAt: -1 })

    if (!match) {
      match = await Match.create({
        name: 'Krikbuzz Demo T20',
        teamA: { name: 'India', shortName: 'IND' },
        teamB: { name: 'Australia', shortName: 'AUS' },
        venue: 'Krikbuzz Arena',
        status: 'live',
        format: 'T20',
        currentInnings: 1,
        currentOver: 0,
        demoCycle: 1,
        isDemo: true,
      })
    } else {
      const legacyBalls = await Ball.countDocuments({
        matchId: match._id,
        cycle: { $exists: false },
      })

      const currentCycleBalls = await Ball.countDocuments({
        matchId: match._id,
        cycle: match.demoCycle || 1,
      })

      if (legacyBalls > 0 && currentCycleBalls === 0) {
        match.demoCycle = Math.max(match.demoCycle || 1, 2)
        match.currentInnings = 1
        match.currentOver = 0

        if (match.status === 'completed') {
          match.status = 'live'
        }

        await match.save()
      }
    }

    res.status(200).json({
      message: 'Demo match ready',
      match,
    })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

// Start simulation: ADMIN ONLY
router.post('/:id/simulate', protect, authorize('admin'), async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid match ID' })
    }

    const match = await Match.findById(req.params.id)

    if (!match) {
      return res.status(404).json({ message: 'Match not found' })
    }

    if (match.status !== 'live') {
      return res.status(400).json({ message: 'Match is not live' })
    }

    startDemoSimulator(match._id).catch(error => {
      console.error('Demo simulator error:', error.message)
    })

    return res.status(202).json({
      message: 'Match simulation started',
      matchId: match._id,
    })
  } catch (error) {
    return res.status(500).json({ message: 'Unable to start simulation' })
  }
})

export default router
