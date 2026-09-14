const mongoose = require('mongoose')

const UserSchema = new mongoose.Schema({
    username : {
        type : String,
        required : true,
        trim : true
    },
    email : {
        type : String,
        unique : true,
        required : true
    },
    password : {
        type : String,
        required : true
    },
    avatar : {
        type : String,
        default : ''
    },
    level : {
        type : Number,
        default : 1
    }
})


const UserModel = mongoose.model('User',UserSchema)

module.exports = UserModel

