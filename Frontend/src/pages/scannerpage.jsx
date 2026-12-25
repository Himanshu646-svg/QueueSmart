import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Brand from "../components/Brand.jsx";
import Scanner from "../components/scanner/scanner.jsx";
import { logoutUser } from "../services/authservice.js";
import {
    addToCart,
    clearCart,
    getCart,
    removeCartItem,
    updateCartItem,
} from "../services/cartservice.js";

const currency = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
});

function ScannerPage() {
    const navigate = useNavigate();
    const [barcode, setBarcode] = useState("");
    const [cart, setCart] = useState({ items: [], total: 0 });
    const [loadingCart, setLoadingCart] = useState(true);
    const [adding, setAdding] = useState(false);
    const [busyItem, setBusyItem] = useState("");
    const [clearing, setClearing] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);
    const [error, setError] = useState("");
    const [cartError, setCartError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    const itemCount = useMemo(
        () => cart.items.reduce((count, item) => count + item.quantity, 0),
        [cart.items]
    );

    const refreshCart = useCallback(async () => {
        setCartError("");
        const nextCart = await getCart();
        setCart(nextCart);
    }, []);

    useEffect(() => {
        let isMounted = true;

        getCart()
            .then((nextCart) => {
                if (isMounted) setCart(nextCart);
            })
            .catch((cartLoadError) => {
                if (isMounted) setCartError(cartLoadError.message || "Couldn't load your basket.");
            })
            .finally(() => {
                if (isMounted) setLoadingCart(false);
            });

        return () => {
            isMounted = false;
        };
    }, []);

    const handleScanSuccess = useCallback((value) => {
        setBarcode(value);
        setError("");
        setSuccessMessage("");
    }, []);

    const handleAddToCart = async (event) => {
        event.preventDefault();
        const normalizedBarcode = barcode.trim();
        if (!normalizedBarcode) {
            setError("Enter a product barcode or scan one with your camera.");
            return;
        }

        setAdding(true);
        setError("");
        setCartError("");
        setSuccessMessage("");
        try {
            const result = await addToCart(normalizedBarcode);
            await refreshCart();
            setBarcode("");
            setSuccessMessage(result.message || "Added to your basket.");
        } catch (addError) {
            setError(addError.message || "Couldn't add that product. Please try again.");
        } finally {
            setAdding(false);
        }
    };

    const changeQuantity = async (item, quantity) => {
        setBusyItem(item.product._id);
        setCartError("");
        try {
            await updateCartItem(item.product._id, quantity);
            await refreshCart();
        } catch (updateError) {
            setCartError(updateError.message || "Couldn't update this item.");
        } finally {
            setBusyItem("");
        }
    };

    const handleRemove = async (item) => {
        setBusyItem(item.product._id);
        setCartError("");
        try {
            await removeCartItem(item.product._id);
            await refreshCart();
        } catch (removeError) {
            setCartError(removeError.message || "Couldn't remove this item.");
        } finally {
            setBusyItem("");
        }
    };

    const handleClearCart = async () => {
        if (!window.confirm("Empty your basket? This removes every scanned item.")) {
            return;
        }

        setClearing(true);
        setCartError("");
        setSuccessMessage("");
        try {
            await clearCart();
            await refreshCart();
        } catch (clearError) {
            setCartError(clearError.message || "Couldn't empty your basket.");
        } finally {
            setClearing(false);
        }
    };

    const handleLogout = async () => {
        setLoggingOut(true);
        setError("");
        try {
            await logoutUser();
            navigate("/", { replace: true });
        } catch (logoutError) {
            setError(logoutError.message || "Couldn't log out. Please try again.");
        } finally {
            setLoggingOut(false);
        }
    };

    return (
        <div className="app-shell">
            <header className="topbar">
                <Brand to="/scanner" className="shop-brand" />
                <div className="topbar-right">
                    <span className="user-chip">
                        <span className="user-avatar">Q</span>
                        Shopper
                    </span>
                    <button className="text-button" type="button" onClick={handleLogout} disabled={loggingOut}>
                        {loggingOut ? "Signing out…" : "Sign out"}
                    </button>
                </div>
            </header>

            <main className="shop-layout">
                <section className="welcome-row">
                    <div>
                        <p className="eyebrow">QueueSmart · self checkout</p>
                        <h1>Build your basket.</h1>
                        <p>Scan as you shop. Your running total stays right here.</p>
                    </div>
                    <span className="store-status"><span className="status-dot" /> Scanner ready</span>
                </section>

                <div className="shop-grid">
                    <section className="shop-main" aria-label="Product scanning">
                        <div className="panel scanner-panel">
                            <div className="panel-heading">
                                <div>
                                    <span className="section-kicker">01 / ADD ITEMS</span>
                                    <h2>Scan your next item</h2>
                                    <p>Keep the barcode inside the frame until it is recognised.</p>
                                </div>
                                <span className="scanner-badge"><span className="status-dot" /> Camera scanner</span>
                            </div>

                            <div className="scan-stage">
                                <div className="scanner-widget">
                                    <Scanner onScanSuccess={handleScanSuccess} />
                                </div>
                            </div>

                            <form className="manual-entry" onSubmit={handleAddToCart}>
                                <label htmlFor="barcode">Or enter a barcode manually</label>
                                <div className="input-row">
                                    <input
                                        className="text-input"
                                        id="barcode"
                                        type="text"
                                        inputMode="numeric"
                                        autoComplete="off"
                                        placeholder="Type or scan a product barcode"
                                        value={barcode}
                                        onChange={(event) => {
                                            setBarcode(event.target.value);
                                            setError("");
                                            setSuccessMessage("");
                                        }}
                                    />
                                    <button className="primary-button" type="submit" disabled={adding}>
                                        {adding ? <><span className="spinner" /> Adding…</> : <>Add item <span aria-hidden="true">→</span></>}
                                    </button>
                                </div>
                                {error && <p className="feedback feedback-error" role="alert">{error}</p>}
                                {successMessage && <p className="feedback feedback-success" role="status">{successMessage}</p>}
                                <div className="scanner-hint">
                                    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.7" />
                                        <path d="M12 11v5m0-8h.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                                    </svg>
                                    Good lighting helps the camera recognise barcodes faster.
                                </div>
                            </form>
                        </div>

                        <div className="panel scanner-panel">
                            <div className="panel-heading">
                                <div>
                                    <span className="section-kicker">QUICK TIPS</span>
                                    <h2>A smoother scan</h2>
                                    <p>Small adjustments can help the camera read a barcode.</p>
                                </div>
                            </div>
                            <div className="scanner-tips">
                                <div className="scanner-tip">
                                    <span>01</span>
                                    <p>Keep the barcode flat and inside the frame.</p>
                                </div>
                                <div className="scanner-tip">
                                    <span>02</span>
                                    <p>Move closer in bright, even light.</p>
                                </div>
                                <div className="scanner-tip">
                                    <span>03</span>
                                    <p>Or type the barcode if scanning is not available.</p>
                                </div>
                            </div>
                            <div className="scanner-hint">
                                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                    <path d="M4 8V5a1 1 0 0 1 1-1h3m8 0h3a1 1 0 0 1 1 1v3m0 8v3a1 1 0 0 1-1 1h-3m-8 0H5a1 1 0 0 1-1-1v-3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                                    <path d="M7 9v6m3-6v6m3-6v6m3-6v6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                                </svg>
                                Items and totals update as soon as a product is added.
                            </div>
                        </div>
                    </section>

                    <aside className="panel cart-panel" aria-label="Your basket">
                        <div className="cart-heading">
                            <div className="cart-title-wrap">
                                <span className="cart-icon" aria-hidden="true">
                                    <svg viewBox="0 0 24 24" fill="none">
                                        <path d="M3 4h2l2.2 11.1a2 2 0 0 0 2 1.6h8.9a2 2 0 0 0 2-1.6L22 8H6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                                        <circle cx="10" cy="20" r="1.3" fill="currentColor" />
                                        <circle cx="18" cy="20" r="1.3" fill="currentColor" />
                                    </svg>
                                </span>
                                <div>
                                    <h2>Your basket</h2>
                                    <p>{itemCount} {itemCount === 1 ? "item" : "items"} added</p>
                                </div>
                            </div>
                            <span className="count-pill">{itemCount}</span>
                        </div>

                        {loadingCart ? (
                            <div className="loading-state"><span className="spinner" /></div>
                        ) : cart.items.length ? (
                            <div className="cart-items">
                                {cart.items.map((item) => {
                                    const productId = item.product._id;
                                    const isBusy = busyItem === productId;
                                    return (
                                        <article className="cart-item" key={productId}>
                                            <span className="product-thumb" aria-hidden="true">✳</span>
                                            <div className="product-details">
                                                <strong title={item.product.name}>{item.product.name}</strong>
                                                <span className="product-unit-price">{currency.format(item.product.price)} each</span>
                                                <div className="quantity-controls" aria-label={`Quantity for ${item.product.name}`}>
                                                    <button
                                                        type="button"
                                                        aria-label={`Decrease ${item.product.name} quantity`}
                                                        disabled={isBusy}
                                                        onClick={() => changeQuantity(item, item.quantity - 1)}
                                                    >−</button>
                                                    <span>{item.quantity}</span>
                                                    <button
                                                        type="button"
                                                        aria-label={`Increase ${item.product.name} quantity`}
                                                        disabled={isBusy}
                                                        onClick={() => changeQuantity(item, item.quantity + 1)}
                                                    >+</button>
                                                </div>
                                            </div>
                                            <div className="item-actions">
                                                <strong className="item-subtotal">{currency.format(item.subtotal)}</strong>
                                                <button
                                                    className="remove-item"
                                                    type="button"
                                                    aria-label={`Remove ${item.product.name}`}
                                                    disabled={isBusy}
                                                    onClick={() => handleRemove(item)}
                                                >
                                                    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                                        <path d="M4 7h16m-10 4v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                                                    </svg>
                                                </button>
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="cart-empty">
                                <span className="cart-empty-icon" aria-hidden="true">
                                    <svg viewBox="0 0 24 24" fill="none">
                                        <path d="M3 4h2l2.2 11.1a2 2 0 0 0 2 1.6h8.9a2 2 0 0 0 2-1.6L22 8H6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                                        <circle cx="10" cy="20" r="1.3" fill="currentColor" />
                                        <circle cx="18" cy="20" r="1.3" fill="currentColor" />
                                    </svg>
                                </span>
                                <strong>Your basket is empty</strong>
                                <p>Your scanned products will show up here.</p>
                            </div>
                        )}

                        <div className="cart-summary">
                            <div className="summary-line">
                                <span>Quantity</span>
                                <span>{itemCount}</span>
                            </div>
                            <div className="summary-line total">
                                <span>Estimated total</span>
                                <span>{currency.format(cart.total)}</span>
                            </div>
                            {cartError && <p className="feedback feedback-error" role="alert">{cartError}</p>}
                            <div className="cart-buttons">
                                <button
                                    className="primary-button"
                                    type="button"
                                    disabled={loadingCart || !cart.items.length}
                                    onClick={() => navigate("/checkout")}
                                >
                                    Checkout <span aria-hidden="true">→</span>
                                </button>
                                <button
                                    className="secondary-button"
                                    type="button"
                                    disabled={loadingCart || clearing || !cart.items.length}
                                    onClick={handleClearCart}
                                    aria-label="Clear basket"
                                >
                                    {clearing ? "Clearing…" : "Empty"}
                                </button>
                            </div>
                            <p className="cart-note">Your total is an estimate based on scanned items.</p>
                        </div>
                    </aside>
                </div>
            </main>
        </div>
    );
}

export default ScannerPage;
