const express = require('express')
const mongoose = require('mongoose')
const dotenv = require('dotenv')
const cors = require('cors')
const TaskRoutes = require('./routes/task.routes')
const SessionRoutes = require('./routes/session.routes')



const UserRoutes = require('./routes/user.routes')

dotenv.config()

const app = express()

app.use(express.json())
const port = 3001;


mongoose
.connect(process.env.dburl)
.then(()=>{
    console.log("DB Connection OK");
})
.catch((err)=>{
    console.log("DB Connection Fail", err);
})

app.use(cors({
    origin: /^http:\/\/localhost:\d+$/
}))
app.get('/health',(req,res)=>{
    res.send("Server is Alive")
})

app.use('/user', UserRoutes)
app.use('/task', TaskRoutes)  
app.use('/session', SessionRoutes)

app.listen(port,()=>{
    console.log(`server started on http://localhost:${port}`)
})
