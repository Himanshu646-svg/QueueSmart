import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Brand from "../components/Brand.jsx";
import { getOrderById } from "../services/paymentService.js";

const currency = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
});

function OrderSuccessPage() {
    const { orderId } = useParams();
    const navigate = useNavigate();
    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [retryCount, setRetryCount] = useState(0);

    useEffect(() => {
        let isMounted = true;

        const loadOrder = async () => {
            setLoading(true);
            setError("");

            try {
                const fetchedOrder = await getOrderById(orderId);

                if (!isMounted) return;

                if (fetchedOrder.paymentStatus !== "paid") {
                    setError("Payment for this order has not been confirmed.");
                    return;
                }

                setOrder(fetchedOrder);
            } catch (loadError) {
                if (isMounted) {
                    setError(loadError.message || "Couldn't load your order details.");
                }
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        loadOrder();

        return () => {
            isMounted = false;
        };
    }, [orderId, retryCount]);

    return (
        <div className="app-shell checkout-page-shell order-success-page">
            <header className="topbar checkout-topbar">
                <Brand to="/scanner" className="shop-brand" />
                <button
                    className="checkout-back"
                    type="button"
                    onClick={() => navigate("/scanner")}
                >
                    Back to shop
                </button>
            </header>

            <main className="order-success-layout">
                {loading ? (
                    <div className="checkout-loading" role="status">
                        <span className="spinner" />
                        <span>Loading your order…</span>
                    </div>
                ) : error ? (
                    <section className="checkout-error" role="alert">
                        <strong>We couldn't confirm your order.</strong>
                        <p>{error}</p>
                        <div className="order-success-actions">
                            <button
                                className="primary-button"
                                type="button"
                                onClick={() => setRetryCount((count) => count + 1)}
                            >
                                Try again
                            </button>
                            <button
                                className="checkout-return-link"
                                type="button"
                                onClick={() => navigate("/scanner")}
                            >
                                Return to shop
                            </button>
                        </div>
                    </section>
                ) : order ? (
                    <section className="order-success-card" role="status">
                        <span className="payment-success-mark" aria-hidden="true">✓</span>
                        <p className="eyebrow">ORDER CONFIRMED</p>
                        <h1>Thank you for shopping with QueueSmart.</h1>
                        <p className="order-success-message">
                            Your payment was verified and your order is confirmed.
                        </p>

                        <dl className="order-success-meta">
                            <div>
                                <dt>Order ID</dt>
                                <dd>{order._id}</dd>
                            </div>
                            {order.razorpayPaymentId && (
                                <div>
                                    <dt>Payment reference</dt>
                                    <dd>{order.razorpayPaymentId}</dd>
                                </div>
                            )}
                        </dl>

                        <div className="order-success-items">
                            <h2>Items purchased</h2>
                            {order.items.map((item, index) => (
                                <article
                                    className="order-success-item"
                                    key={item._id || `${item.product}-${index}`}
                                >
                                    <div>
                                        <strong>{item.name}</strong>
                                        <span>
                                            {item.quantity} × {currency.format(item.price)}
                                        </span>
                                    </div>
                                    <strong>{currency.format(item.subtotal)}</strong>
                                </article>
                            ))}
                            <div className="order-success-total">
                                <strong>Total paid</strong>
                                <strong>{currency.format(order.totalAmount / 100)}</strong>
                            </div>
                        </div>

                        <button
                            className="primary-button"
                            type="button"
                            onClick={() => navigate("/scanner")}
                        >
                            Start a new shop <span aria-hidden="true">→</span>
                        </button>
                    </section>
                ) : null}
            </main>
        </div>
    );
}

export default OrderSuccessPage;
