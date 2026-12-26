
import Match from '../models/Match.js'
import Ball from '../models/Ball.js'
import {
  broadcastBall,
  broadcastCommentary,
} from './websocketService.js'
import { scorePredictionsForOver } from './predictionService.js'
import { generateBallCommentary } from './aiService.js'
import router from '../routes/authRoutes.js'

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms))

const random = (items) =>
  items[Math.floor(Math.random() * items.length)]

const createCommentary = ({ runs, wicket }) => {
  if (wicket) return 'WICKET! The batter is dismissed.'
  if (runs === 6) return 'SIX! A maximum over the boundary.'
  if (runs === 4) return 'FOUR! The ball races to the boundary.'
  if (runs === 0) return 'Dot ball. No runs scored.'

  return `${runs} run${runs === 1 ? '' : 's'} scored.`
}

const simulators = new Set()

export const simulateBall = async (matchId) => {
  const match = await Match.findById(matchId)

  if (!match || match.status !== 'live') {
    throw new Error('Live match not found')
  }

  const cycle = match.demoCycle || 1
  const innings = match.currentInnings || 1
  const maxOvers = match.format === 'T20' ? 20 : 50

  const lastBall = await Ball.findOne({ matchId }).sort({ seq: -1 })

  const inningsBalls = await Ball.countDocuments({
    matchId,
    cycle,
    innings,
  })

  const wickets = await Ball.countDocuments({
    matchId,
    cycle,
    innings,
    wicket: true,
  })

  // Handle innings completion.
  if (inningsBalls >= maxOvers * 6 || wickets >= 10) {
    if (innings === 1) {
      match.currentInnings = 2
      match.currentOver = 0
      await match.save()
      return null
    }

    match.demoCycle = cycle + 1
    match.currentInnings = 1
    match.currentOver = 0
    await match.save()

    console.log(
      `Demo cycle ${cycle} completed. Starting cycle ${cycle + 1}.`
    )

    return null
  }

  const ballNumber = (inningsBalls % 6) + 1
  const actualOver = Math.floor(inningsBalls / 6)

  const runs = random([0, 0, 1, 1, 2, 3, 4, 4, 6])
  const wicket = Math.random() < 0.04

  const ballData = {
    matchId,
    cycle,
    innings,
    seq: (lastBall?.seq || 0) + 1,
    over: actualOver,
    ball: ballNumber,
    batter: 'Demo Batter',
    bowler: 'Demo Bowler',
    runs,
    extras: 0,
    totalRuns: runs,
    wicket,
    wicketType: wicket ? 'bowled' : null,
    commentary: createCommentary({ runs, wicket }),
  }

  // Save the ball immediately.
  const savedBall = await Ball.create(ballData)

  match.currentOver = actualOver
  await match.save()

  // Broadcast the ball without waiting for AI.
  broadcastBall(savedBall)

  // Optional asynchronous AI commentary.
  // Enable only when Gemini quota is available.
  if (process.env.ENABLE_AI_COMMENTARY === 'true') {
    generateBallCommentary(savedBall.toObject())
      .then(async (commentary) => {
        if (!commentary || commentary === 'AI response unavailable.') {
          return
        }

        savedBall.commentary = commentary
        await savedBall.save()

        broadcastCommentary(savedBall)
      })
      .catch((error) => {
        console.log(
          'AI commentary unavailable; using fallback:',
          error.message
        )
      })
  }

  // Score predictions when the over or innings ends.
  const overFinished =
    ballNumber === 6 || (wicket && wickets + 1 >= 10)

  if (overFinished) {
    scorePredictionsForOver({
      matchId,
      cycle,
      innings,
      over: actualOver,
    }).catch((error) => {
      console.error('Prediction scoring failed:', error.message)
    })
  }

  return savedBall
}

export const startDemoSimulator = async (matchId) => {
  const id = String(matchId)

  if (simulators.has(id)) return

  simulators.add(id)

  try {
    while (true) {
      const startedAt = Date.now()

      const match = await Match.findById(id)

      if (!match || match.status !== 'live') break

      try {
        await simulateBall(id)
      } catch (error) {
        console.error('Simulator error:', error.message)
        break
      }

      const elapsed = Date.now() - startedAt

      await sleep(Math.max(0, 2500 - elapsed))
    }
  } finally {
    simulators.delete(id)
  }
}
export default router