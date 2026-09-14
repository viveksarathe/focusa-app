const FocusSessionModel = require('../models/FocusSession')
const TaskModel = require('../models/Task')
const { emitFocusChanged } = require('../socket')

const createSession = async (req, res) => {
    try {
        const { taskId, startedAt, endedAt, duration } = req.body

        if (!taskId || !startedAt || !endedAt || duration === undefined) {
            return res.status(400).send({
                message: 'All fields are required'
            })
        }

        const task = await TaskModel.findOne({
            _id: taskId,
            userId: req.userId
        })

        if (!task) {
            return res.status(404).send({
                message: 'Task not found'
            })
        }

        const session = new FocusSessionModel({
            taskId,
            userId: req.userId,
            startedAt,
            endedAt,
            duration
        })

        await session.save()

        task.totalTime += duration
        await task.save()

        res.status(201).send({
            message: 'Focus session saved successfully',
            session
        })

    } catch (err) {
        console.log(err)

        res.status(500).send({
            message: 'Internal server error'
        })
    }
}

const finalizeSession = async (session) => {
    const endedAt = session.endedAt || new Date()

    let pausedDuration = session.pausedDuration || 0
    if (session.status === 'paused' && session.pausedAt) {
        pausedDuration += (new Date() - session.pausedAt) / 1000
    }

    const duration = Math.max(0, Math.round((endedAt - session.startedAt) / 1000 - pausedDuration))

    session.status = 'completed'
    session.endedAt = endedAt
    session.pausedDuration = pausedDuration
    session.pausedAt = undefined
    session.graceExpiresAt = undefined
    session.duration = duration
    await session.save()

    if (session.taskId) {
        await TaskModel.findByIdAndUpdate(session.taskId, { $inc: { totalTime: duration } })
    }

    return session
}

const startSession = async (req, res) => {
    try {
        const { taskId } = req.body

        if (!taskId) {
            return res.status(400).send({ message: 'taskId is required' })
        }

        const task = await TaskModel.findOne({ _id: taskId, userId: req.userId })

        if (!task) {
            return res.status(404).send({ message: 'Task not found' })
        }

        const existingSession = await FocusSessionModel.findOne({
            userId: req.userId,
            status: { $in: ['active', 'paused', 'stopped'] }
        })

        if (existingSession) {
            await finalizeSession(existingSession)
        }

        const session = await FocusSessionModel.create({
            taskId,
            userId: req.userId,
            startedAt: new Date(),
            status: 'active'
        })

        res.status(201).send({ message: 'Focus session started', session })

        emitFocusChanged(req.userId)
    } catch (err) {
        console.log(err)
        res.status(500).send({ message: 'Internal server error' })
    }
}

const pauseSession = async (req, res) => {
    try {
        const session = await FocusSessionModel.findOne({
            _id: req.params.id,
            userId: req.userId,
            status: 'active'
        })

        if (!session) {
            return res.status(404).send({ message: 'Active session not found' })
        }

        session.status = 'paused'
        session.pausedAt = new Date()
        await session.save()

        res.status(200).send({ message: 'Focus session paused', session })

        emitFocusChanged(req.userId)
    } catch (err) {
        console.log(err)
        res.status(500).send({ message: 'Internal server error' })
    }
}

const resumeSession = async (req, res) => {
    try {
        const session = await FocusSessionModel.findOne({
            _id: req.params.id,
            userId: req.userId,
            status: 'paused'
        })

        if (!session) {
            return res.status(404).send({ message: 'Paused session not found' })
        }

        session.pausedDuration = (session.pausedDuration || 0) + (new Date() - session.pausedAt) / 1000
        session.status = 'active'
        session.pausedAt = undefined
        await session.save()

        res.status(200).send({ message: 'Focus session resumed', session })

        emitFocusChanged(req.userId)
    } catch (err) {
        console.log(err)
        res.status(500).send({ message: 'Internal server error' })
    }
}

const stopSession = async (req, res) => {
    try {
        const session = await FocusSessionModel.findOne({
            _id: req.params.id,
            userId: req.userId,
            status: { $in: ['active', 'paused'] }
        })

        if (!session) {
            return res.status(404).send({ message: 'Active session not found' })
        }

        const now = new Date()
        let pausedDuration = session.pausedDuration || 0
        if (session.status === 'paused' && session.pausedAt) {
            pausedDuration += (now - session.pausedAt) / 1000
        }

        session.status = 'stopped'
        session.endedAt = now
        session.pausedDuration = pausedDuration
        session.pausedAt = undefined
        session.graceExpiresAt = new Date(Date.now() + 5 * 60 * 1000)
        await session.save()

        res.status(200).send({ message: 'Focus session stopped (grace period active)', session })

        emitFocusChanged(req.userId)
    } catch (err) {
        console.log(err)
        res.status(500).send({ message: 'Internal server error' })
    }
}

const resumeBreakSession = async (req, res) => {
    try {
        const { breakReason } = req.body
        const session = await FocusSessionModel.findOne({
            _id: req.params.id,
            userId: req.userId,
            status: 'stopped'
        })

        if (!session) {
            return res.status(404).send({ message: 'Stopped session not found' })
        }

        const now = new Date()
        if (session.graceExpiresAt && now > session.graceExpiresAt) {
            await finalizeSession(session)
            return res.status(400).send({ message: 'Grace period has expired. Please start a new session.' })
        }

        const breakDuration = session.endedAt ? (now - session.endedAt) / 1000 : 0
        session.pausedDuration = (session.pausedDuration || 0) + Math.max(0, breakDuration)
        session.breakReason = breakReason || session.breakReason || 'Break'
        session.status = 'active'
        session.endedAt = undefined
        session.graceExpiresAt = undefined
        session.pausedAt = undefined
        await session.save()

        res.status(200).send({ message: 'Focus session resumed', session })

        emitFocusChanged(req.userId)
    } catch (err) {
        console.log(err)
        res.status(500).send({ message: 'Internal server error' })
    }
}

const endSession = async (req, res) => {
    try {
        const session = await FocusSessionModel.findOne({
            _id: req.params.id,
            userId: req.userId,
            status: { $in: ['active', 'paused', 'stopped'] }
        })

        if (!session) {
            return res.status(404).send({ message: 'Session not found' })
        }

        await finalizeSession(session)

        res.status(200).send({ message: 'Focus session ended permanently', session })

        emitFocusChanged(req.userId)
    } catch (err) {
        console.log(err)
        res.status(500).send({ message: 'Internal server error' })
    }
}

const getActiveSession = async (req, res) => {
    try {
        let session = await FocusSessionModel
            .findOne({ userId: req.userId, status: { $in: ['active', 'paused', 'stopped'] } })
            .populate({
                path: 'taskId',
                select: 'title subjectId',
                populate: { path: 'subjectId', select: 'name' }
            })

        if (!session) {
            return res.status(200).send({ message: 'OK', session: null })
        }

        const now = new Date()
        if (session.status === 'stopped') {
            if (session.graceExpiresAt && now > session.graceExpiresAt) {
                await finalizeSession(session)
                return res.status(200).send({ message: 'OK', session: null })
            }
        }

        let elapsedSeconds = 0
        if (session.status === 'stopped') {
            const end = session.endedAt || now
            elapsedSeconds = (end - session.startedAt) / 1000 - (session.pausedDuration || 0)
        } else {
            elapsedSeconds = (now - session.startedAt) / 1000 - (session.pausedDuration || 0)
            if (session.status === 'paused' && session.pausedAt) {
                elapsedSeconds -= (now - session.pausedAt) / 1000
            }
        }
        elapsedSeconds = Math.max(0, Math.round(elapsedSeconds))

        // Calculate Today's totals
        const todayStart = new Date()
        todayStart.setHours(0, 0, 0, 0)

        const todayCompletedSessions = await FocusSessionModel
            .find({
                userId: req.userId,
                status: 'completed',
                endedAt: { $gte: todayStart }
            })
            .populate({
                path: 'taskId',
                select: 'subjectId'
            })

        let totalTodaySeconds = elapsedSeconds
        let subjectTodaySeconds = elapsedSeconds
        const currentSubjectId = session.taskId?.subjectId?._id?.toString()

        for (const s of todayCompletedSessions) {
            const dur = s.duration || 0
            totalTodaySeconds += dur
            if (currentSubjectId && s.taskId?.subjectId?.toString() === currentSubjectId) {
                subjectTodaySeconds += dur
            }
        }

        const graceSecondsLeft = session.status === 'stopped' && session.graceExpiresAt
            ? Math.max(0, Math.round((session.graceExpiresAt - now) / 1000))
            : null

        res.status(200).send({
            message: 'OK',
            session: {
                _id: session._id,
                status: session.status,
                isGracePeriod: session.status === 'stopped',
                graceSecondsLeft,
                graceExpiresAt: session.graceExpiresAt,
                breakReason: session.breakReason,
                task: {
                    _id: session.taskId?._id,
                    title: session.taskId?.title,
                    subjectId: session.taskId?.subjectId?._id,
                    subject: session.taskId?.subjectId?.name || null
                },
                elapsedSeconds,
                currentSessionSeconds: elapsedSeconds,
                subjectTodaySeconds,
                totalTodaySeconds
            }
        })
    } catch (err) {
        console.log(err)
        res.status(500).send({ message: 'Internal server error' })
    }
}

module.exports = {
    createSession,
    startSession,
    pauseSession,
    resumeSession,
    stopSession,
    resumeBreakSession,
    endSession,
    getActiveSession
}

