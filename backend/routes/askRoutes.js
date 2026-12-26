
import express from 'express'
import mongoose from 'mongoose'
import Match from '../models/Match.js'
import Ball from '../models/Ball.js'
import { protect } from '../middleware/auth.js'

const router = express.Router()

router.post('/:id/ask', protect, async (req, res) => {
  try {
    const { id } = req.params
    const { question } = req.body

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: 'Invalid match ID',
      })
    }

    if (
      typeof question !== 'string' ||
      !question.trim() ||
      question.length > 300
    ) {
      return res.status(400).json({
        message: 'Enter a question between 1 and 300 characters',
      })
    }

    const match = await Match.findById(id)

    if (!match) {
      return res.status(404).json({
        message: 'Match not found',
      })
    }

    const cycle = match.demoCycle || 1
    const innings = match.currentInnings || 1

    const balls = await Ball.find({
      matchId: id,
      cycle,
      innings,
    }).sort({ seq: 1 }).lean()

    if (!balls.length) {
      return res.json({
        answer: 'No delivery data is available for this innings yet.',
      })
    }

    const totalRuns = balls.reduce(
      (sum, ball) => sum + (ball.totalRuns ?? 0),
      0
    )

    const wickets = balls.filter(ball => ball.wicket).length
    const legalBalls = balls.length
    const overs = `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`
    const runRate = legalBalls
      ? (totalRuns / (legalBalls / 6)).toFixed(2)
      : '0.00'

    const q = question.toLowerCase()

    let answer

    if (q.includes('score') || q.includes('runs')) {
      answer = `Current innings score: ${totalRuns}/${wickets} in ${overs} overs.`
    } else if (q.includes('wicket')) {
      answer = `The team has lost ${wickets} wicket(s) in this innings.`
    } else if (q.includes('over')) {
      answer = `The innings has completed ${overs} overs.`
    } else if (q.includes('run rate') || q.includes('rrr')) {
      answer = `The current run rate is ${runRate}.`
    } else if (q.includes('last ball') || q.includes('latest ball')) {
      const last = balls[balls.length - 1]
      answer = `Latest delivery: over ${last.over + 1}, ball ${last.ball}. ${last.commentary || `${last.totalRuns} runs.`}`
    } else {
      answer = 'I can answer questions about the current score, runs, wickets, overs, run rate and latest delivery using available match data.'
    }

    return res.json({ answer })
  } catch (error) {
    console.error('Ask Match error:', error.message)

    return res.status(500).json({
      message: 'Unable to answer this question',
    })
  }
})

export default router
