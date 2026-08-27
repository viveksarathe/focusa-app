const express = require('express')

const TaskRoutes = express.Router()

const { CreateTask,allTasks } = require('../controllers/task.controllers')
const authMiddleware = require('../middleware/auth.middleware')

TaskRoutes.post('/create', authMiddleware, CreateTask)
TaskRoutes.get('/',authMiddleware, allTasks)

module.exports = TaskRoutes