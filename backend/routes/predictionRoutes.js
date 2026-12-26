
import express from 'express'
import mongoose from 'mongoose'
import Prediction from '../models/Prediction.js'
import Match from '../models/Match.js'
import Ball from '../models/Ball.js'
import { protect } from '../middleware/auth.js'

const router = express.Router()

const VALID_BUCKETS = ['0-5', '6-10', '11+']

// Submit a prediction for the next over
router.post('/:id/predictions', protect, async (req, res) => {
  try {
    const { id } = req.params
    const { innings, over, bucket } = req.body

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid match ID' })
    }

    if (
      !Number.isInteger(innings) ||
      innings < 1 ||
      !Number.isInteger(over) ||
      over < 0 ||
      !VALID_BUCKETS.includes(bucket)
    ) {
      return res.status(400).json({ message: 'Invalid prediction details' })
    }

    const match = await Match.findById(id)

    if (!match || match.status !== 'live') {
      return res.status(404).json({ message: 'Live match not found' })
    }

    if (match.currentInnings !== innings) {
      return res.status(409).json({
        message: 'This innings is not currently active',
      })
    }

    const cycle = match.demoCycle || 1

    const latestBall = await Ball.findOne({
      matchId: id,
      cycle,
      innings,
    })
      .sort({ seq: -1 })
      .lean()

    const nextOver = latestBall ? latestBall.over + 1 : 0

    if (over !== nextOver) {
      return res.status(409).json({
        message: `Predictions are currently open for over ${nextOver + 1}`,
      })
    }

    const targetOverStarted = await Ball.exists({
      matchId: id,
      cycle,
      innings,
      over,
    })

    if (targetOverStarted) {
      return res.status(409).json({
        message: 'Predictions for this over are locked',
      })
    }

    const prediction = await Prediction.create({
      matchId: match._id,
      userId: req.user._id,
      cycle,
      innings,
      over,
      bucket,
    })

    return res.status(201).json({
      message: 'Prediction submitted successfully',
      prediction,
    })
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: 'You have already predicted this over',
      })
    }

    console.error('Prediction error:', error.message)

    return res.status(500).json({
      message: 'Unable to save prediction',
    })
  }
})

export default router
