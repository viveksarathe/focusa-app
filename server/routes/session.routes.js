const express = require('express')

const SessionRoutes = express.Router()

const { createSession } = require('../controllers/session.controllers')
const authMiddleware = require('../middleware/auth.middleware')

SessionRoutes.post('/create', authMiddleware, createSession)

module.exports = SessionRoutes