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

const getActivity = async (req, res) => {
    try {
        const requestedYear = req.query.year ? parseInt(req.query.year, 10) : new Date().getFullYear()

        const sessions = await FocusSessionModel
            .find({ userId: req.userId, status: { $in: ['completed', 'active', 'paused', 'stopped'] } })
            .populate({
                path: 'taskId',
                select: 'title subjectId',
                populate: { path: 'subjectId', select: 'name' }
            })
            .sort({ startedAt: 1 })

        const completedTasks = await TaskModel
            .find({ userId: req.userId, completed: true })
            .select('completedAt title')

        const yearsSet = new Set([new Date().getFullYear()])
        sessions.forEach((s) => {
            if (s.startedAt) yearsSet.add(new Date(s.startedAt).getFullYear())
            if (s.endedAt) yearsSet.add(new Date(s.endedAt).getFullYear())
        })
        const availableYears = Array.from(yearsSet).sort((a, b) => b - a)

        const activityMap = {}

        for (const session of sessions) {
            const dateObj = session.endedAt || session.startedAt || new Date()
            const sessionYear = dateObj.getFullYear()

            let duration = session.duration || 0
            const breakDuration = session.pausedDuration || 0

            if (session.status === 'active' || session.status === 'paused') {
                const now = new Date()
                let elapsed = (now - session.startedAt) / 1000 - (session.pausedDuration || 0)
                if (session.status === 'paused' && session.pausedAt) {
                    elapsed -= (now - session.pausedAt) / 1000
                }
                duration = Math.max(0, Math.round(elapsed))
            }

            if (sessionYear === requestedYear) {
                const dateKey = `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}-${String(dateObj.getDate()).padStart(2, '0')}`

                if (!activityMap[dateKey]) {
                    activityMap[dateKey] = {
                        date: dateKey,
                        studyTime: 0,
                        sessionCount: 0,
                        breakTime: 0,
                        tasksCompleted: 0,
                        subjectBreakdownMap: {}
                    }
                }

                const dayEntry = activityMap[dateKey]
                dayEntry.studyTime += duration
                dayEntry.sessionCount += 1
                dayEntry.breakTime += Math.round(breakDuration)

                const subjectName = session.taskId?.subjectId?.name || 'General Study'
                dayEntry.subjectBreakdownMap[subjectName] = (dayEntry.subjectBreakdownMap[subjectName] || 0) + duration
            }
        }

        for (const task of completedTasks) {
            if (task.completedAt) {
                const taskDate = new Date(task.completedAt)
                if (taskDate.getFullYear() === requestedYear) {
                    const dateKey = `${taskDate.getFullYear()}-${String(taskDate.getMonth() + 1).padStart(2, '0')}-${String(taskDate.getDate()).padStart(2, '0')}`
                    if (!activityMap[dateKey]) {
                        activityMap[dateKey] = {
                            date: dateKey,
                            studyTime: 0,
                            sessionCount: 0,
                            breakTime: 0,
                            tasksCompleted: 0,
                            subjectBreakdownMap: {}
                        }
                    }
                    activityMap[dateKey].tasksCompleted += 1
                }
            }
        }

        const activity = {}
        Object.keys(activityMap).forEach((dKey) => {
            const entry = activityMap[dKey]
            const subjectBreakdown = Object.entries(entry.subjectBreakdownMap)
                .map(([subject, seconds]) => ({ subject, seconds }))
                .sort((a, b) => b.seconds - a.seconds)

            activity[dKey] = {
                date: entry.date,
                studyTime: entry.studyTime,
                sessionCount: entry.sessionCount,
                breakTime: entry.breakTime,
                tasksCompleted: entry.tasksCompleted,
                subjectBreakdown,
                topSubject: subjectBreakdown.length > 0 ? subjectBreakdown[0].subject : null
            }
        })

        res.status(200).send({
            message: 'OK',
            year: requestedYear,
            availableYears,
            activity
        })
    } catch (err) {
        console.log(err)
        res.status(500).send({ message: 'Internal server error' })
    }
}

const getHighlights = async (req, res) => {
    try {
        const now = new Date()
        const currentYear = now.getFullYear()
        const currentMonth = now.getMonth()

        const sessions = await FocusSessionModel
            .find({ userId: req.userId, status: 'completed' })
            .populate({
                path: 'taskId',
                select: 'subjectId',
                populate: { path: 'subjectId', select: 'name' }
            })
            .sort({ endedAt: 1 })

        let studyThisMonth = 0
        let totalDurationAllTime = 0
        const dailyTotals = new Map()
        const subjectTotals = new Map()

        for (const session of sessions) {
            const duration = session.duration || 0
            totalDurationAllTime += duration

            const ended = new Date(session.endedAt)
            if (ended.getFullYear() === currentYear && ended.getMonth() === currentMonth) {
                studyThisMonth += duration
            }

            const dateKey = `${ended.getFullYear()}-${String(ended.getMonth() + 1).padStart(2, '0')}-${String(ended.getDate()).padStart(2, '0')}`
            dailyTotals.set(dateKey, (dailyTotals.get(dateKey) || 0) + duration)

            const subject = session.taskId?.subjectId?.name || 'General Study'
            subjectTotals.set(subject, (subjectTotals.get(subject) || 0) + duration)
        }

        let streak = 0
        const todayStart = new Date(now)
        todayStart.setHours(0, 0, 0, 0)
        const cursor = new Date(todayStart)

        const formatDateKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

        if (!dailyTotals.has(formatDateKey(cursor))) {
            cursor.setDate(cursor.getDate() - 1)
        }
        while (dailyTotals.has(formatDateKey(cursor))) {
            streak += 1
            cursor.setDate(cursor.getDate() - 1)
        }

        const averageSession = sessions.length > 0 ? Math.round(totalDurationAllTime / sessions.length) : 0

        const sortedSubjects = [...subjectTotals.entries()].sort((a, b) => b[1] - a[1])
        const topSubject = sortedSubjects.length > 0 ? { name: sortedSubjects[0][0], seconds: sortedSubjects[0][1] } : null

        res.status(200).send({
            message: 'OK',
            highlights: {
                studyThisMonth,
                currentStreak: streak,
                averageSession,
                topSubject
            }
        })
    } catch (err) {
        console.log(err)
        res.status(500).send({ message: 'Internal server error' })
    }
}

module.exports = { getSummary, getActivity, getHighlights }
