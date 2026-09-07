const express = require('express')

const AnalysisRoutes = express.Router()

const { getSummary } = require('../controllers/analysis.controllers')
const authMiddleware = require('../middleware/auth.middleware')

AnalysisRoutes.get('/summary', authMiddleware, getSummary)

module.exports = AnalysisRoutes
