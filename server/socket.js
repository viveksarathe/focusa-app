const jwt = require('jsonwebtoken')
const { Server } = require('socket.io')
const GroupMembershipModel = require('./models/GroupMembership')

let io = null

const initSocket = (httpServer) => {
    io = new Server(httpServer, {
        cors: {
            origin: (origin, callback) => {
                callback(null, true);
            },
            credentials: true
        }
    })

    io.use((socket, next) => {
        try {
            const token = socket.handshake.auth?.token

            if (!token) {
                return next(new Error('Authentication required'))
            }

            const decoded = jwt.verify(token, process.env.JWT_SECRET)
            socket.userId = decoded.userId

            next()
        } catch (err) {
            next(new Error('Invalid or expired token'))
        }
    })

    io.on('connection', (socket) => {
        socket.on('join-group', async (groupId) => {
            try {
                const membership = await GroupMembershipModel.findOne({
                    group: groupId,
                    user: socket.userId
                })

                if (membership) {
                    socket.join(`group:${groupId}`)
                }
            } catch (err) {
                console.log(err)
            }
        })

        socket.on('leave-group', (groupId) => {
            socket.leave(`group:${groupId}`)
        })
    })

    return io
}

const emitFocusChanged = async (userId) => {
    if (!io) return

    try {
        io.emit('focus-changed')
        io.emit('focusChanged')

        const memberships = await GroupMembershipModel.find({ user: userId }).select('group')

        memberships.forEach(({ group }) => {
            io.to(`group:${group}`).emit('focus-changed')
            io.to(`group:${group}`).emit('focusChanged')
        })
    } catch (err) {
        console.log(err)
    }
}

module.exports = { initSocket, emitFocusChanged }
