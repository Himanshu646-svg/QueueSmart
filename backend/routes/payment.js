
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
        // 1. Get Razorpay signature and original request body
        const receivedSignature = req.headers['x-razorpay-signature'];
        const rawBody = req.rawBody;

        // 2. Validate required data
        if (
            !receivedSignature ||
            typeof receivedSignature !== 'string' ||
            !/^[a-f\d]{64}$/i.test(receivedSignature) ||
            !Buffer.isBuffer(rawBody)
        ) {
            return res.status(400).json({
                message: 'Missing or invalid webhook data'
            });
        }

        if (!process.env.RAZORPAY_WEBHOOK_SECRET) {
            console.error('RAZORPAY_WEBHOOK_SECRET is missing');

            return res.status(500).json({
                message: 'Webhook configuration error'
            });
        }

        // 3. Generate expected signature
        const expectedSignature = crypto
            .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
            .update(rawBody)
            .digest('hex');

        // 4. Compare signatures safely
        const expectedBuffer = Buffer.from(expectedSignature, 'hex');
        const receivedBuffer = Buffer.from(receivedSignature, 'hex');

        const isValid =
            expectedBuffer.length === receivedBuffer.length &&
            crypto.timingSafeEqual(expectedBuffer, receivedBuffer);

        if (!isValid) {
            return res.status(400).json({
                message: 'Invalid webhook signature'
            });
        }

        // 5. Signature verified
        const event = req.body.event;

        console.log('Webhook event:', event);

        // 6. Handle successful payment events
        if (
            event === 'payment.captured' ||
            event === 'order.paid'
        ) {
            const payment = req.body.payload?.payment?.entity;

            // Validate payment data
            if (
                !payment ||
                payment.status !== 'captured' ||
                payment.captured !== true ||
                !payment.id ||
                !payment.order_id ||
                !Number.isSafeInteger(payment.amount) ||
                payment.currency !== 'INR'
            ) {
                return res.status(400).json({
                    message: 'Invalid payment event data'
                });
            }

            // Find and atomically update the local order
            const updatedOrder = await Order.findOneAndUpdate(
                {
                    razorpayOrderId: payment.order_id,
                    totalAmount: payment.amount,
                    paymentStatus: { $in: ['pending', 'failed'] }
                },
                {
                    $set: {
                        paymentStatus: 'paid',
                        status: 'confirmed',
                        razorpayPaymentId: payment.id
                    }
                },
                {
                    returnDocument: 'after'
                }
            );

            if (updatedOrder) {
                console.log('Order marked as paid:', updatedOrder._id);
            } else {
                // Check whether it was already processed or data mismatched
                const existingOrder = await Order.findOne({
                    razorpayOrderId: payment.order_id
                });

                if (!existingOrder) {
                    console.error('Local order not found:', payment.order_id);
                } else if (existingOrder.totalAmount !== payment.amount) {
                    console.error('Payment amount mismatch:', payment.order_id);
                } else if (existingOrder.paymentStatus === 'paid') {
                    console.log('Payment already processed:', payment.order_id);
                }
            }
        }

        // 7. Handle failed payment events
        else if (event === 'payment.failed') {
            const payment = req.body.payload?.payment?.entity;

            // Validate failed payment data
            if (
                !payment ||
                payment.status !== 'failed' ||
                !payment.id ||
                !payment.order_id ||
                !Number.isSafeInteger(payment.amount) ||
                payment.currency !== 'INR'
            ) {
                return res.status(400).json({
                    message: 'Invalid failed payment event data'
                });
            }

            // Mark as failed only if the order is not already paid
            const updatedOrder = await Order.findOneAndUpdate(
                {
                    razorpayOrderId: payment.order_id,
                    totalAmount: payment.amount,
                    paymentStatus: 'pending'
                },
                {
                    $set: {
                        paymentStatus: 'failed'
                    }
                },
                {
                    returnDocument: 'after'
                }
            );

            if (updatedOrder) {
                console.log('Order payment marked as failed:', updatedOrder._id);
            } else {
                const existingOrder = await Order.findOne({
                    razorpayOrderId: payment.order_id
                });

                if (!existingOrder) {
                    console.error('Local order not found:', payment.order_id);
                } else if (existingOrder.totalAmount !== payment.amount) {
                    console.error('Failed payment amount mismatch:', payment.order_id);
                } else if (existingOrder.paymentStatus === 'paid') {
                    console.log(
                        'Ignoring failed event because order is already paid:',
                        payment.order_id
                    );
                }
            }
        }

        // 8. Acknowledge unknown events without processing them
        else {
            console.log('Unhandled webhook event:', event);
        }

        // 9. Acknowledge the webhook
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
