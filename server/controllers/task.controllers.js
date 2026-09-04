const mongoose = require('mongoose')
const TaskModel = require('../models/Task')


const CreateTask = async(req,res) => {
    try{
        const { title, description, subject, priority } = req.body

        if(!title || !subject){
            return res.status(400).send({message : 'All fields are required'})
        }

        const task = new TaskModel({
            title: title,
            description: description,
            subject: subject,
            priority: priority || 'MEDIUM',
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

const editTask = async (req,res) => {
    try{
        if(!mongoose.Types.ObjectId.isValid(req.params.id)){
            return res.status(400).send({message: 'Invalid task id'})
        }

        const { title, description, subject, priority, completed } = req.body

        const task = await TaskModel.findOne({
            _id: req.params.id,
            userId: req.userId
        })

        if(!task){
            return res.status(404).send({message: 'Task not found'})
        }

        if(title !== undefined) task.title = title
        if(description !== undefined) task.description = description
        if(subject !== undefined) task.subject = subject
        if(priority !== undefined) task.priority = priority

        if(completed !== undefined){
            task.completed = completed
            task.completedAt = completed ? new Date() : undefined
        }

        await task.save()

        res.status(200).send({message: 'Task updated successfully', task})
    } catch(err){
        console.log(err)
        res.status(500).send({message: "Internal server error"})
    }
}

const deleteTask = async (req,res) => {
    try{
        if(!mongoose.Types.ObjectId.isValid(req.params.id)){
            return res.status(400).send({message: 'Invalid task id'})
        }

        const task = await TaskModel.findOneAndDelete({
            _id: req.params.id,
            userId: req.userId
        })

        if(!task){
            return res.status(404).send({message: 'Task not found'})
        }

        res.status(200).send({message: 'Task deleted successfully'})
    } catch(err){
        console.log(err)
        res.status(500).send({message: "Internal server error"})
    }
}

module.exports = {CreateTask,allTasks,editTask,deleteTask}