const mongoose = require('mongoose')

const TaskSchema = new mongoose.Schema({

    title: {
        type: String,
        required: true,
        trim: true
    },

    description: {
        type: String,
        trim: true
    },

    subject: {
        type: String,
        required: true,
        trim: true
    },

    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },

    totalTime: {
        type: Number,
        default: 0
    },

    priority: {
        type: String,
        enum: ['HIGH', 'MEDIUM', 'LOW'],
        default: 'MEDIUM'
    },

    completed: {
        type: Boolean,
        default: false
    },

    completedAt: {
        type: Date
    }

})

const TaskModel = mongoose.model('Task', TaskSchema)

module.exports = TaskModel