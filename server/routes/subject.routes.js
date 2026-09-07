const express = require('express')

const SubjectRoutes = express.Router()

const { createSubject, listSubjects } = require('../controllers/subject.controllers')
const authMiddleware = require('../middleware/auth.middleware')

SubjectRoutes.post('/create', authMiddleware, createSubject)
SubjectRoutes.get('/', authMiddleware, listSubjects)

module.exports = SubjectRoutes
