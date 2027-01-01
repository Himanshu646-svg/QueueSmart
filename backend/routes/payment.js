const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const mongoose = require('mongoose');
const WebhookEvent = require('../models/webhookEvent');
const Cart = require('../models/cart');
const Order = require('../models/order');
const authenticate = require('../middleware/validate');
const razorpay = require('../config/razorpay');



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
    let webhookEvent;

    try {
        // 1. Verify Razorpay signature
        const receivedSignature = req.headers['x-razorpay-signature'];
        const eventId = req.headers['x-razorpay-event-id'];
        const rawBody = req.rawBody;

        if (
            !receivedSignature ||
            !/^[a-f\d]{64}$/i.test(receivedSignature) ||
            !Buffer.isBuffer(rawBody)
        ) {
            return res.status(400).json({
                message: 'Missing or invalid webhook data'
            });
        }

        const expectedSignature = crypto
            .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
            .update(rawBody)
            .digest('hex');

        const isValid = crypto.timingSafeEqual(
            Buffer.from(expectedSignature, 'hex'),
            Buffer.from(receivedSignature, 'hex')
        );

        if (!isValid) {
            return res.status(400).json({
                message: 'Invalid webhook signature'
            });
        }

        if (!eventId) {
            return res.status(400).json({
                message: 'Missing webhook event ID'
            });
        }

        // 2. Extract event details
        const event = req.body.event;
        const payment = req.body.payload?.payment?.entity;

        if (!event) {
            return res.status(400).json({
                message: 'Missing event type'
            });
        }

        const orderId = payment?.order_id || null;
        const paymentId = payment?.id || null;

        // 3. Check whether this event was already recorded
       webhookEvent = await WebhookEvent.findOne({
    event_id: eventId
});

if (!webhookEvent) {
    try {
        webhookEvent = await WebhookEvent.create({
            event_id: eventId,
            event_type: event,
            order_id: orderId,
            payment_id: paymentId,
            payload: req.body,
            status: 'received'
        });
    } catch (error) {
        if (error.code !== 11000) {
            throw error;
        }

        // Another request created this event simultaneously.
        webhookEvent = await WebhookEvent.findOne({
            event_id: eventId
        });
    }
}

// Atomically claim the event.
const claimedEvent = await WebhookEvent.findOneAndUpdate(
    {
        event_id: eventId,
        status: 'received'
    },
    {
        $set: {
            status: 'processing',
            error: null,
            payload: req.body
        }
    },
    { new: true }
);

if (!claimedEvent) {
    return res.status(200).json({
        message: 'Event already being processed or completed'
    });
}

webhookEvent = claimedEvent;

        // 4. Handle successful payment
        if (
            event === 'payment.captured' ||
            event === 'order.paid'
        ) {
            if (
                !payment ||
                payment.status !== 'captured' ||
                payment.captured !== true ||
                !payment.id ||
                !payment.order_id ||
                !Number.isSafeInteger(payment.amount) ||
                payment.currency !== 'INR'
            ) {
                throw new Error('Invalid payment event data');
            }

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
                { new: true }
            );

            if (!updatedOrder) {
                const existingOrder = await Order.findOne({
                    razorpayOrderId: payment.order_id
                });

                if (!existingOrder) {
                    throw new Error('Local order not found');
                }

                if (existingOrder.totalAmount !== payment.amount) {
                    throw new Error('Payment amount mismatch');
                }

                if (
                    existingOrder.paymentStatus !== 'paid' ||
                    existingOrder.razorpayPaymentId !== payment.id
                ) {
                    throw new Error('Order state conflict');
                }
            }
        }

        // 5. Handle failed payment
        else if (event === 'payment.failed') {
            if (
                !payment ||
                payment.status !== 'failed' ||
                !payment.id ||
                !payment.order_id ||
                !Number.isSafeInteger(payment.amount) ||
                payment.currency !== 'INR'
            ) {
                throw new Error('Invalid failed payment event data');
            }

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
                { new: true }
            );

            if (!updatedOrder) {
                const existingOrder = await Order.findOne({
                    razorpayOrderId: payment.order_id
                });

                if (!existingOrder) {
                    throw new Error('Local order not found');
                }

                if (existingOrder.totalAmount !== payment.amount) {
                    throw new Error('Payment amount mismatch');
                }

                // Already paid or failed: don't overwrite its state.
            }
        }

        // 6. Ignore unsupported events
        else {
            webhookEvent.status = 'ignored';
            await webhookEvent.save();

            return res.status(200).json({
                message: 'Event ignored'
            });
        }

        // 7. Mark event as processed
        webhookEvent.status = 'processed';
        await webhookEvent.save();

        return res.status(200).json({
            message: 'Webhook processed successfully'
        });

    } catch (error) {

        // 8. Record processing failure
        if (webhookEvent) {
            webhookEvent.status = 'failed';
            webhookEvent.error = error.message;
            await webhookEvent.save();
        }

        console.error('Webhook error:', error);

        return res.status(500).json({
            message: 'Webhook processing failed'
        });
    }
});


module.exports = router;
