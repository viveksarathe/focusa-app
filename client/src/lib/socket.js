import { io } from "socket.io-client"
import { API_BASE } from "./config"

const SOCKET_URL = API_BASE

let socket = null

export const getSocket = () => {
    if (socket) return socket

    socket = io(SOCKET_URL, {
        auth: { token: localStorage.getItem("token") },
        autoConnect: false
    })

    return socket
}
