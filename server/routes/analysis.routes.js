const express = require('express')

const AnalysisRoutes = express.Router()

const { getSummary, getActivity, getHighlights } = require('../controllers/analysis.controllers')
const authMiddleware = require('../middleware/auth.middleware')

AnalysisRoutes.get('/summary', authMiddleware, getSummary)
AnalysisRoutes.get('/activity', authMiddleware, getActivity)
AnalysisRoutes.get('/highlights', authMiddleware, getHighlights)

module.exports = AnalysisRoutes
