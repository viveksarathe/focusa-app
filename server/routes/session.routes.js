const express = require('express')

const SessionRoutes = express.Router()

const {
    createSession,
    startSession,
    pauseSession,
    resumeSession,
    stopSession,
    resumeBreakSession,
    endSession,
    getActiveSession
} = require('../controllers/session.controllers')
const authMiddleware = require('../middleware/auth.middleware')

SessionRoutes.post('/create', authMiddleware, createSession)
SessionRoutes.post('/start', authMiddleware, startSession)
SessionRoutes.post('/:id/pause', authMiddleware, pauseSession)
SessionRoutes.post('/:id/resume', authMiddleware, resumeSession)
SessionRoutes.post('/:id/stop', authMiddleware, stopSession)
SessionRoutes.post('/:id/resume-break', authMiddleware, resumeBreakSession)
SessionRoutes.post('/:id/end', authMiddleware, endSession)
SessionRoutes.get('/active', authMiddleware, getActiveSession)

module.exports = SessionRoutes
