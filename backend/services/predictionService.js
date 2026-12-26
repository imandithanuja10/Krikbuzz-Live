import Ball from '../models/Ball.js'
import Prediction from '../models/Prediction.js'

const getBucket = runs => {
  if (runs <= 5) return '0-5'
  if (runs <= 10) return '6-10'
  return '11+'
}

const bucketRank = {
  '0-5': 0,
  '6-10': 1,
  '11+': 2,
}

// Both Ball.over and Prediction.over are zero-based.
export const scorePredictionsForOver = async ({
  matchId,
  cycle,
  innings,
  over,
}) => {
  try {
    const balls = await Ball.find({
      matchId,
      cycle,
      innings,
      over,
    }).lean()

    if (!balls.length) {
      console.log(`No balls found for over index ${over}`)
      return
    }

    const totalRuns = balls.reduce(
      (sum, ball) => sum + (Number(ball.totalRuns) || 0),
      0
    )

    const actualBucket = getBucket(totalRuns)

    const predictions = await Prediction.find({
      matchId,
      cycle,
      innings,
      over,
      scored: false,
    })

    if (!predictions.length) {
      console.log(
        `No pending predictions for over index ${over}. Runs: ${totalRuns}`
      )
      return
    }

    for (const prediction of predictions) {
      const distance = Math.abs(
        bucketRank[prediction.bucket] - bucketRank[actualBucket]
      )

      prediction.points = distance === 0 ? 10 : distance === 1 ? 3 : 0
      prediction.scored = true
    }

    await Promise.all(predictions.map(prediction => prediction.save()))

    console.log(
      `Scored ${predictions.length} predictions for Over ${over + 1}.`
    )
    console.log(`Total runs: ${totalRuns} | Actual bucket: ${actualBucket}`)
  } catch (error) {
    console.error('Prediction scoring failed:', error.message)
    throw error
  }
}