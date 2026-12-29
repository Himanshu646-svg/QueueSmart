
const express = require('express');
const router = express.Router();

const User = require('../models/user');
const argon2 = require('argon2');
const jwt = require('jsonwebtoken');
const validate = require('../middleware/validate');

// ================= REGISTER =================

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

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                message: 'An account with this email already exists'
            });
        }

        const hashedPassword = await argon2.hash(password);

        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            phone_number: phone_number.trim(),
            role: 'shopper',
            mustChangePassword: false
        });

        return res.status(201).json({
            message: 'User registered successfully'
        });

    } catch (error) {
        console.error('Registration error:', error);

        if (error.code === 11000) {
            return res.status(409).json({
                message: 'An account with this email already exists'
            });
        }

        return res.status(500).json({
            message: 'Unable to register account'
        });
    }
});


// ================= LOGIN =================

router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body || {};

        if (
            typeof email !== 'string' ||
            typeof password !== 'string'
        ) {
            return res.status(400).json({
                message: 'Email and password are required'
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        });

        if (!user) {
            return res.status(401).json({
                message: 'Invalid credentials'
            });
        }

        const isMatch = await argon2.verify(
            user.password,
            password
        );

        if (!isMatch) {
            return res.status(401).json({
                message: 'Invalid credentials'
            });
        }

        const payload = {
            userId: user._id,
            name: user.name,
            email: user.email,
            phone_no: user.phone_number,
            role: user.role
        };

        const token = jwt.sign(
            payload,
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.cookie('token', token, {
            httpOnly: true,
            sameSite: process.env.COOKIE_SAME_SITE || 'lax',
            secure: process.env.NODE_ENV === 'production',
            maxAge: 7 * 24 * 60 * 60 * 1000
        });

        return res.status(200).json({
            message: 'Login successful',
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                mustChangePassword: user.mustChangePassword
            }
        });

    } catch (error) {
        console.error('Login error:', error);

        return res.status(500).json({
            message: 'Internal server error'
        });
    }
});


// ================= CURRENT USER =================

router.get('/me', validate, (req, res) => {
    return res.status(200).json({
        authenticated: true,
        user: req.user
    });
});


// ================= LOGOUT =================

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

router.patch('/change-password', validate, async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body || {};

        if (
            typeof currentPassword !== 'string' ||
            typeof newPassword !== 'string' ||
            newPassword.length < 8
        ) {
            return res.status(400).json({
                message: 'Current password and a new password of at least 8 characters are required'
            });
        }

        const user = await User.findById(req.user.userId);

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        const isMatch = await argon2.verify(user.password, currentPassword);

        if (!isMatch) {
            return res.status(401).json({
                message: 'Current password is incorrect'
            });
        }

        if (currentPassword === newPassword) {
            return res.status(400).json({
                message: 'New password must be different'
            });
        }

        user.password = await argon2.hash(newPassword);
        user.mustChangePassword = false;

        await user.save();

        return res.status(200).json({
            message: 'Password changed successfully',
            mustChangePassword: false
        });

    } catch (error) {
        console.error('Change password error:', error);
        return res.status(500).json({
            message: 'Unable to change password'
        });
    }
});

module.exports = router;
