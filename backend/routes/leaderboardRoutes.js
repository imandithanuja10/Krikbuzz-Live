import express from 'express'
import mongoose from 'mongoose'
import Prediction from '../models/Prediction.js'
import Match from '../models/Match.js'
import { protect } from '../middleware/auth.js'

const router = express.Router()

router.get('/:id/leaderboard', protect, async (req, res) => {
  try {
    const { id } = req.params

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid match ID' })
    }

    const match = await Match.findById(id).lean()

    if (!match) {
      return res.status(404).json({ message: 'Match not found' })
    }

    const leaderboard = await Prediction.aggregate([
      {
        $match: {
          matchId: new mongoose.Types.ObjectId(id),
          cycle: match.demoCycle || 1,
          scored: true,
        },
      },
      {
        $group: {
          _id: '$userId',
          points: { $sum: '$points' },
          predictions: { $sum: 1 },
          correctPredictions: {
            $sum: {
              $cond: [{ $eq: ['$points', 10] }, 1, 0],
            },
          },
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user',
        },
      },
      { $unwind: '$user' },
      {
        $project: {
          _id: 0,
          userId: '$_id',
          name: '$user.name',
          points: 1,
          predictions: 1,
          correctPredictions: 1,
        },
      },
      { $sort: { points: -1, correctPredictions: -1 } },
      { $limit: 100 },
    ])

    return res.status(200).json({
      matchId: id,
      leaderboard,
    })
  } catch (error) {
    console.error('Leaderboard error:', error.message)
    return res.status(500).json({
      message: 'Unable to load leaderboard',
    })
  }
})

export default router