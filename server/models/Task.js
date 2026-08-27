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
    }

})

const TaskModel = mongoose.model('Task', TaskSchema)

module.exports = TaskModel