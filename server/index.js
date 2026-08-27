const express = require('express')
const mongoose = require('mongoose')
const dotenv = require('dotenv')
const cors = require('cors')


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
    origin: 'http://localhost:5173'
}))
app.get('/health',(req,res)=>{
    res.send("Server is Alive")
})

app.use('/user', UserRoutes)   

app.listen(port,()=>{
    console.log(`server started on http://localhost:${port}`)
})
