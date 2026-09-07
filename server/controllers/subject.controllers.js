const SubjectModel = require('../models/Subject')

const createSubject = async (req, res) => {
    try {
        const { name } = req.body

        if (!name || !name.trim()) {
            return res.status(400).send({ message: 'Subject name is required' })
        }

        const trimmedName = name.trim()

        const existing = await SubjectModel.findOne({ userId: req.userId, name: trimmedName })
        if (existing) {
            return res.status(200).send({ message: 'OK', subject: existing })
        }

        const subject = await SubjectModel.create({ name: trimmedName, userId: req.userId })
        res.status(201).send({ message: 'Subject created successfully', subject })
    } catch (err) {
        console.log(err)
        res.status(500).send({ message: 'Internal server error' })
    }
}

const listSubjects = async (req, res) => {
    try {
        const subjects = await SubjectModel.find({ userId: req.userId }).sort({ name: 1 })
        res.status(200).send({ message: 'OK', subjects })
    } catch (err) {
        console.log(err)
        res.status(500).send({ message: 'Internal server error' })
    }
}

module.exports = { createSubject, listSubjects }
