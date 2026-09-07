const mongoose = require('mongoose')

const FocusSessionSchema = new mongoose.Schema({

    taskId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Task',
        required: true
    },

    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },

    startedAt: {
        type: Date,
        required: true
    },

    endedAt: {
        type: Date
    },

    duration: {
        type: Number,
        default: 0
    },

    status: {
        type: String,
        enum: ['active', 'paused', 'completed'],
        default: 'completed'
    },

    pausedAt: {
        type: Date
    },

    pausedDuration: {
        type: Number,
        default: 0
    }

})

const FocusSessionModel = mongoose.model('FocusSession', FocusSessionSchema)

module.exports = FocusSessionModel


