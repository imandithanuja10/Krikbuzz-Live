
import mongoose from 'mongoose'

const ballSchema = new mongoose.Schema({
  matchId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Match',
    required: true,
    index: true,
  },
  cycle: {
    type: Number,
    default: 1,
    min: 1,
  },
  innings: {
    type: Number,
    required: true,
  },
  seq: {
    type: Number,
    required: true,
  },
  over: {
    type: Number,
    required: true,
  },
  ball: {
    type: Number,
    required: true,
  },
  batter: {
    type: String,
    required: true,
  },
  bowler: {
    type: String,
    required: true,
  },
  runs: {
    type: Number,
    default: 0,
  },
  extras: {
    type: Number,
    default: 0,
  },
  totalRuns: {
    type: Number,
    required: true,
  },
  wicket: {
    type: Boolean,
    default: false,
  },
  wicketType: {
    type: String,
    default: null,
  },
  commentary: {
    type: String,
    default: '',
  },
}, {
  timestamps: true,
})

ballSchema.index(
  { matchId: 1, seq: 1 },
  { unique: true }
)

ballSchema.index({
  matchId: 1,
  cycle: 1,
  innings: 1,
  seq: 1,
})

const Ball = mongoose.model('Ball', ballSchema)

export default Ball
