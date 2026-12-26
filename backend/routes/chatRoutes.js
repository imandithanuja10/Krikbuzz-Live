import express from 'express'
import mongoose from 'mongoose'
import { rateLimit } from 'express-rate-limit'

import Chat from '../models/Chat.js'
import Match from '../models/Match.js'
import { protect } from '../middleware/auth.js'
import { moderateChatMessage } from '../services/aiService.js'

const router = express.Router()

// Allow 5 messages per 10 seconds
const chatLimiter = rateLimit({
  windowMs: 10 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'Too many messages. Please wait a few seconds.',
  },
})

// Fallback moderation when Gemini is unavailable
const blockedWords = [
  'kill yourself',
  'hate speech',
  'racial slur',
]

const moderateMessage = (text) => {
  const normalized = text.toLowerCase()

  return blockedWords.some((word) =>
    normalized.includes(word)
  )
}

// POST: Send chat message
router.post('/:id/chat', protect, chatLimiter, async (req, res) => {
  try {
    const { id } = req.params
    const { text } = req.body

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: 'Invalid match ID',
      })
    }

    if (
      typeof text !== 'string' ||
      !text.trim() ||
      text.length > 500
    ) {
      return res.status(400).json({
        message: 'Message must contain 1 to 500 characters',
      })
    }

    // Try AI moderation first
    const aiDecision = await moderateChatMessage(text.trim())

    // Use keyword moderation if AI is unavailable
    const isBlocked =
      aiDecision === null
        ? moderateMessage(text)
        : aiDecision

    if (isBlocked) {
      return res.status(422).json({
        message: 'Your message was blocked by chat moderation',
      })
    }

    const match = await Match.findById(id)

    if (!match) {
      return res.status(404).json({
        message: 'Match not found',
      })
    }

    const message = await Chat.create({
      matchId: match._id,
      userId: req.user._id,
      userName: req.user.name,
      text: text.trim(),
    })

    const populatedMessage = await Chat.findById(message._id)
      .populate('userId', 'name')

    return res.status(201).json({
      message: 'Chat message sent',
      chat: populatedMessage,
    })
  } catch (error) {
    console.error('Chat error:', error.message)

    return res.status(500).json({
      message: 'Unable to send chat message',
    })
  }
})

// GET: Fetch latest 50 chat messages
router.get('/:id/chat', protect, async (req, res) => {
  try {
    const { id } = req.params

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: 'Invalid match ID',
      })
    }

    const match = await Match.findById(id)

    if (!match) {
      return res.status(404).json({
        message: 'Match not found',
      })
    }

    const messages = await Chat.find({ matchId: id })
      .sort({ createdAt: -1 })
      .limit(50)
      .populate('userId', 'name')
      .lean()

    return res.json({
      messages: messages.reverse(),
    })
  } catch (error) {
    console.error('Chat fetch error:', error.message)

    return res.status(500).json({
      message: 'Unable to load chat',
    })
  }
})

export default router