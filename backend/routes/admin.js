
const express = require('express');
const argon2 = require('argon2');

const authenticate = require('../middleware/validate');
const authorizeRole = require('../middleware/authorizeRole');
const User = require('../models/user');

const router = express.Router();

router.post(
    '/staff',
    authenticate,
    authorizeRole('admin'),
    async (req, res) => {
        try {
            const {
                name,
                email,
                phone_number,
                staffId,
                password
            } = req.body;

            // 1. Validate required fields
            if (
                !name?.trim() ||
                !email?.trim() ||
                !phone_number?.trim() ||
                !staffId?.trim() ||
                !password
            ) {
                return res.status(400).json({
                    message: 'All fields are required'
                });
            }

            if (password.length < 8) {
                return res.status(400).json({
                    message: 'Password must be at least 8 characters'
                });
            }

            // 2. Normalize email and Staff ID
            const normalizedEmail = email.trim().toLowerCase();
            const normalizedStaffId = staffId.trim().toUpperCase();

            // 3. Check duplicate email or Staff ID
            const existingUser = await User.findOne({
                $or: [
                    { email: normalizedEmail },
                    { staffId: normalizedStaffId }
                ]
            });

            if (existingUser) {
                return res.status(409).json({
                    message: 'Email or Staff ID already exists'
                });
            }

            // 4. Hash password
            const hashedPassword = await argon2.hash(password);

            // 5. Create staff account
            const staff = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    phone_number: phone_number.trim(),
    staffId: normalizedStaffId,
    password: hashedPassword,
    role: 'staff',
    mustChangePassword: true
});

            return res.status(201).json({
                message: 'Staff account created successfully',
                staff: {
                    id: staff._id,
                    name: staff.name,
                    email: staff.email,
                    staffId: staff.staffId,
                    role: staff.role
                }
            });

        } catch (error) {
            console.error('Staff creation error:', error);

            if (error.code === 11000) {
                return res.status(409).json({
                    message: 'Email or Staff ID already exists'
                });
            }

            return res.status(500).json({
                message: 'Internal server error'
            });
        }
    }
);

module.exports = router;
