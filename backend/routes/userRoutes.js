
import express from 'express'
import { protect } from '../middleware/auth.js'

const router = express.Router()

// Get logged-in user's profile
router.get('/me', protect, async (req, res) => {
  try {
    res.status(200).json({
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
      },
    })
  } catch (error) {
    res.status(500).json({
      message: 'Unable to fetch profile',
    })
  }
})

export default router
