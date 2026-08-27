const FocusSessionModel = require('../models/FocusSession')
const TaskModel = require('../models/Task')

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

module.exports = { createSession }

