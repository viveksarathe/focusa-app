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
    const endedAt = new Date()

    let pausedDuration = session.pausedDuration || 0
    if (session.status === 'paused' && session.pausedAt) {
        pausedDuration += (endedAt - session.pausedAt) / 1000
    }

    const duration = Math.max(0, Math.round((endedAt - session.startedAt) / 1000 - pausedDuration))

    session.status = 'completed'
    session.endedAt = endedAt
    session.pausedDuration = pausedDuration
    session.pausedAt = undefined
    session.duration = duration
    await session.save()

    await TaskModel.findByIdAndUpdate(session.taskId, { $inc: { totalTime: duration } })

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
            status: { $in: ['active', 'paused'] }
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

        await finalizeSession(session)

        res.status(200).send({ message: 'Focus session stopped', session })

        emitFocusChanged(req.userId)
    } catch (err) {
        console.log(err)
        res.status(500).send({ message: 'Internal server error' })
    }
}

const getActiveSession = async (req, res) => {
    try {
        const session = await FocusSessionModel
            .findOne({ userId: req.userId, status: { $in: ['active', 'paused'] } })
            .populate({
                path: 'taskId',
                select: 'title subjectId',
                populate: { path: 'subjectId', select: 'name' }
            })

        if (!session) {
            return res.status(200).send({ message: 'OK', session: null })
        }

        let elapsedSeconds = (new Date() - session.startedAt) / 1000 - (session.pausedDuration || 0)
        if (session.status === 'paused' && session.pausedAt) {
            elapsedSeconds -= (new Date() - session.pausedAt) / 1000
        }

        res.status(200).send({
            message: 'OK',
            session: {
                _id: session._id,
                status: session.status,
                task: {
                    _id: session.taskId._id,
                    title: session.taskId.title,
                    subject: session.taskId.subjectId?.name || null
                },
                elapsedSeconds: Math.max(0, Math.round(elapsedSeconds))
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
    getActiveSession
}

