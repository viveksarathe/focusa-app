const express = require('express')

const TaskRoutes = express.Router()

const { CreateTask,allTasks,editTask,deleteTask } = require('../controllers/task.controllers')
const authMiddleware = require('../middleware/auth.middleware')

TaskRoutes.post('/create', authMiddleware, CreateTask)
TaskRoutes.get('/',authMiddleware, allTasks)
TaskRoutes.patch('/:id', authMiddleware, editTask)
TaskRoutes.delete('/:id', authMiddleware, deleteTask)

module.exports = TaskRoutes