// One-off migration: Task.subject (free-text string) -> Task.subjectId (ref Subject).
// Run once against the dev DB: node scripts/migrateSubjects.js
// Safe to re-run — skips tasks that already have subjectId set.

const mongoose = require('mongoose')
const dotenv = require('dotenv')
const path = require('path')

dotenv.config({ path: path.join(__dirname, '..', '.env') })

const SubjectModel = require('../models/Subject')

const normalize = (name) => name.trim()

const run = async () => {
    await mongoose.connect(process.env.dburl)
    console.log('Connected to DB')

    const tasksCollection = mongoose.connection.collection('tasks')

    const tasksToMigrate = await tasksCollection.find({
        subject: { $exists: true, $type: 'string' },
        subjectId: { $exists: false }
    }).toArray()

    console.log(`Found ${tasksToMigrate.length} task(s) to migrate`)

    const subjectCache = new Map()

    for (const task of tasksToMigrate) {
        const name = normalize(task.subject)
        const cacheKey = `${task.userId}:${name.toLowerCase()}`

        let subjectId = subjectCache.get(cacheKey)

        if (!subjectId) {
            const subject = await SubjectModel.findOneAndUpdate(
                { userId: task.userId, name },
                { userId: task.userId, name },
                { upsert: true, new: true }
            )
            subjectId = subject._id
            subjectCache.set(cacheKey, subjectId)
        }

        await tasksCollection.updateOne(
            { _id: task._id },
            { $set: { subjectId }, $unset: { subject: '' } }
        )
    }

    console.log(`Migrated ${tasksToMigrate.length} task(s), created ${subjectCache.size} subject(s)`)

    await mongoose.disconnect()
    console.log('Done')
}

run().catch((err) => {
    console.error(err)
    process.exit(1)
})
