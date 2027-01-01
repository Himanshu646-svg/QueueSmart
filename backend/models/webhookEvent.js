const mongoose = require('mongoose');

const webhookSchema = new mongoose.Schema({
    event_id: {
        type: String,
        required: true,
        unique: true
    },
    event_type: {
        type: String,
        required: true
    },
    order_id: {
        type: String,
        default: null
    },
    payment_id: {
        type: String,
        default: null
    },
    status: {
        type: String,
        enum: ['received', 'processed', 'failed', 'ignored', 'processing'],
        default: 'received'
    },
    error: {
        type: String,
        default: null
    },
    payload: {
        type: mongoose.Schema.Types.Mixed,
        required: true
    }
}, { timestamps: true });

module.exports = mongoose.model('WebhookEvent', webhookSchema);