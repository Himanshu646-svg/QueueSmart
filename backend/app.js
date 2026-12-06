const express = require('express');
const app = express();
const PORT = process.env.PORT || 3000;
const cookieParser = require('cookie-parser');
const authRoutes = require('./routes/auth');
const connectdb = require('./config/connectdb')

app.use(cookieParser());
app.use(express.json());
app.use(express.static('public'));
app.use('/api', require('./routes/findproduct'));
app.use('/', authRoutes);
app.use('/api/cart', require('./routes/cart'));


const startServer = async () => {
    try {
        await connectdb();

        app.listen(PORT, () => {
            console.log(`Server is running at http://localhost:${PORT}`);
        });

    } catch (error) {
        console.error('Server startup failed:', error);
    }
};

startServer();
