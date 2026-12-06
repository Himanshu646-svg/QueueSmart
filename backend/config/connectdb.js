const mongoose = require('mongoose');

const connectdb = async()=>{
   await mongoose.connect('mongodb://localhost:27017/Queuemart').then(()=>{
    console.log('db connected succesfully');
})
}

module.exports = connectdb;