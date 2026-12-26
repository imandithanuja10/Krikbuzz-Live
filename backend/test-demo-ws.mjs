
const ws = new WebSocket(
  'ws://localhost:5000/ws?matchId=demo&since=0'
)

let receivedBalls = 0

ws.onopen = () => {
  console.log('WebSocket connection opened')
}

ws.onmessage = (event) => {
  const data = JSON.parse(event.data)

  if (data.type === 'connected') {
    console.log('CONNECTED:', data)
  }

  if (data.type === 'ball') {
    receivedBalls++
    console.log('BALL RECEIVED:', data.ball.seq)
  }

  if (receivedBalls >= 3) {
    console.log('PASS: Demo WebSocket is working')
    ws.close()
  }
}

ws.onerror = (error) => {
  console.log('WebSocket error:', error.message)
}

ws.onclose = () => {
  console.log('WebSocket connection closed')
}
