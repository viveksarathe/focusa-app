import { io } from "socket.io-client"

const SOCKET_URL = "http://localhost:3001"

let socket = null

export const getSocket = () => {
    if (socket) return socket

    socket = io(SOCKET_URL, {
        auth: { token: localStorage.getItem("token") },
        autoConnect: false
    })

    return socket
}
