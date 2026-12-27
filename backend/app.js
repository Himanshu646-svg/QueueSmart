const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const requiredEnvironmentVariables = [
    'MONGODB_URI',
    'JWT_SECRET',
    'RAZORPAY_KEY_ID',
    'RAZORPAY_KEY_SECRET'
];
const missingEnvironmentVariables = requiredEnvironmentVariables.filter(
    name => !process.env[name]
);

if (missingEnvironmentVariables.length) {
    throw new Error(
        `Missing required environment variables: ${missingEnvironmentVariables.join(', ')}`
    );
}

if (process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters long');
}

const express = require('express');
const app = express();
const PORT = process.env.PORT || 3000;
const cookieParser = require('cookie-parser');
const authRoutes = require('./routes/auth');
const connectdb = require('./config/connectdb')
const cors = require("cors");

app.use(cookieParser());
app.use(cors({
    origin: process.env.FRONTEND_ORIGIN || "http://localhost:5173",
    credentials: true
}));

app.use(express.json({
    verify: (req, res, buf)=> {
        if(req.originalUrl == '/api/payment/webhook'){
            req.rawBody = Buffer.from(buf);
        }
    }
}));

app.use('/api', require('./routes/findproduct'));
app.use('/', authRoutes);
app.use('/api/cart', require('./routes/cart'));
app.use('/api/payment', require('./routes/payment'));




const startServer = async () => {
    try {
        await connectdb();

        app.listen(PORT, () => {
            console.log(`Server is running at http://localhost:${PORT}`);
        });

    } catch (error) {
        console.error('Server startup failed:', error);
        process.exitCode = 1;
    }
};

startServer();
