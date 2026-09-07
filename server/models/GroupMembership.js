const mongoose = require('mongoose')

const GroupMembershipSchema = new mongoose.Schema({

    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },

    group: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Group',
        required: true
    },

    role: {
        type: String,  
        enum: ['owner', 'member'],
        default: 'member'
    },

    joinedAt: {
        type: Date,
        default: Date.now
    }

})

// A user can only hold one membership per group.
GroupMembershipSchema.index({ user: 1, group: 1 }, { unique: true })

const GroupMembershipModel = mongoose.model('GroupMembership', GroupMembershipSchema)

module.exports = GroupMembershipModel
