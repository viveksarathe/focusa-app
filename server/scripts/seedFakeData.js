/**
 * Seed script – generates realistic fake data for the Analysis page.
 * Run: node scripts/seedFakeData.js
 *
 * What it does:
 *  1. Connects to your MongoDB
 *  2. Picks the FIRST existing user (your account)
 *  3. Creates 5 subjects (skips if already exist)
 *  4. Creates 2 completed tasks per subject (skips duplicates)
 *  5. Inserts completed FocusSessions spread across the last 30 days
 *     with realistic durations (45 min – 3 hrs per session)
 *
 * Safe to re-run — uses upsert / checks for duplicates.
 */

const mongoose = require('mongoose')
const dotenv   = require('dotenv')
const path     = require('path')

dotenv.config({ path: path.join(__dirname, '..', '.env') })

const UserModel         = require('../models/User')
const SubjectModel      = require('../models/Subject')
const TaskModel         = require('../models/Task')
const FocusSessionModel = require('../models/FocusSession')

// ─── Configuration ────────────────────────────────────────────────────────────

const SUBJECTS = [
    { name: 'Data Structures & Algorithms', color: '#2563EB' },
    { name: 'Machine Learning',             color: '#7C3AED' },
    { name: 'System Design',                color: '#059669' },
    { name: 'Web Development',              color: '#D97706' },
    { name: 'Mathematics',                  color: '#DB2777' },
]

const TASKS_PER_SUBJECT = [
    { title: 'Lecture notes review',  priority: 'HIGH'   },
    { title: 'Problem set practice',  priority: 'MEDIUM' },
]

// Sessions per day — varies to look realistic
const SESSION_PLAN = [
    // [daysAgo, subjectIndex, durationMinutes]
    // --- today ---
    [0,  0, 90],
    [0,  2, 60],
    // --- yesterday ---
    [1,  1, 120],
    [1,  3, 45],
    // --- 2 days ago ---
    [2,  0, 75],
    [2,  4, 90],
    // --- 3 days ago ---
    [3,  2, 60],
    // --- 4 ---
    [4,  1, 105],
    [4,  3, 80],
    // --- 5 ---
    [5,  0, 130],
    [5,  4, 50],
    // --- 6 ---
    [6,  2, 90],
    // --- 7 ---
    [7,  1, 75],
    [7,  0, 60],
    // --- 8 ---
    [8,  3, 120],
    // --- 9 ---
    [9,  4, 85],
    [9,  2, 65],
    // --- 10 ---
    [10, 0, 100],
    // --- 11 ---
    [11, 1, 90],
    [11, 3, 55],
    // --- 12 ---
    [12, 2, 110],
    // --- 13 ---
    [13, 4, 75],
    [13, 0, 80],
    // --- 14 ---
    [14, 1, 120],
    // --- 15 ---
    [15, 3, 90],
    [15, 2, 60],
    // --- 16 ---
    [16, 0, 95],
    // --- 17 ---
    [17, 4, 70],
    [17, 1, 85],
    // --- 18 ---
    [18, 3, 100],
    // --- 19 ---
    [19, 2, 80],
    [19, 0, 65],
    // --- 20 ---
    [20, 1, 110],
    // --- 21 ---
    [21, 4, 90],
    [21, 3, 55],
    // --- 22 ---
    [22, 0, 120],
    // --- 23 ---
    [23, 2, 85],
    // --- 24 ---
    [24, 1, 75],
    [24, 4, 60],
    // --- 25 ---
    [25, 3, 95],
    // --- 26 ---
    [26, 0, 80],
    [26, 2, 70],
    // --- 27 ---
    [27, 4, 115],
    // --- 28 ---
    [28, 1, 90],
    [28, 3, 65],
    // --- 29 ---
    [29, 0, 100],
    [29, 2, 55],
]

// ─── Helpers ──────────────────────────────────────────────────────────────────

const daysAgo = (n, hourOfDay = 10) => {
    const d = new Date()
    d.setDate(d.getDate() - n)
    d.setHours(hourOfDay, 0, 0, 0)
    return d
}

// ─── Main ─────────────────────────────────────────────────────────────────────

const run = async () => {
    await mongoose.connect(process.env.dburl)
    console.log('✅  Connected to MongoDB')

    // 1. Pick user by username (change this if needed)
    const TARGET_USERNAME = process.argv[2] || 'mayank'
    const user = await UserModel.findOne({ username: TARGET_USERNAME })
    if (!user) {
        console.error('❌  No users found in DB. Register first, then re-run.')
        process.exit(1)
    }
    console.log(`👤  Seeding for user: ${user.username} (${user._id})`)

    // 2. Upsert subjects
    const subjectDocs = []
    for (const s of SUBJECTS) {
        const doc = await SubjectModel.findOneAndUpdate(
            { userId: user._id, name: s.name },
            { userId: user._id, name: s.name },
            { upsert: true, new: true }
        )
        subjectDocs.push(doc)
        console.log(`  📚  Subject: ${doc.name}`)
    }

    // 3. Upsert tasks (2 per subject)
    const taskMatrix = [] // taskMatrix[subjectIndex][taskIndex]
    for (let si = 0; si < subjectDocs.length; si++) {
        const subjectTasks = []
        for (const t of TASKS_PER_SUBJECT) {
            const fullTitle = `${subjectDocs[si].name} – ${t.title}`
            let task = await TaskModel.findOne({
                userId: user._id,
                subjectId: subjectDocs[si]._id,
                title: fullTitle
            })
            if (!task) {
                task = await TaskModel.create({
                    title: fullTitle,
                    subjectId: subjectDocs[si]._id,
                    userId: user._id,
                    priority: t.priority,
                    completed: true,
                    completedAt: daysAgo(Math.floor(Math.random() * 5))
                })
                console.log(`    ✅  Task created: ${task.title}`)
            } else {
                console.log(`    ⏩  Task exists : ${task.title}`)
            }
            subjectTasks.push(task)
        }
        taskMatrix.push(subjectTasks)
    }

    // 4. Insert FocusSessions
    let created = 0
    for (const [dayOffset, subjectIdx, durationMin] of SESSION_PLAN) {
        const subject   = subjectDocs[subjectIdx]
        const taskList  = taskMatrix[subjectIdx]
        const task      = taskList[Math.floor(Math.random() * taskList.length)]
        const durationSec = durationMin * 60

        // Use a random hour between 8 and 20
        const startHour = 8 + Math.floor(Math.random() * 12)
        const startedAt = daysAgo(dayOffset, startHour)
        const endedAt   = new Date(startedAt.getTime() + durationSec * 1000)

        // Skip if a session for this task on this day already exists
        const startOfDay = new Date(startedAt); startOfDay.setHours(0, 0, 0, 0)
        const endOfDay   = new Date(startedAt); endOfDay.setHours(23, 59, 59, 999)

        const existing = await FocusSessionModel.findOne({
            userId: user._id,
            taskId: task._id,
            startedAt: { $gte: startOfDay, $lte: endOfDay }
        })

        if (existing) {
            console.log(`  ⏩  Session exists for "${subject.name}" on day -${dayOffset}`)
            continue
        }

        await FocusSessionModel.create({
            userId: user._id,
            taskId: task._id,
            startedAt,
            endedAt,
            duration: durationSec,
            pausedDuration: Math.floor(durationSec * 0.04), // ~4% break time
            status: 'completed'
        })

        console.log(`  🔥  Session: ${subject.name} | -${dayOffset}d | ${durationMin}min`)
        created++
    }

    console.log(`\n🎉  Done! Created ${created} new focus sessions.`)
    console.log('    Existing sessions were skipped.')
    await mongoose.disconnect()
}

run().catch((err) => {
    console.error('❌  Seed failed:', err)
    process.exit(1)
})
