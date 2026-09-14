const express = require('express')

const GroupRoutes = express.Router()

const {
    createGroup,
    myGroups,
    getGroup,
    joinGroup,
    leaveGroup,
    deleteGroup,
    getMembers,
    getGlobalMembers
} = require('../controllers/group.controllers')

const authMiddleware = require('../middleware/auth.middleware')

GroupRoutes.post('/create', authMiddleware, createGroup)
GroupRoutes.get('/', authMiddleware, myGroups)
GroupRoutes.get('/global/members', authMiddleware, getGlobalMembers)
GroupRoutes.get('/:id', authMiddleware, getGroup)
GroupRoutes.post('/:id/join', authMiddleware, joinGroup)
GroupRoutes.post('/:id/leave', authMiddleware, leaveGroup)
GroupRoutes.delete('/:id', authMiddleware, deleteGroup)
GroupRoutes.get('/:id/members', authMiddleware, getMembers)

module.exports = GroupRoutes
