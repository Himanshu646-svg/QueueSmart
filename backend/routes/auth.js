const express = require('express');
const router = express.Router();
const User = require('../models/user');
const argon2id = require('argon2');
const jwt = require('jsonwebtoken');
const validate = require('../middleware/validate');

router.post('/register', async (req, res) => {
    try {
    const { name, email, password, phone_number } = req.body || {};
    if (
        typeof name !== 'string' ||
        typeof email !== 'string' ||
        typeof password !== 'string' ||
        typeof phone_number !== 'string' ||
        !name.trim() ||
        !email.trim() ||
        password.length < 8 ||
        !phone_number.trim()
    ) {
        return res.status(400).json({
            message: 'Name, email, phone number, and a password of at least 8 characters are required'
        });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const exist = await User.findOne({ email: normalizedEmail });

    if(exist){
        return res.status(409).json({
            message : 'Already Exist'
        });
    }

    const hashedpassword = await argon2id.hash(password);
        const user = new User({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedpassword,
            phone_number: phone_number.trim()
        });
        await user.save();
        res.status(201).json({ message: 'User registered successfully' });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: 'An account with this email already exists' });
        }
        console.error('Registration error:', error);
        res.status(500).json({ message: 'Unable to register account' });
    }
});

router.post('/login', async(req, res) => {
    try{
    const{email , password} = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string') {
        return res.status(400).json({ message: 'Email and password are required' });
    }
    const user = await User.findOne({ email: email.trim().toLowerCase() });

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

    const token = jwt.sign(payload, process.env.JWT_SECRET, {expiresIn : '7d'});

    res.cookie('token', token, {
    httpOnly: true,
    sameSite: process.env.COOKIE_SAME_SITE || 'lax',
    secure: process.env.NODE_ENV === 'production',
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
router.get('/me', validate, (req, res) => {
    return res.status(200).json({
        authenticated: true,
        user: req.user
    });
});

router.post('/logout', (req, res) => {
    res.clearCookie('token', {
        httpOnly: true,
        sameSite: process.env.COOKIE_SAME_SITE || 'lax',
        secure: process.env.NODE_ENV === 'production'
    });

    return res.status(200).json({
        message: 'Logout successful'
    });
});

module.exports = router;