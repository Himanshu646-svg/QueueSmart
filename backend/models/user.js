const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    name:{type : String, required: true},
    email:{type : String, required: true, unique: true, trim: true, lowercase: true},
    password:{type : String, required: true},
    role:{type : String, default: 'shopper', required: true, enum: ['shopper', 'admin', 'staff']},
    phone_number:{type : String, required: true},
    staffId: {
    type: String,
    unique: true,
    sparse: true,
    trim: true
},
mustChangePassword: {
    type: Boolean,
    default: false
},
});

const User = mongoose.model('User', userSchema);
module.exports = User;
