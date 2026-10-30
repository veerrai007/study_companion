import mongoose from "mongoose";

export const documentSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    topic: {
        type: String,
        required: true
    },
    subject: {
        type: String,
        required: true
    },
    content: {
        type: String,
    },
    filePath: {
        type: String,
        required: true
    },
    originalFileName: {
        type: String
    },
    fileType: {
        type: String,
        enum: ['pdf', 'txt', 'docx', 'image'],
        required: true
    },
    summary: {
        type: String
    },
    keyPoints: {
        type: [String]
    },
    topics: {
        type: [String]
    },
    difficulty: {
        type: String,
        enum: ['beginner', 'intermediate', 'advanced'],
        default: 'intermediate'
    },
    studyTime: {
        type: Number,
        default: 0
    },
    accessCount: {
        type: Number,
        default: 0
    },
    lastAccessed: {
        type: Date
    },
    isProcessed: {
        type: Boolean,
        default: false
    },
    // State machine: pending → processing → completed | failed
    status: {
        type: String,
        enum: ['pending', 'processing', 'completed', 'failed'],
        default: 'pending',
    },
    processingError: {
        type: String
    },
    quizzes: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Quiz'
    }],
    flashcards: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Flashcard'
    }],
}, {
    timestamps: true
})

// Indexes for high performance queries
documentSchema.index({ user: 1, createdAt: -1 });
documentSchema.index({ user: 1, status: 1 });

const DocumentModel = mongoose.models.Document || mongoose.model('Document', documentSchema)

export default DocumentModel;