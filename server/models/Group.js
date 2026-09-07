const mongoose = require('mongoose')

const GroupSchema = new mongoose.Schema({

    name: {
        type: String,
        required: true,
        trim: true,
        maxlength: 60
    },

    description: {
        type: String,
        trim: true,
        default: ''
    },

    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    }

}, { timestamps: true })

const GroupModel = mongoose.model('Group', GroupSchema)

module.exports = GroupModel
