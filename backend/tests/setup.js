const path = require('path');
require('dotenv').config({
    path: path.join(__dirname, '.env.test'),
    quiet: true
});

const mongoose = require('mongoose');

const mongoUri = process.env.MONGODB_URI;

beforeAll(async () => {
    await mongoose.connect(
        mongoUri,
        { serverSelectionTimeoutMS: 5000 }
    );
}, 10000);

beforeEach(async () => {
    await Promise.all(
        Object.values(mongoose.connection.collections).map(collection =>
            collection.deleteMany({})
        )
    );
});

afterAll(async () => {
    await mongoose.disconnect();
});