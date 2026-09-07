const mongoose = require('mongoose')

const SubjectSchema = new mongoose.Schema({

    name: {
        type: String,
        required: true,
        trim: true
    },

    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    }

}, { timestamps: true })

SubjectSchema.index({ userId: 1, name: 1 }, { unique: true })

const SubjectModel = mongoose.model('Subject', SubjectSchema)

module.exports = SubjectModel
