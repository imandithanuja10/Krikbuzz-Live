import dotenv from 'dotenv'
dotenv.config()

const GEMINI_API_URL =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent'

export const generateAIResponse = async (prompt) => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('Gemini API key is missing')
  }

  const response = await fetch(
    `${GEMINI_API_URL}?key=${process.env.GEMINI_API_KEY}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: prompt }],
          },
        ],
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 250,
        },
      }),
    }
  )

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.error?.message || 'Gemini API request failed')
  }

  return data.candidates?.[0]?.content?.parts
    ?.map((part) => part.text || '')
    .join('')
    .trim() || 'AI response unavailable.'
}

export const generateBallCommentary = async (ball) => {
  const prompt = `
You are an expert cricket commentator for Krikbuzz Live.

Write one short, exciting cricket commentary line.

Use only these ball details:
Batter: ${ball.batter}
Bowler: ${ball.bowler}
Runs: ${ball.runs}
Total runs including extras: ${ball.totalRuns}
Wicket: ${ball.wicket ? 'Yes' : 'No'}
Wicket type: ${ball.wicketType || 'None'}

Rules:
- Never invent player actions or match statistics.
- If a wicket occurred, highlight the wicket.
- Keep it under 25 words.
- Return only the commentary sentence.
`

  return generateAIResponse(prompt)
}

// AI-based chat moderation
// Returns true = blocked, false = allowed, null = AI unavailable.
export const moderateChatMessage = async (text) => {
  const prompt = `
You are a strict chat safety moderator for a cricket fan platform.

Review this user message:
"${text}"

Block messages containing:
- Hate speech or targeted harassment
- Threats or encouragement of violence
- Self-harm encouragement
- Abusive or discriminatory language
- Sexual harassment

Allow normal cricket discussions, criticism, jokes, and friendly banter.

Return exactly one word:
ALLOW or BLOCK
`

  try {
    const result = await generateAIResponse(prompt)
    const decision = result.trim().toUpperCase()

    if (decision === 'ALLOW') return false
    if (decision === 'BLOCK') return true

    return null
  } catch (error) {
    console.warn(
      'AI moderation unavailable; using keyword fallback.'
    )
    return null
  }
}