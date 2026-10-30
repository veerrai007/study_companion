import mongoose from "mongoose";

export interface IQuizAnswer {
  questionId?: mongoose.Types.ObjectId;
  userAnswer?: string;
  isCorrect?: boolean;
  timeTaken?: number;
}

export interface IQuizAttempt {
  attemptNumber?: number;
  startedAt?: Date;
  completedAt?: Date;
  answers?: IQuizAnswer[];
  score?: {
    correct?: number;
    total?: number;
    percentage?: number;
  };
  timeSpent?: number;
  feedback?: string;
}

export const questionSchema = new mongoose.Schema({
  question: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['multiple-choice', 'true-false', 'fill-in-the-blank', 'short-answer'],
    required: true
  },
  options: [String], // For multiple choice
  correctAnswer: {
    type: String,
    required: true
  },
  explanation: { type: String },
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],
    default: 'medium'
  },
  points: {
    type: Number,
    default: 1
  },
  topic: { 
    type: String 
  } // Which topic/section this question covers
});

export const quizSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  document: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Document',
    required: true
  },
  topic: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String
  },
  subject: {
    type: String
  },
  questions: [questionSchema],

  // Quiz attempts/results
  attempts: [{
    attemptNumber: Number,
    startedAt: { type: Date, default: Date.now },
    completedAt: Date,
    answers: [{
      questionId: mongoose.Schema.Types.ObjectId,
      userAnswer: String,
      isCorrect: Boolean,
      timeTaken: Number // seconds
    }],
    score: {
      correct: Number,
      total: Number,
      percentage: Number
    },
    timeSpent: Number, // total time in seconds
    feedback: String // AI-generated feedback
  }],

  // Analytics
  totalAttempts: { type: Number, default: 0 },
  averageScore: { type: Number, default: 0 },
  bestScore: { type: Number, default: 0 },

  isActive: { type: Boolean, default: true }
}, {
  timestamps: true
});

// Indexes for high performance queries
quizSchema.index({ user: 1, createdAt: -1 });
quizSchema.index({ document: 1, createdAt: -1 });
quizSchema.index({ user: 1, document: 1 });

const QuizModel = mongoose.models.Quiz || mongoose.model('Quiz', quizSchema);

export default QuizModel;