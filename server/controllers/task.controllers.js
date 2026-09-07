const mongoose = require('mongoose')
const TaskModel = require('../models/Task')
const SubjectModel = require('../models/Subject')

const resolveSubjectId = async (userId, subjectId, subjectName) => {
    if (subjectId) {
        if (!mongoose.Types.ObjectId.isValid(subjectId)) {
            return null
        }

        const subject = await SubjectModel.findOne({ _id: subjectId, userId })
        return subject ? subject._id : null
    }

    if (subjectName && subjectName.trim()) {
        const trimmedName = subjectName.trim()

        const subject = await SubjectModel.findOneAndUpdate(
            { userId, name: trimmedName },
            { userId, name: trimmedName },
            { upsert: true, new: true }
        )

        return subject._id
    }

    return null
}

const mapTask = (task) => {
    const obj = task.toObject ? task.toObject() : task

    return {
        ...obj,
        subjectId: obj.subjectId?._id || obj.subjectId,
        subject: obj.subjectId?.name || null
    }
}

const CreateTask = async(req,res) => {
    try{
        const { title, description, subjectId, subjectName, priority } = req.body

        if(!title){
            return res.status(400).send({message : 'All fields are required'})
        }

        const resolvedSubjectId = await resolveSubjectId(req.userId, subjectId, subjectName)

        if(!resolvedSubjectId){
            return res.status(400).send({message : 'A valid subject is required'})
        }

        const task = new TaskModel({
            title: title,
            description: description,
            subjectId: resolvedSubjectId,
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
        const tasks = await TaskModel.find({userId: req.userId}).populate('subjectId', 'name')
        res.status(200).send({message: 'OK', tasks: tasks.map(mapTask)})
    } catch (err){
        res.status(500).send({message:"Internal server error"})
    }
}

const editTask = async (req,res) => {
    try{
        if(!mongoose.Types.ObjectId.isValid(req.params.id)){
            return res.status(400).send({message: 'Invalid task id'})
        }

        const { title, description, subjectId, subjectName, priority, completed } = req.body

        const task = await TaskModel.findOne({
            _id: req.params.id,
            userId: req.userId
        })

        if(!task){
            return res.status(404).send({message: 'Task not found'})
        }

        if(title !== undefined) task.title = title
        if(description !== undefined) task.description = description
        if(priority !== undefined) task.priority = priority

        if(subjectId !== undefined || subjectName !== undefined){
            const resolvedSubjectId = await resolveSubjectId(req.userId, subjectId, subjectName)

            if(!resolvedSubjectId){
                return res.status(400).send({message : 'A valid subject is required'})
            }

            task.subjectId = resolvedSubjectId
        }

        if(completed !== undefined){
            task.completed = completed
            task.completedAt = completed ? new Date() : undefined
        }

        await task.save()
        await task.populate('subjectId', 'name')

        res.status(200).send({message: 'Task updated successfully', task: mapTask(task)})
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
