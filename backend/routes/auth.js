const express = require('express');
const router = express.Router();
const User = require('../models/user');
const argon2id = require('argon2');
const jwt = require('jsonwebtoken');

router.post('/register', async (req, res) => {
    try {
    const { name, email, password, phone_number } = req.body;
    const exist = await User.findOne({email});

    if(exist){
        return res.status(409).json({
            message : 'Already Exist'
        });
    }

    const hashedpassword = await argon2id.hash(password);
        const user = new User({ name, email, password : hashedpassword, phone_number });
        await user.save();
        res.status(201).json({ message: 'User registered successfully' });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

router.post('/login', async(req, res) => {
    try{
    const{email , password} = req.body;
    const user = await User.findOne({email});

    if(!user){
        return res.status(401).json({
            message : 'Invaild Credential'
        });
}

    const isMatch = await argon2id.verify(user.password, password);

    if(!isMatch){
        return res.status(401).json({
            message: 'invaild credential'
        });
    }

    const payload = {userId : user._id,name : user.name , email : user.email, phone_no : user.phone_number, role :user.role};

    const token = jwt.sign(payload, 'secret' , {expiresIn : '7d'});

    res.cookie('token', token, {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000
});

    return res.status(200).json({
        message: 'login successful'
    });
}catch(error){
    console.error(error);
    return res.status(500).json({ error: 'Internal server error' });
}
    
});

module.exports = router;