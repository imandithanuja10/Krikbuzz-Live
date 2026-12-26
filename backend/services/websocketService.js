
import { WebSocketServer } from 'ws'
import mongoose from 'mongoose'
import Ball from '../models/Ball.js'
import Match from '../models/Match.js'

let wss

const sendMessage = (ws, data) => {
  if (ws.readyState === 1) {
    ws.send(JSON.stringify(data))
  }
}

// Keep seq at the top level to satisfy the WebSocket contract
const createBallMessage = (ball) => ({
  type: 'ball',
  seq: Number(ball.seq),
  ball,
})

const resolveMatchId = async (matchId) => {
  if (matchId === 'demo') {
    const match = await Match.findOne({ isDemo: true })
      .sort({ createdAt: -1 })
      .select('_id')
      .lean()

    return match ? String(match._id) : null
  }

  if (!mongoose.Types.ObjectId.isValid(matchId)) {
    return null
  }

  return matchId
}

export const setupWebSocket = (server) => {
  wss = new WebSocketServer({ noServer: true })

  server.on('upgrade', (request, socket, head) => {
    const url = new URL(
      request.url,
      `http://${request.headers.host}`
    )

    if (url.pathname !== '/ws') {
      socket.destroy()
      return
    }

    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, request)
    })
  })

  wss.on('connection', async (ws, request) => {
    const url = new URL(
      request.url,
      `http://${request.headers.host}`
    )

    const requestedMatchId = url.searchParams.get('matchId')
    const sinceValue = url.searchParams.get('since') || '0'
    const since = Number(sinceValue)

    if (
      !requestedMatchId ||
      !Number.isInteger(since) ||
      since < 0
    ) {
      ws.close(1008, 'Invalid matchId or sequence')
      return
    }

    try {
      const matchId = await resolveMatchId(requestedMatchId)

      if (!matchId) {
        ws.close(1008, 'Match not found or invalid matchId')
        return
      }

      ws.matchId = matchId
      ws.publicMatchId = requestedMatchId
      ws.lastSeq = since
      ws.replaying = true
      ws.pendingBalls = []

      // Replay missed balls in sequence order
      const missedBalls = await Ball.find({
        matchId,
        seq: { $gt: since },
      })
        .sort({ seq: 1 })
        .lean()

      for (const ball of missedBalls) {
        if (ws.readyState !== 1) return

        sendMessage(ws, createBallMessage(ball))
        ws.lastSeq = Number(ball.seq)
      }

      // Deliver balls received while replay was running
      ws.pendingBalls.sort((a, b) => a.seq - b.seq)

      for (const ball of ws.pendingBalls) {
        if (ws.readyState !== 1) return

        if (Number(ball.seq) > ws.lastSeq) {
          sendMessage(ws, createBallMessage(ball))
          ws.lastSeq = Number(ball.seq)
        }
      }

      ws.pendingBalls = []
      ws.replaying = false

      sendMessage(ws, {
        type: 'connected',
        matchId: requestedMatchId,
        lastSeq: ws.lastSeq,
        message: 'Live connection ready',
      })

    } catch (error) {
      console.error('WebSocket connection error:', error.message)

      if (ws.readyState === 1) {
        ws.close(1011, 'Unable to connect to match')
      }
    }
  })

  console.log('WebSocket service initialized')
}

// Broadcast every new ball
export const broadcastBall = (ball) => {
  if (!wss) return

  const ballData = ball.toObject
    ? ball.toObject()
    : ball

  const message = createBallMessage(ballData)

  wss.clients.forEach((ws) => {
    if (
      ws.readyState === 1 &&
      ws.matchId === String(ballData.matchId)
    ) {
      if (ws.replaying) {
        ws.pendingBalls.push(ballData)
      } else if (Number(ballData.seq) > ws.lastSeq) {
        sendMessage(ws, message)
        ws.lastSeq = Number(ballData.seq)
      }
    }
  })
}

// Broadcast updated AI commentary
export const broadcastCommentary = (ball) => {
  if (!wss) return

  const ballData = ball.toObject
    ? ball.toObject()
    : ball

  wss.clients.forEach((ws) => {
    if (
      ws.readyState === 1 &&
      ws.matchId === String(ballData.matchId)
    ) {
      sendMessage(ws, {
        type: 'commentary',
        seq: Number(ballData.seq),
        commentary: ballData.commentary,
      })
    }
  })
}
