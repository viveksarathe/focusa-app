const UserModel = require('../models/User')
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')

// app.use(express.json())

// Controller to register_user
const register_user = async (req,res) =>{
    try{
        const {username, email, password} = req.body
        
        if(!username || !email || !password){
            return res.status(400).send({message : 'All fields are required'})
        }
        
        const userExists = await UserModel.findOne({email})
        if(userExists){
            return res.status(400).send({message : 'User already exists'})
        }
            const hashedPassword = await bcrypt.hash(password, 10)
        
            const user = new UserModel({username, email, password:hashedPassword})
        await user.save()
        res.status(201).send({message : 'User registered successfully'})
    } catch(err){
        console.log(err)
        res.status(500).send({message : 'Internal server error'})
    }
}


// Conroller to get all Users
const allUsers = async (req,res) =>{

    try{
        const users = await UserModel.find({}).select('-password')
        res.status(200).send(users)

    } catch(err){
        res.status(500).send({message : 'Internam server error'})
    }
}


// Controller for Login
const login = async (req,res)=>{
    try{
        const {email,password} = req.body
        if(!email || !password){
            return res.status(400).send({message : 'All fields are required'})
        }

        const userExists = await UserModel.findOne({email})
        if(!userExists){
            return res.status(401).send({message : "User not exist"})
        }

        if(! await bcrypt.compare(password, userExists.password)){
            return res.status(401).send({message: "Wrong password"})
        }

        const token = jwt.sign(
        { userId: userExists._id },
        process.env.JWT_SECRET,
        { expiresIn: '1d' }
        )

        return res.status(200).send({
            message:"logged in",
            token: token
        })

    } catch(err){
        res.status(500).send({message : 'Internam server error'})
    }
}

// Controller to get profile
const getProfile = async (req, res) => {
    try {
        const user = await UserModel.findById(req.userId).select('-password')

        if (!user) {
            return res.status(404).send({
                message: 'User not found'
            })
        }

        res.status(200).send(user)

    } catch (err) {
        res.status(500).send({
            message: 'Internal server error'
        })
    }
}



module.exports = {register_user,allUsers,login,getProfile} 