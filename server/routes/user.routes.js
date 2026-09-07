express = require('express')
const UserRoutes = express.Router()
const UserModel = require('../models/User')
const authMiddleware = require('../middleware/auth.middleware')

const {register_user,allUsers, login, getProfile} = require('../controllers/user.controllers')

UserRoutes.post('/register',register_user )
UserRoutes.get('/allUsers',authMiddleware,allUsers)
UserRoutes.post('/login',login)
UserRoutes.get('/profile',authMiddleware,getProfile)

module.exports = UserRoutes