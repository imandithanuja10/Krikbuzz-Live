
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Activity, Radio, Trophy, MessageCircle, BrainCircuit,
  Zap, CircleDot, Users, Target, Send, LogIn,
  LogOut, RefreshCw, ChevronRight, ShieldCheck,
} from 'lucide-react'

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000'

async function api(path, options = {}, token = '') {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(data.message || `Request failed (${response.status})`)
  }

  return data
}

function App() {
  const [token, setToken] = useState(() => localStorage.getItem('krikbuzz_token') || '')
  const [user, setUser] = useState(null)
  const [matches, setMatches] = useState([])
  const [match, setMatch] = useState(null)
  const [balls, setBalls] = useState([])
  const [connected, setConnected] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [authMode, setAuthMode] = useState('login')
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '' })
  const [authMessage, setAuthMessage] = useState('')
  const [showAuth, setShowAuth] = useState(false)
  const [prediction, setPrediction] = useState('0-5')
  const [predictionMessage, setPredictionMessage] = useState('')
  const [leaderboard, setLeaderboard] = useState([])
  const [leaderboardLoading, setLeaderboardLoading] = useState(false)
  const [leaderboardError, setLeaderboardError] = useState('')
  const [leaderboardUpdatedAt, setLeaderboardUpdatedAt] = useState(null)
  const [chat, setChat] = useState([])
  const [chatText, setChatText] = useState('')
  const [sendingChat, setSendingChat] = useState(false)
  const [askQuestion, setAskQuestion] = useState('')
  const [askAnswer, setAskAnswer] = useState('')
  const [busy, setBusy] = useState(false)

  const matchId = match?._id

  // Load matches
  const loadMatches = useCallback(async () => {
    try {
      setError('')
      const data = await api('/api/matches')
      const list = Array.isArray(data) ? data : data.matches || []
      setMatches(list)

      if (list.length) {
        setMatch(current => current
          ? list.find(item => item._id === current._id) || list[0]
          : list[0])
      } else {
        setMatch(null)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadMatches()
  }, [loadMatches])

  // Load signed-in user
  useEffect(() => {
    if (!token) {
      setUser(null)
      return
    }

    api('/api/users/me', {}, token)
      .then(data => setUser(data.user || data))
      .catch(() => {
        localStorage.removeItem('krikbuzz_token')
        setToken('')
        setUser(null)
      })
  }, [token])

  // Load ball history and connect WebSocket
  useEffect(() => {
    if (!matchId) return

    let socket
    let cancelled = false
    let reconnectTimer
    let reconnectAttempts = 0

    const connect = async () => {
      try {
        const data = await api(`/api/matches/${matchId}/balls?since=0`)
        if (cancelled) return

        const initialBalls = data.balls || []
        setBalls(initialBalls)

        const lastSeq = initialBalls.reduce(
          (max, ball) => Math.max(max, Number(ball.seq) || 0), 0
        )

        const wsBase = API.replace(/^http/, 'ws')
        socket = new WebSocket(
          `${wsBase}/ws?matchId=${matchId}&since=${lastSeq}`
        )

        socket.onopen = () => {
          reconnectAttempts = 0
          setConnected(true)
        }

        socket.onmessage = event => {
          try {
            const message = JSON.parse(event.data)

            if (message.type === 'ball' && message.ball) {
              setBalls(current => {
                const exists = current.some(
                  item => item.seq === message.ball.seq
                )
                if (exists) return current

                return [...current, message.ball].sort(
                  (a, b) => a.seq - b.seq
                ).slice(-500)
              })
            }
          } catch {
            console.warn('Invalid WebSocket message')
          }
        }

        socket.onclose = () => {
          setConnected(false)
          if (!cancelled) {
            reconnectTimer = setTimeout(() => {
              reconnectAttempts += 1
              connect()
            }, Math.min(2000 * (reconnectAttempts + 1), 10000))
          }
        }

        socket.onerror = () => socket.close()
      } catch (err) {
        setError(`Live feed: ${err.message}`)
        if (!cancelled) {
          reconnectTimer = setTimeout(connect, 5000)
        }
      }
    }

    connect()

    return () => {
      cancelled = true
      clearTimeout(reconnectTimer)
      if (socket) socket.close()
      setConnected(false)
    }
  }, [matchId])

  // Keep the selected match fresh
  useEffect(() => {
    if (!matchId) return
    const timer = setInterval(loadMatches, 15000)
    return () => clearInterval(timer)
  }, [matchId, loadMatches])

  const currentBalls = useMemo(() => {
    if (!match) return []

    return balls.filter(ball =>
      (ball.cycle ?? 1) === (match.demoCycle ?? 1) &&
      (ball.innings ?? 1) === (match.currentInnings ?? 1)
    )
  }, [balls, match])

  const score = useMemo(() => {
    const runs = currentBalls.reduce(
      (sum, ball) => sum + (ball.totalRuns ?? ball.runs ?? 0), 0
    )
    const wickets = currentBalls.filter(ball => ball.wicket).length
    const legalBalls = currentBalls.length
    const overs = `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`
    const runRate = legalBalls
      ? (runs / (legalBalls / 6)).toFixed(2)
      : '0.00'

    return { runs, wickets, overs, runRate, legalBalls }
  }, [currentBalls])

  const latestBalls = currentBalls.slice(-12).reverse()

  const nextOver = currentBalls.length
    ? Math.floor(currentBalls[currentBalls.length - 1].over) + 1
    : 0

  // Authentication
  const submitAuth = async event => {
    event.preventDefault()
    setBusy(true)
    setAuthMessage('')

    try {
      const endpoint = authMode === 'login'
        ? '/api/auth/login'
        : '/api/auth/signup'

      const payload = authMode === 'login'
        ? { email: authForm.email, password: authForm.password }
        : authForm

      const data = await api(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      })

      localStorage.setItem('krikbuzz_token', data.token)
      setToken(data.token)
      setUser(data.user)
      setShowAuth(false)
      setAuthForm({ name: '', email: '', password: '' })
      setAuthMessage('')
    } catch (err) {
      setAuthMessage(err.message)
    } finally {
      setBusy(false)
    }
  }

  const logout = () => {
    localStorage.removeItem('krikbuzz_token')
    setToken('')
    setUser(null)
    setLeaderboard([])
    setChat([])
  }

  // Prediction leaderboard
  const loadLeaderboard = useCallback(async () => {
    if (!matchId) {
      setLeaderboard([])
      setLeaderboardError('Select a match to view its leaderboard.')
      return
    }

    if (!token) {
      setLeaderboard([])
      setLeaderboardError('Please login to view the leaderboard.')
      return
    }

    setLeaderboardLoading(true)
    setLeaderboardError('')

    try {
      // Disable browser caching so the refresh button always requests fresh data.
      const data = await api(
        `/api/matches/${matchId}/leaderboard`,
        { cache: 'no-store' },
        token
      )

      const rows = Array.isArray(data)
        ? data
        : Array.isArray(data.leaderboard)
          ? data.leaderboard
          : []

      setLeaderboard(rows)
      setLeaderboardUpdatedAt(new Date())
    } catch (err) {
      setLeaderboardError(err.message || 'Unable to refresh leaderboard.')
    } finally {
      setLeaderboardLoading(false)
    }
  }, [matchId, token])

  useEffect(() => {
    loadLeaderboard()
    const timer = setInterval(loadLeaderboard, 10000)
    return () => clearInterval(timer)
  }, [loadLeaderboard])

  const submitPrediction = async event => {
    event.preventDefault()

    if (!token) {
      setShowAuth(true)
      setPredictionMessage('Please login to submit a prediction.')
      return
    }

    setBusy(true)
    setPredictionMessage('')

    try {
      await api(`/api/matches/${matchId}/predictions`, {
        method: 'POST',
        body: JSON.stringify({
          innings: match.currentInnings || 1,
          over: nextOver,
          bucket: prediction,
        }),
      }, token)

      setPredictionMessage(`Prediction submitted for over ${nextOver + 1}.`)
    } catch (err) {
      setPredictionMessage(err.message)
    } finally {
      setBusy(false)
    }
  }

  // Fan chat
  const loadChat = useCallback(async () => {
    if (!matchId || !token) return

    try {
      const data = await api(`/api/matches/${matchId}/chat`, {}, token)
      setChat(data.messages || [])
    } catch {
      // Chat may not be available until authentication.
    }
  }, [matchId, token])

  useEffect(() => {
    if (!token || !matchId) return
    loadChat()
    const timer = setInterval(loadChat, 4000)
    return () => clearInterval(timer)
  }, [token, matchId, loadChat])

  
  const sendChat = async event => {
    event.preventDefault()
    if (sendingChat || !chatText.trim()) return

    if (!token) {
      setShowAuth(true)
      return
    }

    setSendingChat(true)
    try {
      await api(`/api/matches/${matchId}/chat`, {
        method: 'POST',
        body: JSON.stringify({ text: chatText }),
      }, token)

      setChatText('')
      await loadChat()
    } catch (err) {
      setError(err.message)
    } finally {
      setSendingChat(false)
    }
  }

  // Ask KRIK
  const askMatch = async event => {
    event.preventDefault()
    if (!askQuestion.trim()) return

    if (!token) {
      setShowAuth(true)
      setAskAnswer('Please login to ask a match question.')
      return
    }

    setBusy(true)
    setAskAnswer('Thinking...')

    try {
      const data = await api(`/api/matches/${matchId}/ask`, {
        method: 'POST',
        body: JSON.stringify({ question: askQuestion }),
      }, token)

      setAskAnswer(data.answer || 'No answer was returned.')
    } catch (err) {
      setAskAnswer(err.message)
    } finally {
      setBusy(false)
    }
  }

  const formatBall = ball => {
    if (ball.wicket) return 'W'
    if (ball.totalRuns !== undefined) return String(ball.totalRuns)
    return String(ball.runs ?? 0)
  }

  // Team fields may be strings or objects such as { name, shortName }.
  const getTeamName = team => {
    if (typeof team === 'string') return team
    if (team && typeof team === 'object') {
      return team.shortName || team.name || 'TBD'
    }
    return 'TBD'
  }

  const teamA = getTeamName(
    match?.teamA || match?.team1 || match?.team1Name || 'INDIA'
  )
  const teamB = getTeamName(
    match?.teamB || match?.team2 || match?.team2Name || 'AUSTRALIA'
  )

  return (
    <main className="min-h-screen bg-[#0b100d] text-white">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0b100d]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <a href="#" className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-400/10 p-2">
              <Activity className="text-emerald-400" size={25} />
            </div>
            <div>
              <div className="text-xl font-black tracking-wider">
                KRIK<span className="text-emerald-400">BUZZ</span>
              </div>
              <div className="text-[9px] tracking-[0.3em] text-gray-500">
                LIVE CRICKET INTELLIGENCE
              </div>
            </div>
          </a>

          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-2 text-xs text-gray-400 sm:flex">
              <span className={`h-2 w-2 rounded-full ${connected ? 'bg-emerald-400' : 'bg-yellow-400'}`} />
              {connected ? 'LIVE CONNECTED' : 'CONNECTING'}
            </span>

            {user ? (
              <button onClick={logout} className="flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-sm hover:border-emerald-400/40">
                <LogOut size={16} /> Logout
              </button>
            ) : (
              <button onClick={() => setShowAuth(true)} className="flex items-center gap-2 rounded-xl bg-emerald-400 px-4 py-2 text-sm font-bold text-black hover:bg-emerald-300">
                <LogIn size={16} /> Login
              </button>
            )}
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden border-b border-white/10">
        <div className="pointer-events-none absolute -right-40 -top-40 h-96 w-96 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-5 py-12 md:py-16">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/5 px-4 py-2 text-xs font-semibold tracking-widest text-emerald-300">
            <CircleDot size={13} /> THE NEXT GENERATION OF CRICKET
          </div>

          <div className="grid items-center gap-10 md:grid-cols-2">
            <div>
              <h1 className="text-5xl font-black leading-tight md:text-7xl">
                Cricket is
                <span className="block text-emerald-400">more than</span>
                a score.
              </h1>
              <p className="mt-5 max-w-lg leading-8 text-gray-400">
                Every ball tells a story. Follow the live action, predict the
                next over and connect with cricket fans.
              </p>
              <a href="#match" className="mt-7 inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-6 py-3 font-bold text-black hover:bg-emerald-300">
                Enter Match Centre <ChevronRight size={18} />
              </a>
            </div>

            <div className="rounded-3xl border border-white/10 bg-[#121a14] p-6 md:p-8">
              <div className="mb-6 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold tracking-widest text-emerald-300">
                  <Radio size={16} /> LIVE MATCH CENTRE
                </div>
                <span className="rounded-full bg-emerald-400/10 px-3 py-1 text-xs text-emerald-300">
                  {match?.status?.toUpperCase() || 'MATCH'}
                </span>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#0b100d] p-5">
                <div className="mb-5 flex items-center justify-between text-xs text-gray-500">
                  <span>{match?.name || 'Krikbuzz Demo Match'}</span>
                  <span>{match?.format || 'T20'}</span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs text-gray-400">{teamA}</div>
                    <div className="mt-1 text-4xl font-black tabular-nums">
                      {score.runs}/{score.wickets}
                    </div>
                    <div className="mt-1 text-xs text-gray-500">
                      {score.overs} overs
                    </div>
                  </div>

                  <div className="text-center text-xs text-gray-500">
                    <div>INNINGS</div>
                    <div className="mt-1 text-emerald-400">
                      {match?.currentInnings || 1}
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-xs text-gray-400">{teamB}</div>
                    <div className="mt-1 text-4xl font-black">--/--</div>
                    <div className="mt-1 text-xs text-gray-500">Yet to bat</div>
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3 border-t border-white/10 pt-5">
                  <div>
                    <div className="text-xs text-gray-500">RUN RATE</div>
                    <div className="mt-1 text-xl font-bold">{score.runRate}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500">BALLS</div>
                    <div className="mt-1 text-xl font-bold">{score.legalBalls}</div>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between text-xs text-gray-400">
                <span>Recent deliveries</span>
                <span className="text-emerald-400">Newest first</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {latestBalls.length ? latestBalls.slice(0, 6).reverse().map(ball => (
                  <div key={ball.seq} className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold ${
                    ball.wicket ? 'bg-red-500/20 text-red-400' :
                    [4, 6].includes(ball.totalRuns ?? ball.runs) ? 'bg-emerald-400 text-black' :
                    'bg-white/10 text-gray-300'
                  }`}>
                    {formatBall(ball)}
                  </div>
                )) : (
                  <span className="text-xs text-gray-600">Waiting for deliveries...</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="match" className="mx-auto max-w-7xl px-5 py-12">
        <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs font-bold tracking-[0.25em] text-emerald-400">MATCH CONTROL ROOM</div>
            <h2 className="mt-2 text-3xl font-black">Live experience</h2>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={matchId || ''}
              onChange={event => setMatch(matches.find(item => item._id === event.target.value) || null)}
              className="max-w-52 rounded-xl border border-white/10 bg-[#121a14] px-3 py-3 text-sm text-white"
            >
              {matches.map(item => (
                <option key={item._id} value={item._id}>
                  {item.name || 'Live match'}
                </option>
              ))}
            </select>
            <button onClick={loadMatches} className="rounded-xl border border-white/10 p-3 text-gray-300 hover:text-emerald-400" title="Refresh matches">
              <RefreshCw size={17} />
            </button>
          </div>
        </div>

        {loading && (
          <p role="status" aria-live="polite" className="text-gray-400">
            Loading matches...
          </p>
        )}
        {error && (
          <p role="alert" className="mb-5 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
            {error}
          </p>
        )}
        {!loading && !matches.length && (
          <div className="rounded-2xl border border-white/10 bg-[#121a14] p-6 text-gray-400">
            No matches found. Start or create the demo match from your backend.
          </div>
        )}

        <div className="grid gap-5 lg:grid-cols-2">
          <section className="rounded-2xl border border-white/10 bg-[#121a14] p-6">
            <div className="mb-5 flex items-center gap-2">
              <Radio className="text-emerald-400" size={20} />
              <h3 className="text-lg font-bold">Ball-by-ball feed</h3>
            </div>

            <div className="max-h-96 space-y-3 overflow-y-auto" aria-label="Live ball-by-ball commentary" aria-live="polite" aria-relevant="additions">
              {latestBalls.length ? latestBalls.map(ball => (
                <div key={ball.seq} className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.025] p-3">
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-black ${
                    ball.wicket ? 'bg-red-500/20 text-red-400' :
                    [4, 6].includes(ball.totalRuns ?? ball.runs) ? 'bg-emerald-400 text-black' :
                    'bg-white/10 text-white'
                  }`}>
                    {formatBall(ball)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold">
                      {ball.over}.{ball.ball}
                      <span className="ml-2 text-xs text-gray-500">SEQ {ball.seq}</span>
                    </div>
                    <p className="mt-1 text-sm text-gray-400">
                      {ball.commentary || 'Delivery recorded'}
                    </p>
                  </div>
                </div>
              )) : (
                <p className="py-8 text-center text-sm text-gray-500">
                  Waiting for the first delivery...
                </p>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-white/10 bg-[#121a14] p-6">
            <div className="mb-5 flex items-center gap-2">
              <Target className="text-emerald-400" size={20} />
              <h3 className="text-lg font-bold">Prediction Arena</h3>
            </div>

            <p className="text-sm leading-6 text-gray-400">
              Predict the total runs in the next over and earn points for accurate predictions.
            </p>

            <div className="mt-5 rounded-xl bg-white/[0.03] p-4">
              <div className="text-xs text-gray-500">PREDICTING FOR</div>
              <div className="mt-1 text-xl font-black">
                Over {nextOver + 1}
              </div>
            </div>

            <form onSubmit={submitPrediction} className="mt-5 space-y-4">
              <label className="block text-sm font-semibold">Expected runs</label>
              <div className="grid grid-cols-3 gap-2">
                {['0-5', '6-10', '11+'].map(bucket => (
                  <button
                    type="button"
                    key={bucket}
                    onClick={() => setPrediction(bucket)}
                    className={`rounded-xl border py-3 text-sm font-bold ${
                      prediction === bucket
                        ? 'border-emerald-400 bg-emerald-400 text-black'
                        : 'border-white/10 bg-white/5 text-gray-300'
                    }`}
                  >
                    {bucket}
                  </button>
                ))}
              </div>

              <button disabled={busy || !matchId} className="w-full rounded-xl bg-emerald-400 py-3 font-bold text-black hover:bg-emerald-300 disabled:opacity-50">
                Submit prediction
              </button>
            </form>

            {predictionMessage && (
              <p className="mt-3 text-sm text-emerald-300">{predictionMessage}</p>
            )}

            <div className="mt-7 border-t border-white/10 pt-5">
              <div className="mb-4 flex items-center gap-2">
                <Trophy size={18} className="text-emerald-400" />
                <h4 className="font-bold">Leaderboard</h4>
              </div>
              {leaderboardLoading && !leaderboard.length && (
                <p className="text-sm text-gray-400">Loading leaderboard...</p>
              )}

              {leaderboard.length ? leaderboard.slice(0, 5).map((item, index) => (
                <div key={item.userId || index} className="flex items-center justify-between border-b border-white/5 py-3 text-sm">
                  <span className="text-gray-300">
                    <span className="mr-3 text-emerald-400">#{index + 1}</span>
                    {item.name || 'Fan'}
                  </span>
                  <span className="font-bold text-white">{Number(item.points) || 0} pts</span>
                </div>
              )) : (
                !leaderboardLoading && (
                  <p className="text-sm text-gray-500">
                    {leaderboardError ? 'Leaderboard could not be loaded.' : 'No scored predictions yet.'}
                  </p>
                )
              )}

              {leaderboardError && (
                <p className="mt-2 text-xs text-red-400">{leaderboardError}</p>
              )}

              {leaderboardUpdatedAt && (
                <p className="mt-2 text-[10px] text-gray-600">
                  Updated {leaderboardUpdatedAt.toLocaleTimeString()}
                </p>
              )}

              <button
                type="button"
                onClick={loadLeaderboard}
                disabled={leaderboardLoading}
                className="mt-3 text-xs text-emerald-400 hover:text-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {leaderboardLoading ? 'Refreshing...' : 'Refresh leaderboard'}
              </button>
            </div>
          </section>

          <section className="rounded-2xl border border-white/10 bg-[#121a14] p-6">
            <div className="mb-5 flex items-center gap-2">
              <MessageCircle className="text-emerald-400" size={20} />
              <h3 className="text-lg font-bold">FanVerse</h3>
              <span className="ml-auto text-xs text-gray-500">Community chat</span>
            </div>

            <div className="mb-4 flex h-64 flex-col gap-3 overflow-y-auto rounded-xl bg-[#0b100d] p-4">
              {chat.length ? chat.map((item, index) => (
                <div key={item._id || index}>
                  <div className="text-xs font-bold text-emerald-400">
                    {item.userId?.name || 'Fan'}
                  </div>
                  <p className="mt-1 break-words text-sm text-gray-300">{item.text}</p>
                </div>
              )) : (
                <p className="m-auto text-sm text-gray-600">
                  Login and start the conversation.
                </p>
              )}
            </div>

            <form onSubmit={sendChat} className="flex gap-2">
              <input
                value={chatText}
                disabled={sendingChat}
                onChange={event => setChatText(event.target.value)}
                maxLength={500}
                aria-label="Write a match chat message"
                placeholder="Share your match reaction..."
                className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#0b100d] px-4 py-3 text-sm outline-none focus:border-emerald-400"
              />
              <button disabled={sendingChat} className="rounded-xl bg-emerald-400 px-4 text-black hover:bg-emerald-300" aria-label="Send message">
                <Send size={18} />
              </button>
            </form>
            <p className="mt-2 text-xs text-gray-600">
              Messages refresh automatically. Keep it respectful.
            </p>
          </section>

          <section className="rounded-2xl border border-white/10 bg-[#121a14] p-6">
            <div className="mb-5 flex items-center gap-2">
              <BrainCircuit className="text-emerald-400" size={21} />
              <h3 className="text-lg font-bold">Ask KRIK AI</h3>
              <span className="ml-auto rounded-full bg-emerald-400/10 px-3 py-1 text-[10px] text-emerald-300">
                MATCH DATA
              </span>
            </div>

            <p className="text-sm leading-6 text-gray-400">
              Ask about the current innings, score, wickets, run rate or latest delivery.
            </p>

            <form onSubmit={askMatch} className="mt-5 space-y-3">
              <input
                value={askQuestion}
                onChange={event => setAskQuestion(event.target.value)}
                maxLength={300}
                aria-label="Ask a question about the current match"
                placeholder="Example: What is the current score?"
                className="w-full rounded-xl border border-white/10 bg-[#0b100d] px-4 py-3 text-sm outline-none focus:border-emerald-400"
              />
              <button disabled={busy || !matchId} className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 py-3 font-bold text-black hover:bg-emerald-300 disabled:opacity-50">
                <Zap size={17} /> Ask question
              </button>
            </form>

            {askAnswer && (
              <div className="mt-4 rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-4">
                <div className="mb-2 flex items-center gap-2 text-xs font-bold text-emerald-300">
                  <ShieldCheck size={15} /> KRIK RESPONSE
                </div>
                <p className="text-sm leading-6 text-gray-200">{askAnswer}</p>
              </div>
            )}
          </section>
        </div>
      </section>

      <section className="border-t border-white/10 bg-[#0e1510]">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-5 py-9 sm:flex-row sm:items-center">
          <div>
            <div className="text-xl font-black tracking-wider">
              KRIK<span className="text-emerald-400">BUZZ</span> LIVE
            </div>
            <p className="mt-1 text-xs text-gray-500">Cricket. Live. Connected.</p>
          </div>
          <p className="text-xs text-gray-600">
            Real-time match data Â· Fan predictions Â· Match intelligence
          </p>
        </div>
      </section>

      {showAuth && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#121a14] p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-2xl font-black">
                {authMode === 'login' ? 'Welcome back' : 'Create account'}
              </h2>
              <button onClick={() => setShowAuth(false)} className="text-2xl text-gray-500 hover:text-white">Ã—</button>
            </div>

            <div className="mb-5 grid grid-cols-2 rounded-xl bg-black/30 p-1">
              <button onClick={() => { setAuthMode('login'); setAuthMessage('') }} className={`rounded-lg py-2 text-sm font-bold ${authMode === 'login' ? 'bg-emerald-400 text-black' : 'text-gray-400'}`}>
                Login
              </button>
              <button onClick={() => { setAuthMode('signup'); setAuthMessage('') }} className={`rounded-lg py-2 text-sm font-bold ${authMode === 'signup' ? 'bg-emerald-400 text-black' : 'text-gray-400'}`}>
                Sign up
              </button>
            </div>

            <form onSubmit={submitAuth} className="space-y-3">
              {authMode === 'signup' && (
                <input
                  required
                  value={authForm.name}
                  onChange={event => setAuthForm({ ...authForm, name: event.target.value })}
                  placeholder="Your name"
                  className="w-full rounded-xl border border-white/10 bg-[#0b100d] px-4 py-3 text-sm outline-none focus:border-emerald-400"
                />
              )}
              <input
                required
                type="email"
                value={authForm.email}
                onChange={event => setAuthForm({ ...authForm, email: event.target.value })}
                placeholder="Email address"
                className="w-full rounded-xl border border-white/10 bg-[#0b100d] px-4 py-3 text-sm outline-none focus:border-emerald-400"
              />
              <input
                required
                type="password"
                minLength={6}
                value={authForm.password}
                onChange={event => setAuthForm({ ...authForm, password: event.target.value })}
                placeholder="Password"
                className="w-full rounded-xl border border-white/10 bg-[#0b100d] px-4 py-3 text-sm outline-none focus:border-emerald-400"
              />

              {authMessage && (
                <p className="text-sm text-red-400">{authMessage}</p>
              )}

              <button disabled={busy} className="w-full rounded-xl bg-emerald-400 py-3 font-bold text-black hover:bg-emerald-300 disabled:opacity-50">
                {busy ? 'Please wait...' : authMode === 'login' ? 'Login' : 'Create account'}
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  )
}

export default App



