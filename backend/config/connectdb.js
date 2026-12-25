const mongoose = require('mongoose');

const connectdb = async () => {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Database connected successfully');
};

module.exports = connectdb;