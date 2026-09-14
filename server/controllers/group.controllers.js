const mongoose = require('mongoose')
const GroupModel = require('../models/Group')
const GroupMembershipModel = require('../models/GroupMembership')
const FocusSessionModel = require('../models/FocusSession')
const UserModel = require('../models/User')

const buildMemberStats = async (users, userIds, rolesMap = new Map()) => {
    const todayStart = new Date()
    todayStart.setHours(0, 0, 0, 0)

    const [activeSessions, todayCompletedSessions] = await Promise.all([
        FocusSessionModel
            .find({ userId: { $in: userIds }, status: { $in: ['active', 'paused'] } })
            .populate({
                path: 'taskId',
                select: 'title subjectId',
                populate: { path: 'subjectId', select: 'name' }
            }),
        FocusSessionModel
            .find({
                userId: { $in: userIds },
                status: 'completed',
                endedAt: { $gte: todayStart }
            })
            .populate({
                path: 'taskId',
                select: 'title subjectId',
                populate: { path: 'subjectId', select: 'name' }
            })
            .sort({ endedAt: -1 })
    ])

    const activeSessionByUserId = new Map(
        activeSessions.map((session) => [session.userId.toString(), session])
    )

    const todayDurationByUserId = new Map()
    const lastSubjectByUserId = new Map()

    for (const session of todayCompletedSessions) {
        const uid = session.userId.toString()
        const dur = session.duration || 0
        todayDurationByUserId.set(uid, (todayDurationByUserId.get(uid) || 0) + dur)
        if (!lastSubjectByUserId.has(uid) && session.taskId?.subjectId?.name) {
            lastSubjectByUserId.set(uid, session.taskId.subjectId.name)
        }
    }

    const members = users.map((u) => {
        const uid = u._id.toString()
        const session = activeSessionByUserId.get(uid)
        let activeElapsed = 0

        if (session) {
            const now = new Date()
            activeElapsed = (now - session.startedAt) / 1000 - (session.pausedDuration || 0)
            if (session.status === 'paused' && session.pausedAt) {
                activeElapsed -= (now - session.pausedAt) / 1000
            }
            activeElapsed = Math.max(0, Math.round(activeElapsed))
        }

        const totalTodaySeconds = (todayDurationByUserId.get(uid) || 0) + activeElapsed
        const isStudying = Boolean(session)
        const currentSubject = session?.taskId?.subjectId?.name || lastSubjectByUserId.get(uid) || null

        return {
            userId: u._id,
            username: u.username,
            email: u.email,
            avatar: u.avatar || '',
            level: u.level || 1,
            role: rolesMap.get(uid) || 'member',
            isStudying,
            status: session ? session.status : 'offline',
            todayDuration: totalTodaySeconds,
            subject: currentSubject,
            taskTitle: session?.taskId?.title || null,
            elapsedSeconds: activeElapsed,
            focus: {
                status: session ? session.status : 'offline',
                task: session ? {
                    _id: session.taskId?._id,
                    title: session.taskId?.title,
                    subject: session.taskId?.subjectId?.name || null
                } : null,
                elapsedSeconds: activeElapsed
            }
        }
    })

    const studying = members.filter((m) => m.isStudying).sort((a, b) => b.todayDuration - a.todayDuration)
    const offline = members.filter((m) => !m.isStudying).sort((a, b) => b.todayDuration - a.todayDuration)

    return [...studying, ...offline]
}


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
            .populate('user', 'username email avatar level')
            .sort({ joinedAt: 1 })

        const validMemberships = memberships.filter((m) => m.user)
        const users = validMemberships.map((m) => m.user)
        const userIds = users.map((u) => u._id)
        const rolesMap = new Map(validMemberships.map((m) => [m.user._id.toString(), m.role]))

        const members = await buildMemberStats(users, userIds, rolesMap)

        res.status(200).send({ message: 'OK', members })
    } catch (err) {
        console.log(err)
        res.status(500).send({ message: 'Internal server error' })
    }
}

const getGlobalMembers = async (req, res) => {
    try {
        const users = await UserModel.find({}, 'username email avatar level').limit(100)
        const userIds = users.map((u) => u._id)
        const members = await buildMemberStats(users, userIds)

        const studyingNow = members.filter((m) => m.isStudying).length

        res.status(200).send({
            message: 'OK',
            group: {
                _id: 'global',
                name: 'Global Focus',
                description: 'Everyone studying on Focusa',
                memberCount: users.length,
                studyingNow
            },
            members
        })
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
    getMembers,
    getGlobalMembers
}
