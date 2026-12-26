
import mongoose from 'mongoose'

const matchSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  teamA: {
    name: {
      type: String,
      required: true,
    },
    shortName: {
      type: String,
      required: true,
    },
  },
  teamB: {
    name: {
      type: String,
      required: true,
    },
    shortName: {
      type: String,
      required: true,
    },
  },
  venue: {
    type: String,
    default: 'TBC',
  },
  status: {
    type: String,
    enum: ['upcoming', 'live', 'completed'],
    default: 'upcoming',
  },
  format: {
    type: String,
    enum: ['T20', 'ODI', 'TEST'],
    default: 'T20',
  },
  currentInnings: {
    type: Number,
    default: 1,
  },
  demoCycle: {
    type: Number,
    default: 1,
    min: 1,
  },
  currentOver: {
    type: Number,
    default: 0,
  },
  isDemo: {
    type: Boolean,
    default: false,
  },
}, {
  timestamps: true,
})

const Match = mongoose.model('Match', matchSchema)

export default Match
