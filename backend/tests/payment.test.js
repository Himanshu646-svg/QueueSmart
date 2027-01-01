const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const request = require('supertest');

jest.mock('../config/razorpay', () => ({
    orders: {
        create: jest.fn()
    },
    payments: {
        fetch: jest.fn()
    }
}));

const app = require('../app');
const Cart = require('../models/cart');
const Order = require('../models/order');
const Product = require('../models/product');
const User = require('../models/user');
const WebhookEvent = require('../models/webhookEvent');
const razorpay = require('../config/razorpay');

const sign = (secret, content) =>
    crypto.createHmac('sha256', secret).update(content).digest('hex');

const postWebhook = (eventId, payload, signatureOverride) => {
    const rawBody = JSON.stringify(payload);
    const signature = signatureOverride ||
        sign(process.env.RAZORPAY_WEBHOOK_SECRET, rawBody);

    return request(app)
        .post('/api/payment/webhook')
        .set('x-razorpay-event-id', eventId)
        .set('x-razorpay-signature', signature)
        .set('Content-Type', 'application/json')
        .send(rawBody);
};

describe('Payment API reliability', () => {
    let user;
    let cookie;

    beforeEach(async () => {
        razorpay.orders.create.mockReset();
        razorpay.payments.fetch.mockReset();

        user = await User.create({
            name: 'Payment Test User',
            email: `payment-${Date.now()}-${Math.random()}@example.test`,
            password: 'not-used-by-these-tests',
            phone_number: '5550100'
        });

        const token = jwt.sign(
            { userId: user._id.toString() },
            process.env.JWT_SECRET
        );
        cookie = `token=${token}`;
    });

    test('creates an order using the persisted cart amount', async () => {
        const product = await Product.create({
            barcode: `barcode-${user._id}`,
            category: 'test',
            name: 'Test item',
            price: 250
        });
        await Cart.create({
            user: user._id,
            items: [{ product: product._id, quantity: 2 }]
        });
        razorpay.orders.create.mockResolvedValue({ id: 'rp_order_created' });

        const response = await request(app)
            .post('/api/payment/create-order')
            .set('Cookie', cookie);

        expect(response.status).toBe(201);
        expect(razorpay.orders.create).toHaveBeenCalledWith({
            amount: 50000,
            currency: 'INR',
            receipt: expect.stringMatching(/^receipt_/)
        });
        const order = await Order.findById(response.body.orderId);
        expect(order).toMatchObject({
            user: user._id,
            totalAmount: 50000,
            paymentStatus: 'pending',
            status: 'pending',
            razorpayOrderId: 'rp_order_created'
        });
    });

    test('verifies a captured payment only once when verification is retried', async () => {
        const order = await Order.create({
            user: user._id,
            items: [],
            totalAmount: 25000,
            razorpayOrderId: 'rp_order_verify'
        });
        const paymentId = 'rp_payment_verify';
        const verification = {
            razorpay_order_id: order.razorpayOrderId,
            razorpay_payment_id: paymentId,
            razorpay_signature: sign(
                process.env.RAZORPAY_KEY_SECRET,
                `${order.razorpayOrderId}|${paymentId}`
            ),
            orderId: order._id.toString()
        };
        razorpay.payments.fetch.mockResolvedValue({
            order_id: order.razorpayOrderId,
            amount: order.totalAmount,
            currency: 'INR',
            status: 'captured'
        });

        const firstResponse = await request(app)
            .post('/api/payment/verify')
            .set('Cookie', cookie)
            .send(verification);
        const retryResponse = await request(app)
            .post('/api/payment/verify')
            .set('Cookie', cookie)
            .send(verification);

        expect(firstResponse.status).toBe(200);
        expect(retryResponse.status).toBe(200);
        expect(retryResponse.body.message).toBe('Payment already verified');
        expect(razorpay.payments.fetch).toHaveBeenCalledTimes(1);
        await expect(Order.findById(order._id)).resolves.toMatchObject({
            paymentStatus: 'paid',
            status: 'confirmed',
            razorpayPaymentId: paymentId
        });
    });

    test('rejects a bad payment signature without fetching or updating the order', async () => {
        const order = await Order.create({
            user: user._id,
            items: [],
            totalAmount: 25000,
            razorpayOrderId: 'rp_order_bad_signature'
        });

        const response = await request(app)
            .post('/api/payment/verify')
            .set('Cookie', cookie)
            .send({
                razorpay_order_id: order.razorpayOrderId,
                razorpay_payment_id: 'rp_payment_bad_signature',
                razorpay_signature: 'a'.repeat(64),
                orderId: order._id.toString()
            });

        expect(response.status).toBe(400);
        expect(razorpay.payments.fetch).not.toHaveBeenCalled();
        await expect(Order.findById(order._id)).resolves.toMatchObject({
            paymentStatus: 'pending',
            status: 'pending'
        });
    });

    test('rejects a captured payment with an amount that differs from the order', async () => {
        const order = await Order.create({
            user: user._id,
            items: [],
            totalAmount: 25000,
            razorpayOrderId: 'rp_order_amount_mismatch'
        });
        const paymentId = 'rp_payment_amount_mismatch';
        razorpay.payments.fetch.mockResolvedValue({
            order_id: order.razorpayOrderId,
            amount: order.totalAmount - 1,
            currency: 'INR',
            status: 'captured'
        });

        const response = await request(app)
            .post('/api/payment/verify')
            .set('Cookie', cookie)
            .send({
                razorpay_order_id: order.razorpayOrderId,
                razorpay_payment_id: paymentId,
                razorpay_signature: sign(
                    process.env.RAZORPAY_KEY_SECRET,
                    `${order.razorpayOrderId}|${paymentId}`
                ),
                orderId: order._id.toString()
            });

        expect(response.status).toBe(400);
        expect(response.body.message).toBe('Payment amount or currency mismatch');
        await expect(Order.findById(order._id)).resolves.toMatchObject({
            paymentStatus: 'pending',
            status: 'pending',
            razorpayPaymentId: null
        });
    });
});

describe('Payment webhook reliability', () => {
    let user;
    let order;

    beforeEach(async () => {
        user = await User.create({
            name: 'Webhook Test User',
            email: `webhook-${Date.now()}-${Math.random()}@example.test`,
            password: 'not-used-by-these-tests',
            phone_number: '5550101'
        });
        order = await Order.create({
            user: user._id,
            items: [],
            totalAmount: 25000,
            razorpayOrderId: `rp_order_webhook_${user._id}`
        });
    });

    test('processes a captured event once and acknowledges its duplicate', async () => {
        const eventId = `evt_captured_${user._id}`;
        const payload = {
            event: 'payment.captured',
            payload: {
                payment: {
                    entity: {
                        id: 'rp_payment_webhook',
                        order_id: order.razorpayOrderId,
                        status: 'captured',
                        captured: true,
                        amount: order.totalAmount,
                        currency: 'INR'
                    }
                }
            }
        };

        const firstResponse = await postWebhook(eventId, payload);
        const duplicateResponse = await postWebhook(eventId, payload);

        expect(firstResponse.status).toBe(200);
        expect(firstResponse.body.message).toBe('Webhook processed successfully');
        expect(duplicateResponse.status).toBe(200);
        expect(duplicateResponse.body.message).toMatch(/already being processed or completed/);
        expect(await WebhookEvent.countDocuments({ event_id: eventId })).toBe(1);
        await expect(Order.findById(order._id)).resolves.toMatchObject({
            paymentStatus: 'paid',
            status: 'confirmed',
            razorpayPaymentId: 'rp_payment_webhook'
        });
        await expect(WebhookEvent.findOne({ event_id: eventId })).resolves.toMatchObject({
            status: 'processed'
        });
    });

    test('handles simultaneous deliveries of the same captured event once', async () => {
        const eventId = `evt_simultaneous_${user._id}`;
        const payload = {
            event: 'payment.captured',
            payload: {
                payment: {
                    entity: {
                        id: 'rp_payment_simultaneous',
                        order_id: order.razorpayOrderId,
                        status: 'captured',
                        captured: true,
                        amount: order.totalAmount,
                        currency: 'INR'
                    }
                }
            }
        };

        await WebhookEvent.init();
        const responses = await Promise.all([
            postWebhook(eventId, payload),
            postWebhook(eventId, payload)
        ]);

        expect(responses.map(response => response.status)).toEqual([200, 200]);
        expect(
            responses.filter(response =>
                response.body.message === 'Webhook processed successfully'
            )
        ).toHaveLength(1);
        expect(
            responses.filter(response =>
                response.body.message === 'Event already being processed or completed'
            )
        ).toHaveLength(1);
        expect(await WebhookEvent.countDocuments({ event_id: eventId })).toBe(1);
        await expect(Order.findById(order._id)).resolves.toMatchObject({
            paymentStatus: 'paid',
            status: 'confirmed',
            razorpayPaymentId: 'rp_payment_simultaneous'
        });
    });

    test('rejects an invalid webhook signature without recording an event', async () => {
        const eventId = `evt_bad_signature_${user._id}`;
        const payload = {
            event: 'payment.captured',
            payload: { payment: { entity: {} } }
        };

        const response = await postWebhook(eventId, payload, 'a'.repeat(64));

        expect(response.status).toBe(400);
        expect(await WebhookEvent.countDocuments({ event_id: eventId })).toBe(0);
        await expect(Order.findById(order._id)).resolves.toMatchObject({
            paymentStatus: 'pending'
        });
    });

    test('marks a pending order failed for a valid failed-payment event', async () => {
        const eventId = `evt_failed_${user._id}`;
        const payload = {
            event: 'payment.failed',
            payload: {
                payment: {
                    entity: {
                        id: 'rp_payment_failed',
                        order_id: order.razorpayOrderId,
                        status: 'failed',
                        amount: order.totalAmount,
                        currency: 'INR'
                    }
                }
            }
        };

        const response = await postWebhook(eventId, payload);

        expect(response.status).toBe(200);
        await expect(Order.findById(order._id)).resolves.toMatchObject({
            paymentStatus: 'failed',
            status: 'pending'
        });
        await expect(WebhookEvent.findOne({ event_id: eventId })).resolves.toMatchObject({
            status: 'processed'
        });
    });

    test('rejects a captured webhook with an amount that differs from the order', async () => {
        const eventId = `evt_amount_mismatch_${user._id}`;
        const payload = {
            event: 'payment.captured',
            payload: {
                payment: {
                    entity: {
                        id: 'rp_payment_mismatch',
                        order_id: order.razorpayOrderId,
                        status: 'captured',
                        captured: true,
                        amount: order.totalAmount + 1,
                        currency: 'INR'
                    }
                }
            }
        };

        const response = await postWebhook(eventId, payload);

        expect(response.status).toBe(500);
        expect(response.body.message).toBe('Webhook processing failed');
        await expect(Order.findById(order._id)).resolves.toMatchObject({
            paymentStatus: 'pending',
            status: 'pending',
            razorpayPaymentId: null
        });
        const webhookEvent = await WebhookEvent.findOne({ event_id: eventId });
        expect(webhookEvent.status).toBe('failed');
        expect(webhookEvent.error).toBe('Payment amount mismatch');
    });

    test('does not let failed or duplicate captured events overwrite a paid order', async () => {
        order.paymentStatus = 'paid';
        order.status = 'confirmed';
        order.razorpayPaymentId = 'rp_payment_already_paid';
        await order.save();

        const failedEventId = `evt_failed_after_paid_${user._id}`;
        const failedPayload = {
            event: 'payment.failed',
            payload: {
                payment: {
                    entity: {
                        id: 'rp_payment_late_failure',
                        order_id: order.razorpayOrderId,
                        status: 'failed',
                        amount: order.totalAmount,
                        currency: 'INR'
                    }
                }
            }
        };
        const duplicateEventId = `evt_duplicate_paid_${user._id}`;
        const duplicatePayload = {
            event: 'payment.captured',
            payload: {
                payment: {
                    entity: {
                        id: 'rp_payment_already_paid',
                        order_id: order.razorpayOrderId,
                        status: 'captured',
                        captured: true,
                        amount: order.totalAmount,
                        currency: 'INR'
                    }
                }
            }
        };

        const failedResponse = await postWebhook(failedEventId, failedPayload);
        const duplicateResponse = await postWebhook(duplicateEventId, duplicatePayload);

        expect(failedResponse.status).toBe(200);
        expect(duplicateResponse.status).toBe(200);
        await expect(Order.findById(order._id)).resolves.toMatchObject({
            paymentStatus: 'paid',
            status: 'confirmed',
            razorpayPaymentId: 'rp_payment_already_paid'
        });
        await expect(WebhookEvent.findOne({ event_id: failedEventId })).resolves.toMatchObject({
            status: 'processed'
        });
        await expect(WebhookEvent.findOne({ event_id: duplicateEventId })).resolves.toMatchObject({
            status: 'processed'
        });
    });
});
