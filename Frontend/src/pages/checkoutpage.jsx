
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Brand from "../components/Brand.jsx";
import { clearCart, getCart, validateCart } from "../services/cartservice.js";
import { createPaymentOrder, verifyPayment } from "../services/paymentService.js";

const currency = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
});

function CheckoutPage() {
    const navigate = useNavigate();

    const [cart, setCart] = useState({ items: [], total: 0 });
    const [loading, setLoading] = useState(true);
    const [paymentLoading, setPaymentLoading] = useState(false);
    const [error, setError] = useState("");

    const itemCount = useMemo(
        () => cart.items.reduce((count, item) => count + item.quantity, 0),
        [cart.items]
    );

    // Load cart and validate it
    useEffect(() => {
        let isMounted = true;

        const loadOrderSummary = async () => {
            setError("");

            try {
                const currentCart = await getCart();

                if (!isMounted) return;

                if (!currentCart.items.length) {
                    navigate("/scanner", { replace: true });
                    return;
                }

                const validation = await validateCart();

                if (isMounted) {
                    setCart({
                        ...currentCart,
                        total: validation.total
                    });
                }

            } catch (loadError) {
                if (isMounted) {
                    setError(
                        loadError.message ||
                        "Couldn't load your order summary."
                    );
                }
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        loadOrderSummary();

        return () => {
            isMounted = false;
        };
    }, [navigate]);


    // Handle Razorpay payment
    const handlePayment = async () => {
        try {
            setPaymentLoading(true);
            setError("");

            // 1. Create order using backend
            const order = await createPaymentOrder();

            // 2. Check Razorpay SDK
            if (!window.Razorpay) {
                throw new Error("Razorpay SDK failed to load.");
            }

            // 3. Configure Razorpay
            const options = {
                key: order.key,
                amount: order.amount,
                currency: order.currency,
                name: "QueueSmart",
                description: "Smart Shopping Payment",
                order_id: order.razorpayOrderId,

                // 4. Handle successful payment
                handler: async function (response) {
                    try {
                        setPaymentLoading(true);

                        await verifyPayment(
                            response,
                            order.orderId
                        );

                        try {
                            await clearCart();
                        } catch (clearError) {
                            setError(
                                `Payment was verified, but we couldn't empty your basket. ${
                                    clearError.message ||
                                    "Please refresh your basket before trying again."
                                }`
                            );
                            return;
                        }

                        navigate(
                            `/order-success/${encodeURIComponent(order.orderId)}`,
                            { replace: true }
                        );

                    } catch (verificationError) {
                        setError(
                            verificationError.message ||
                            "Payment verification failed"
                        );
                    } finally {
                        setPaymentLoading(false);
                    }
                },

                modal: {
                    ondismiss: function () {
                        setPaymentLoading(false);
                        console.log("Payment window closed");
                    }
                },

                theme: {
                    color: "#286b44"
                }
            };

            // 5. Open Razorpay Checkout
            const razorpay = new window.Razorpay(options);

            razorpay.on("payment.failed", function (response) {
                console.error("Payment failed:", response.error);

                setError(
                    response.error.description ||
                    "Payment failed. Please try again."
                );

                setPaymentLoading(false);
            });

            razorpay.open();

        } catch (error) {
            setError(
                error.message ||
                "Unable to start payment."
            );

            setPaymentLoading(false);
        }
    };


    return (
        <div className="app-shell checkout-page-shell">
            <header className="topbar checkout-topbar">
                <Brand to="/scanner" className="shop-brand" />

                <div className="checkout-progress">
                    <span>Basket</span>
                    <span>/</span>
                    <strong>Checkout</strong>
                </div>

                <button
                    className="checkout-back"
                    type="button"
                    onClick={() => navigate("/scanner")}
                >
                    ← Back to basket
                </button>
            </header>

            <main className="checkout-layout">
                <div className="checkout-intro">
                    <p className="eyebrow">Almost there</p>
                    <h1>Complete your order</h1>
                    <p>Review your scanned items before you finish.</p>
                    <ol className="checkout-steps" aria-label="Checkout progress">
                        <li className="is-complete"><span aria-hidden="true">✓</span>Basket</li>
                        <li className="checkout-step-line" aria-hidden="true" />
                        <li className="is-current" aria-current="step"><span>2</span>Review</li>
                        <li className="checkout-step-line" aria-hidden="true" />
                        <li><span>3</span>Payment</li>
                    </ol>
                </div>

                {loading ? (
                    <div className="checkout-loading">
                        <span className="spinner" />
                        <span>Checking your basket…</span>
                    </div>
                ) : error && !cart.items.length ? (
                    <section className="checkout-error">
                        <strong>We couldn't prepare your checkout.</strong>
                        <p>{error}</p>

                        <button
                            className="primary-button"
                            onClick={() => navigate("/scanner")}
                        >
                            Return to basket
                        </button>
                    </section>
                ) : (
                    <div className="checkout-grid">
                        <section
                            className="checkout-summary-card"
                            aria-labelledby="order-summary-title"
                        >
                            <div className="checkout-card-heading">
                                <div>
                                    <span className="section-kicker">
                                        YOUR SHOPPING
                                    </span>

                                    <h2 id="order-summary-title">
                                        Order summary
                                    </h2>
                                </div>

                                <span className="checkout-item-count">
                                    {itemCount} {itemCount === 1 ? "item" : "items"} in your basket
                                </span>
                            </div>

                            <div className="checkout-items">
                                {cart.items.map((item) => (
                                    <article
                                        className="checkout-item"
                                        key={item.product._id}
                                    >
                                        <span className="checkout-product-icon" aria-hidden="true">
                                            <svg viewBox="0 0 24 24" fill="none">
                                                <path d="M5 8h14l-1.2 12H6.2L5 8Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                                                <path d="M9 9V6a3 3 0 0 1 6 0v3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                                            </svg>
                                        </span>
                                        <div className="checkout-product-details">
                                            <strong>
                                                {item.product.name}
                                            </strong>

                                            <span>
                                                {item.quantity} × {currency.format(item.product.price)}
                                            </span>
                                        </div>

                                        <strong className="checkout-line-total">
                                            {currency.format(item.subtotal)}
                                        </strong>
                                    </article>
                                ))}
                            </div>

                            <div className="checkout-totals" aria-label="Order totals">
                                <div>
                                    <span>Subtotal</span>
                                    <span>
                                        {currency.format(cart.total)}
                                    </span>
                                </div>

                                <div className="checkout-grand-total">
                                    <strong>Amount due</strong>
                                    <strong>
                                        {currency.format(cart.total)}
                                    </strong>
                                </div>
                            </div>
                            <p className="checkout-reassurance">
                                <span aria-hidden="true">✓</span>
                                Your total is based on the prices of scanned items.
                            </p>
                        </section>

                        <aside className="checkout-payment-card">
                            <div className="checkout-payment-hero">
                                <div>
                                    <p className="checkout-payment-label">
                                        Your order total
                                    </p>

                                    <p className="checkout-amount">
                                        {currency.format(cart.total)}
                                    </p>

                                    <span className="checkout-payment-count">
                                        {itemCount} items
                                    </span>
                                </div>
                            </div>

                            <div className="checkout-payment-content">
                                <div className="checkout-secure-note">
                                    <span className="checkout-lock" aria-hidden="true">
                                        <svg viewBox="0 0 24 24" fill="none">
                                            <rect x="5" y="10" width="14" height="11" rx="2" stroke="currentColor" strokeWidth="1.7" />
                                            <path d="M8 10V7a4 4 0 1 1 8 0v3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                                        </svg>
                                    </span>
                                    <span>Secure checkout</span>
                                    <span className="checkout-secure-provider">Powered by Razorpay</span>
                                </div>

                                {error && (
                                    <p className="checkout-payment-error" role="alert">
                                        {error}
                                    </p>
                                )}

                                <button
                                    className="checkout-pay-button"
                                    type="button"
                                    onClick={handlePayment}
                                    disabled={paymentLoading}
                                    aria-busy={paymentLoading}
                                >
                                    {paymentLoading ? (
                                        <><span className="spinner" /> Opening secure payment…</>
                                    ) : (
                                        <>Pay {currency.format(cart.total)} securely <span aria-hidden="true">→</span></>
                                    )}
                                </button>

                                <p className="checkout-payment-footnote">
                                    You’ll review and confirm your payment in the secure payment window.
                                </p>

                                <button
                                    className="checkout-return-link"
                                    type="button"
                                    onClick={() => navigate("/scanner")}
                                >
                                    Return to basket
                                </button>
                            </div>
                        </aside>
                    </div>
                )}
            </main>
        </div>
    );
}

export default CheckoutPage;
