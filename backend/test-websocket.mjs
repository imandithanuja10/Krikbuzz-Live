
import WebSocket from 'ws'

const API = 'http://localhost:5000'
const MATCH_ID = '6b2d25800c4fa10bfefd90ef'
const WS_URL = `ws://localhost:5000/ws?matchId=${MATCH_ID}`

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

async function getLatestSeq() {
  const response = await fetch(`${API}/api/matches/${MATCH_ID}/balls?since=0`)
  if (!response.ok) throw new Error('Could not fetch ball history')
  const data = await response.json()
  return Math.max(0, ...data.balls.map(ball => ball.seq))
}

function connectClient(since, onBall, onConnected) {
  const ws = new WebSocket(`${WS_URL}&since=${since}`)
  ws.on('message', raw => {
    const data = JSON.parse(raw.toString())
    if (data.type === 'ball') onBall(data.ball)
    if (data.type === 'connected') onConnected(data)
  })
  return ws
}

async function main() {
  console.log('Starting WebSocket tests...')

  // Test 1: Reconnect and replay
  const latest = await getLatestSeq()
  const since = Math.max(0, latest - 3)
  const replayed = []

  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Replay timeout')), 10000)
    const ws = connectClient(since, ball => replayed.push(ball.seq), () => {
      clearTimeout(timer)
      ws.close()
      resolve()
    })
    ws.on('error', reject)
  })

  const ordered = replayed.every((seq, i) => i === 0 || seq > replayed[i - 1])
  console.log('Replay sequences:', replayed.join(', '))
  console.log('Reconnect replay:', ordered && replayed.every(seq => seq > since) ? 'PASS' : 'FAIL')

  // Test 2: 50 simultaneous clients receive the next ball
  const startSeq = await getLatestSeq()
  const clients = []
  const received = new Set()

  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Only ${received.size}/50 clients received a ball`)), 15000)

    for (let i = 0; i < 50; i++) {
      const ws = connectClient(startSeq, ball => {
        if (ball.seq > startSeq) received.add(i)
        if (received.size === 50) {
          clearTimeout(timer)
          resolve()
        }
      }, () => {})

      ws.on('error', reject)
      clients.push(ws)
    }
  }).finally(() => clients.forEach(ws => ws.close()))

  console.log(`50-client broadcast: ${received.size}/50 received`)
  console.log('M3 test complete.')
}

main().catch(error => {
  console.error('TEST FAILED:', error.message)
  process.exitCode = 1
})
