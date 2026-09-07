const FocusSessionModel = require('../models/FocusSession')
const TaskModel = require('../models/Task')

const MIN_SESSIONS_FOR_INSIGHT = 5
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

const startOfDay = (date) => {
    const d = new Date(date)
    d.setHours(0, 0, 0, 0)
    return d
}

const dateKey = (date) => startOfDay(date).toISOString().slice(0, 10)

const getSummary = async (req, res) => {
    try {
        const range = req.query.range === 'month' ? 'month' : 'week'
        const rangeDays = range === 'month' ? 30 : 7

        const sessions = await FocusSessionModel
            .find({ userId: req.userId, status: 'completed' })
            .populate({
                path: 'taskId',
                select: 'subjectId',
                populate: { path: 'subjectId', select: 'name' }
            })
            .sort({ endedAt: 1 })

        const now = new Date()
        const todayStart = startOfDay(now)

        const weekStart = new Date(todayStart)
        weekStart.setDate(weekStart.getDate() - 6)

        const monthStart = new Date(todayStart)
        monthStart.setDate(monthStart.getDate() - 29)

        let totalToday = 0
        let totalWeek = 0
        let totalMonth = 0
        let totalAllTime = 0
        let longestSession = 0
        let sessionsToday = 0

        const dailyTotals = new Map()
        const subjectTotals = new Map()
        const hourTotals = new Array(24).fill(0)
        const dayOfWeekTotals = new Array(7).fill(0)

        for (const session of sessions) {
            const duration = session.duration || 0
            totalAllTime += duration

            const ended = new Date(session.endedAt)
            const key = dateKey(ended)
            dailyTotals.set(key, (dailyTotals.get(key) || 0) + duration)

            if (ended >= todayStart) {
                totalToday += duration
                sessionsToday += 1
            }
            if (ended >= weekStart) totalWeek += duration
            if (ended >= monthStart) totalMonth += duration

            const subject = session.taskId?.subjectId?.name || 'Unknown'
            subjectTotals.set(subject, (subjectTotals.get(subject) || 0) + duration)

            const startedAt = new Date(session.startedAt)
            hourTotals[startedAt.getHours()] += duration
            dayOfWeekTotals[startedAt.getDay()] += duration

            if (duration > longestSession) longestSession = duration
        }

        const numSessions = sessions.length
        const avgSessionSeconds = numSessions > 0 ? Math.round(totalAllTime / numSessions) : 0

        // Streak: consecutive days, walking backward from today, with at least
        // one completed session logged. Today itself is allowed to be empty
        // (the day isn't over yet) without breaking a streak built on prior days.
        let streak = 0
        {
            const cursor = new Date(todayStart)
            if (!dailyTotals.has(dateKey(cursor))) {
                cursor.setDate(cursor.getDate() - 1)
            }
            while (dailyTotals.has(dateKey(cursor))) {
                streak += 1
                cursor.setDate(cursor.getDate() - 1)
            }
        }

        const chart = []
        for (let i = rangeDays - 1; i >= 0; i--) {
            const d = new Date(todayStart)
            d.setDate(d.getDate() - i)
            const key = dateKey(d)
            chart.push({ date: key, seconds: dailyTotals.get(key) || 0 })
        }

        const heatmap = []
        for (let i = 364; i >= 0; i--) {
            const d = new Date(todayStart)
            d.setDate(d.getDate() - i)
            const key = dateKey(d)
            heatmap.push({ date: key, seconds: dailyTotals.get(key) || 0 })
        }

        const sortedSubjects = [...subjectTotals.entries()].sort((a, b) => b[1] - a[1])
        const topSubjects = sortedSubjects.slice(0, 5)
        const otherSeconds = sortedSubjects.slice(5).reduce((sum, [, seconds]) => sum + seconds, 0)

        const subjectDistribution = topSubjects.map(([subject, seconds]) => ({
            subject,
            seconds,
            percent: totalAllTime > 0 ? Math.round((seconds / totalAllTime) * 100) : 0
        }))

        if (otherSeconds > 0) {
            subjectDistribution.push({
                subject: 'Other',
                seconds: otherSeconds,
                percent: totalAllTime > 0 ? Math.round((otherSeconds / totalAllTime) * 100) : 0
            })
        }

        let mostProductiveHour = null
        let mostProductiveDay = null

        if (numSessions >= MIN_SESSIONS_FOR_INSIGHT) {
            const maxHour = hourTotals.indexOf(Math.max(...hourTotals))
            if (hourTotals[maxHour] > 0) mostProductiveHour = maxHour

            const maxDay = dayOfWeekTotals.indexOf(Math.max(...dayOfWeekTotals))
            if (dayOfWeekTotals[maxDay] > 0) mostProductiveDay = DAY_NAMES[maxDay]
        }

        const activeDaysInRange = chart.filter((d) => d.seconds > 0).length
        const consistencyPercent = Math.round((activeDaysInRange / rangeDays) * 100)

        const tasksCompleted = await TaskModel.countDocuments({ userId: req.userId, completed: true })
        const tasksCreated = await TaskModel.countDocuments({ userId: req.userId })
        const completionRate = tasksCreated > 0 ? Math.round((tasksCompleted / tasksCreated) * 100) : 0

        const dailyAverage = Math.round((range === 'week' ? totalWeek : totalMonth) / rangeDays)

        res.status(200).send({
            message: 'OK',
            range,
            totals: {
                today: totalToday,
                week: totalWeek,
                month: totalMonth,
                allTime: totalAllTime
            },
            dailyAverage,
            sessionsToday,
            tasks: {
                completed: tasksCompleted,
                created: tasksCreated,
                completionRate
            },
            streak,
            chart,
            subjectDistribution,
            productivity: {
                mostProductiveHour,
                mostProductiveDay,
                avgSessionSeconds,
                longestSessionSeconds: longestSession,
                numSessions,
                consistencyPercent
            },
            heatmap
        })
    } catch (err) {
        console.log(err)
        res.status(500).send({ message: 'Internal server error' })
    }
}

module.exports = { getSummary }
