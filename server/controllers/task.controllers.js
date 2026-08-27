const TaskModel = require('../models/Task')


const CreateTask = async(req,res) => {
    try{
        const { title, description, subject } = req.body
        
        if(!title || !subject){
            return res.status(400).send({message : 'All fields are required'})
        }

        const task = new TaskModel({
            title: title,
            description: description,
            subject: subject,
            userId: req.userId
        })

        await task.save()
        res.status(200).send({message : 'Task created successfully'})
    } catch(err){
        console.log(err)
        res.status(500).send({message: "Internal server error"})

    }
}

const allTasks = async (req,res) =>{
    
    try{
        const tasks = await TaskModel.find({userId: req.userId})
        res.status(200).send({message: 'OK',tasks})
    } catch (err){
        res.status(500).send({message:"Internal server error"})
    }
}

module.exports = {CreateTask,allTasks}