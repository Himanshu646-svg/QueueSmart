const jwt = require('jsonwebtoken');

const validate = (req, res, next)=>{
    try{
        const token = req.cookies?.token;

        if(!token){
            return res.status(401).json({
                message : 'token missing, Please login'
            });
        }

        const decode = jwt.verify(token ,'secret');
        req.user = decode;

        next();
    }
     catch (error) {
        return res.status(401).json({
            message: 'Invalid or expired token'
        });
    };
}
module.exports = validate;