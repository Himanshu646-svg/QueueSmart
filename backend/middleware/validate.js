
const jwt = require('jsonwebtoken');
const User = require('../models/user');

const validate = async (req, res, next) => {
    try {
        const token = req.cookies?.token;

        if (!token) {
            return res.status(401).json({
                message: 'Token missing, please login'
            });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const user = await User.findById(decoded.userId)
            .select('_id name email phone_number role mustChangePassword');

        if (!user) {
            return res.status(401).json({
                message: 'User account not found'
            });
        }
        req.user = {
            userId: user._id.toString(),
            name: user.name,
            email: user.email,
            phone_no: user.phone_number,
            role: user.role,
            mustChangePassword: user.mustChangePassword
        };

        next();

    } catch (error) {
        return res.status(401).json({
            message: 'Invalid or expired token'
        });
    }
};

module.exports = validate;
