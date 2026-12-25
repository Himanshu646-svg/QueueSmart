
import { API_URL } from "./config.js";

const PAYMENT_API_URL = `${API_URL}/api/payment`;

export async function createPaymentOrder() {
    const response = await fetch(`${PAYMENT_API_URL}/create-order`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        credentials: "include"
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Unable to create payment order");
    }

    return data;
}

export async function getOrderById(orderId) {
    const response = await fetch(
        `${PAYMENT_API_URL}/orders/${encodeURIComponent(orderId)}`,
        {
            method: "GET",
            credentials: "include"
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Unable to load order details");
    }

    return data.order;
}

export async function verifyPayment(paymentResponse, orderId) {
    const response = await fetch(`${PAYMENT_API_URL}/verify`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
            razorpay_order_id: paymentResponse.razorpay_order_id,
            razorpay_payment_id: paymentResponse.razorpay_payment_id,
            razorpay_signature: paymentResponse.razorpay_signature,
            orderId,
        }),
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Payment verification failed");
    }

    return data;
}
