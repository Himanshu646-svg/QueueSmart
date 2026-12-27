
const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const mongoose = require('mongoose');

const Cart = require('../models/cart');
const Order = require('../models/order');
const authenticate = require('../middleware/validate');
const razorpay = require('../config/razorpay');
const { buffer } = require('stream/consumers');



router.post('/create-order', authenticate, async (req, res) => {
    try {
        // Fetch logged-in user's cart
        const cart = await Cart.findOne({
            user: req.user.userId
        }).populate('items.product');

        if (!cart || cart.items.length === 0) {
            return res.status(400).json({
                message: 'Cart is empty'
            });
        }

        let total = 0;

        const orderItems = cart.items.map(item => {
            if (!item.product) {
                throw new Error('Product not found');
            }

            const price = item.product.price;
            const quantity = item.quantity;

            if (
                !Number.isSafeInteger(price) ||
                price < 0 ||
                !Number.isInteger(quantity) ||
                quantity < 1
            ) {
                throw new Error('Invalid cart item');
            }

            const subtotal = price * quantity;
            total += subtotal;

            return {
                product: item.product._id,
                name: item.product.name,
                price,
                quantity,
                subtotal
            };
        });

        if (!Number.isSafeInteger(total) || total <= 0) {
            return res.status(400).json({
                message: 'Invalid order amount'
            });
        }

     
        const amountInPaise = total * 100;

        if (!Number.isSafeInteger(amountInPaise)) {
            return res.status(400).json({
                message: 'Invalid order amount'
            });
        }

        const razorpayOrder = await razorpay.orders.create({
            amount: amountInPaise,
            currency: 'INR',
            receipt: `receipt_${Date.now()}`
        });

       
        const newOrder = await Order.create({
            user: req.user.userId,
            items: orderItems,
            totalAmount: amountInPaise,
            paymentStatus: 'pending',
            status: 'pending',
            razorpayOrderId: razorpayOrder.id
        });

        return res.status(201).json({
            message: 'Payment order created',
            key: process.env.RAZORPAY_KEY_ID,
            razorpayOrderId: razorpayOrder.id,
            amount: amountInPaise,
            currency: 'INR',
            orderId: newOrder._id
        });

    } catch (error) {
        console.error('Create order error:', error);

        return res.status(500).json({
            message: 'Unable to create payment order'
        });
    }
});


router.post('/verify', authenticate, async (req, res) => {
    try {
        const {
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature,
            orderId
        } = req.body;

        if (
            typeof razorpay_order_id !== 'string' ||
            typeof razorpay_payment_id !== 'string' ||
            typeof razorpay_signature !== 'string' ||
            typeof orderId !== 'string' ||
            !/^[a-f\d]{64}$/i.test(razorpay_signature)
        ) {
            return res.status(400).json({
                message: 'Payment details are missing'
            });
        }
        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({
                message: 'Invalid order ID'
            });
        }



        const order = await Order.findOne({
            _id: orderId,
            user: req.user.userId
        });

        if (!order) {
            return res.status(404).json({
                message: 'Order not found'
            });
        }


        if (order.razorpayOrderId !== razorpay_order_id) {
            return res.status(400).json({
                message: 'Razorpay order ID mismatch'
            });
        }


        const expectedSignature = crypto
            .createHmac(
                'sha256',
                process.env.RAZORPAY_KEY_SECRET
            )
            .update(
                `${razorpay_order_id}|${razorpay_payment_id}`
            )
            .digest('hex');

        const expected = Buffer.from(expectedSignature, 'hex');
        const received = Buffer.from(razorpay_signature, 'hex');

        const isValid =
            received.length === expected.length &&
            crypto.timingSafeEqual(expected, received);

        if (!isValid) {
            return res.status(400).json({
                message: 'Invalid payment signature'
            });
        }

        if (order.paymentStatus === 'paid') {

            if (order.razorpayPaymentId === razorpay_payment_id) {
                return res.status(200).json({
                    message: 'Payment already verified',
                    order
                });
            }

            return res.status(409).json({
                message: 'Order has already been paid'
            });
        }


        const payment = await razorpay.payments.fetch(
            razorpay_payment_id
        );


        if (payment.order_id !== order.razorpayOrderId) {
            return res.status(400).json({
                message: 'Payment does not belong to this order'
            });
        }



        if (
            payment.amount !== order.totalAmount ||
            payment.currency !== 'INR'
        ) {
            return res.status(400).json({
                message: 'Payment amount or currency mismatch'
            });
        }

        if (payment.status !== 'captured') {
            return res.status(400).json({
                message: 'Payment is not captured yet',
                paymentStatus: payment.status
            });
        }



        order.paymentStatus = 'paid';
        order.status = 'confirmed';
        order.razorpayPaymentId = razorpay_payment_id;

        await order.save();


        return res.status(200).json({
            message: 'Payment verified successfully',
            order
        });

    } catch (error) {
        console.error('Payment verification error:', error);

        return res.status(500).json({
            message: 'Payment verification failed'
        });
    }
});



router.get('/orders/:orderId', authenticate, async (req, res) => {
    try {
        const orderId = req.params.orderId;

        if (!mongoose.Types.ObjectId.isValid(orderId)) {
    return res.status(400).json({
        message: 'Invalid order ID'
    });
}

        const order = await Order.findOne({
            _id: orderId,
            user: req.user.userId
        });

        if (!order) {
            return res.status(404).json({
                message: 'Order not found'
            });
        }

        return res.status(200).json({
            message: 'Order fetched successfully',
            order
        });

    } catch (error) {
        console.error('Get order error:', error);
        return res.status(500).json({
            message: 'Unable to load order'
        });
    }
});


router.post('/webhook', async (req, res) => {
    try {
        // 1. Read Razorpay signature from request headers
        const reqsignature = req.headers['x-razorpay-signature'];

        // 2. Get original raw request body
        const rawdata = req.rawBody;

        // 3. Validate required data
        if (
            !reqsignature ||
            typeof reqsignature !== 'string' ||
            !/^[a-f\d]{64}$/i.test(reqsignature) ||
            !rawdata
        ) {
            return res.status(400).json({
                message: 'Missing or invalid webhook data'
            });
        }

        // 4. Generate expected HMAC signature
        const expectedsignature = crypto
            .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
            .update(rawdata)
            .digest('hex');

        // 5. Convert signatures into Buffers
        const expected = Buffer.from(expectedsignature, 'hex');
        const received = Buffer.from(reqsignature, 'hex');

        // 6. Compare signatures safely
        const isValid =
            expected.length === received.length &&
            crypto.timingSafeEqual(expected, received);

        // 7. Reject invalid requests
        if (!isValid) {
            return res.status(400).json({
                message: 'Invalid webhook signature'
            });
        }

        // 8. Signature verified. Process event in next step.
        console.log('Webhook signature verified');
console.log('Webhook event:', req.body.event);
console.log('Webhook payload:', JSON.stringify(req.body.payload, null, 2));
        return res.status(200).json({
            message: 'Webhook received successfully'
        });

        

    } catch (error) {
        console.error('Webhook error:', error);

        return res.status(500).json({
            message: 'Webhook processing failed'
        });
    }
});

module.exports = router;
