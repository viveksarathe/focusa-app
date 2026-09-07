const mongoose = require('mongoose')
const GroupModel = require('../models/Group')
const GroupMembershipModel = require('../models/GroupMembership')
const FocusSessionModel = require('../models/FocusSession')


const createGroup = async (req, res) => {
    try {
        const { name, description } = req.body

        if (!name || !name.trim()) {
            return res.status(400).send({ message: 'Group name is required' })
        }

        const group = new GroupModel({
            name,
            description,
            owner: req.userId
        })

        await group.save()

        await GroupMembershipModel.create({
            user: req.userId,
            group: group._id,
            role: 'owner'
        })

        res.status(201).send({ message: 'Group created successfully', group })
    } catch (err) {
        console.log(err)
        res.status(500).send({ message: 'Internal server error' })
    }
}

const getStudyingNowCount = async (groupId) => {
    const memberUserIds = await GroupMembershipModel
        .find({ group: groupId })
        .distinct('user')

    return FocusSessionModel.countDocuments({
        userId: { $in: memberUserIds },
        status: 'active'
    })
}

const myGroups = async (req, res) => {
    try {
        const memberships = await GroupMembershipModel.find({ user: req.userId }).populate('group')

        const groups = await Promise.all(
            memberships
                .filter((m) => m.group)
                .map(async (m) => {
                    const memberCount = await GroupMembershipModel.countDocuments({ group: m.group._id })
                    const studyingNow = await getStudyingNowCount(m.group._id)

                    return {
                        ...m.group.toObject(),
                        role: m.role,
                        joinedAt: m.joinedAt,
                        memberCount,
                        studyingNow
                    }
                })
        )

        res.status(200).send({ message: 'OK', groups })
    } catch (err) {
        console.log(err)
        res.status(500).send({ message: 'Internal server error' })
    }
}

const getGroup = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).send({ message: 'Invalid group id' })
        }

        const group = await GroupModel.findById(req.params.id)

        if (!group) {
            return res.status(404).send({ message: 'Group not found' })
        }

        const membership = await GroupMembershipModel.findOne({
            group: group._id,
            user: req.userId
        })

        if (!membership) {
            return res.status(403).send({ message: 'You must be a member of this group to view its details' })
        }

        const memberCount = await GroupMembershipModel.countDocuments({ group: group._id })
        const studyingNow = await getStudyingNowCount(group._id)

        res.status(200).send({
            message: 'OK',
            group: {
                ...group.toObject(),
                memberCount,
                studyingNow,
                role: membership.role
            }
        })
    } catch (err) {
        console.log(err)
        res.status(500).send({ message: 'Internal server error' })
    }
}

const joinGroup = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).send({ message: 'Invalid group id' })
        }

        const group = await GroupModel.findById(req.params.id)

        if (!group) {
            return res.status(404).send({ message: 'Group not found' })
        }

        const existingMembership = await GroupMembershipModel.findOne({
            group: group._id,
            user: req.userId
        })

        if (existingMembership) {
            return res.status(400).send({ message: 'You are already a member of this group' })
        }

        const membership = await GroupMembershipModel.create({
            user: req.userId,
            group: group._id,
            role: 'member'
        })

        res.status(201).send({ message: 'Joined group successfully', membership })
    } catch (err) {
        console.log(err)
        res.status(500).send({ message: 'Internal server error' })
    }
}

const leaveGroup = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).send({ message: 'Invalid group id' })
        }

        const membership = await GroupMembershipModel.findOne({
            group: req.params.id,
            user: req.userId
        })

        if (!membership) {
            return res.status(404).send({ message: 'You are not a member of this group' })
        }

        if (membership.role === 'owner') {
            return res.status(400).send({
                message: 'The owner cannot leave the group. Delete the group instead.'
            })
        }

        await GroupMembershipModel.deleteOne({ _id: membership._id })

        res.status(200).send({ message: 'Left group successfully' })
    } catch (err) {
        console.log(err)
        res.status(500).send({ message: 'Internal server error' })
    }
}

const deleteGroup = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).send({ message: 'Invalid group id' })
        }

        const group = await GroupModel.findById(req.params.id)

        if (!group) {
            return res.status(404).send({ message: 'Group not found' })
        }

        if (group.owner.toString() !== req.userId) {
            return res.status(403).send({ message: 'Only the owner can delete this group' })
        }

        await GroupMembershipModel.deleteMany({ group: group._id })
        await GroupModel.deleteOne({ _id: group._id })

        res.status(200).send({ message: 'Group deleted successfully' })
    } catch (err) {
        console.log(err)
        res.status(500).send({ message: 'Internal server error' })
    }
}

const getMembers = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).send({ message: 'Invalid group id' })
        }

        const group = await GroupModel.findById(req.params.id)

        if (!group) {
            return res.status(404).send({ message: 'Group not found' })
        }

        const requesterMembership = await GroupMembershipModel.findOne({
            group: group._id,
            user: req.userId
        })

        if (!requesterMembership) {
            return res.status(403).send({ message: 'You must be a member of this group to view its members' })
        }

        const memberships = await GroupMembershipModel
            .find({ group: group._id })
            .populate('user', 'username email')
            .sort({ joinedAt: 1 })

        const memberUserIds = memberships.filter((m) => m.user).map((m) => m.user._id)

        const activeSessions = await FocusSessionModel
            .find({ userId: { $in: memberUserIds }, status: { $in: ['active', 'paused'] } })
            .populate({
                path: 'taskId',
                select: 'title subjectId',
                populate: { path: 'subjectId', select: 'name' }
            })

        const sessionByUserId = new Map(
            activeSessions.map((session) => [session.userId.toString(), session])
        )

        const members = memberships
            .filter((m) => m.user)
            .map((m) => {
                const session = sessionByUserId.get(m.user._id.toString())

                let focus = { status: 'offline', task: null, elapsedSeconds: 0 }

                if (session) {
                    let elapsedSeconds = (new Date() - session.startedAt) / 1000 - (session.pausedDuration || 0)
                    if (session.status === 'paused' && session.pausedAt) {
                        elapsedSeconds -= (new Date() - session.pausedAt) / 1000
                    }

                    focus = {
                        status: session.status,
                        task: {
                            _id: session.taskId._id,
                            title: session.taskId.title,
                            subject: session.taskId.subjectId?.name || null
                        },
                        elapsedSeconds: Math.max(0, Math.round(elapsedSeconds))
                    }
                }

                return {
                    userId: m.user._id,
                    username: m.user.username,
                    email: m.user.email,
                    role: m.role,
                    joinedAt: m.joinedAt,
                    focus
                }
            })

        res.status(200).send({ message: 'OK', members })
    } catch (err) {
        console.log(err)
        res.status(500).send({ message: 'Internal server error' })
    }
}

module.exports = {
    createGroup,
    myGroups,
    getGroup,
    joinGroup,
    leaveGroup,
    deleteGroup,
    getMembers
}
