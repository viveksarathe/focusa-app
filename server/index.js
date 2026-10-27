const express = require('express')
const http = require('http')
const mongoose = require('mongoose')
const dotenv = require('dotenv')
const cors = require('cors')
const TaskRoutes = require('./routes/task.routes')
const SessionRoutes = require('./routes/session.routes')
const GroupRoutes = require('./routes/group.routes')
const AnalysisRoutes = require('./routes/analysis.routes')
const SubjectRoutes = require('./routes/subject.routes')
const { initSocket } = require('./socket')



const UserRoutes = require('./routes/user.routes')

dotenv.config()

const app = express()
const server = http.createServer(app)
initSocket(server)

app.use(express.json())
const port = process.env.PORT || 3001;


mongoose
.connect(process.env.dburl)
.then(()=>{
    console.log("DB Connection OK");
})
.catch((err)=>{
    console.log("DB Connection Fail", err);
})

const allowedOrigins = [
    /^http:\/\/localhost:\d+$/,
    ...(process.env.CLIENT_URL ? [process.env.CLIENT_URL] : [])
]

app.use(cors({
    origin: (origin, callback) => {
        // Allow requests with no origin (mobile apps, curl, server-to-server)
        if (!origin) return callback(null, true);
        const isAllowed = allowedOrigins.some(allowed => 
            allowed instanceof RegExp ? allowed.test(origin) : allowed === origin
        );
        if (isAllowed || process.env.NODE_ENV !== 'production') {
            return callback(null, true);
        }
        callback(new Error('Not allowed by CORS'));
    },
    credentials: true
}))
app.get('/health',(req,res)=>{
    res.send("Server is Alive")
})

app.use('/user', UserRoutes)
app.use('/task', TaskRoutes)
app.use('/session', SessionRoutes)
app.use('/group', GroupRoutes)
app.use('/analysis', AnalysisRoutes)
app.use('/subject', SubjectRoutes)

server.listen(port,()=>{
    console.log(`server started on http://localhost:${port}`)
})
