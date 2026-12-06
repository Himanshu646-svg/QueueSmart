import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { apiRequest, cartItemCount, formatPrice, getCart } from './api.js';

function Brand({ compact = false }) {
  return (
    <Link className={`brand${compact ? ' brand-compact' : ''}`} to="/">
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 32 32" fill="none">
          <path d="M7.5 11h17l-1.4 15h-14L7.5 11Z" fill="currentColor" />
          <path d="M12 12V9a4 4 0 0 1 8 0v3" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          <path d="m12.2 18 2.5 2.5 5.2-5.3" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      {!compact && <span>queue<span className="brand-accent">smart</span></span>}
    </Link>
  );
}

function Icon({ name, size = 20 }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  };

  const paths = {
    bag: <><path d="M5 8h14l1 13H4L5 8Z" /><path d="M9 9V6a3 3 0 0 1 6 0v3" /></>,
    arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
    scan: <><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3" /><path d="M7 12h10M7 9h10M7 15h6" /></>,
    shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" /><path d="m9 12 2 2 4-4" /></>,
    truck: <><path d="M3 6h11v12H3zM14 10h4l3 3v5h-7z" /><circle cx="7.5" cy="19" r="1.5" /><circle cx="17.5" cy="19" r="1.5" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    minus: <path d="M5 12h14" />,
    trash: <><path d="M4 7h16M10 11v6M14 11v6M5 7l1 14h12l1-14M9 7V4h6v3" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    lock: <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 1 1 8 0v3" /></>,
    leaf: <><path d="M20 4c-9 0-15 4-15 11a5 5 0 0 0 5 5c7 0 11-6 10-16Z" /><path d="M5 19c3-4 6-6 11-9" /></>,
    sparkle: <><path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Z" /><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" /></>,
  };

  return <svg {...common}>{paths[name] || paths.sparkle}</svg>;
}

function Header({ count = 0 }) {
  return (
    <header className="site-header">
      <div className="header-inner">
        <Brand />
        <nav className="main-nav" aria-label="Main navigation">
          <NavLink to="/" end>Shop</NavLink>
          <a href="/#how-it-works">How it works</a>
        </nav>
        <div className="header-actions">
          <Link className="header-login" to="/login">Log in</Link>
          <Link className="cart-link" to="/cart" aria-label={`Cart, ${count} items`}>
            <Icon name="bag" size={19} />
            <span className="cart-label">Cart</span>
            <span className="cart-count">{count}</span>
          </Link>
        </div>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <Brand />
      <span>Less waiting. More living.</span>
      <span className="footer-note">A smarter way to shop your local store.</span>
    </footer>
  );
}

function AuthLayout({ children, mode }) {
  return (
    <main className="auth-page">
      <section className="auth-story">
        <Brand />
        <div className="auth-story-copy">
          <span className="eyebrow eyebrow-light"><Icon name="sparkle" size={15} /> YOUR QUICKER GROCERY RUN</span>
          <h1>Good things,<br />without the <em>queue.</em></h1>
          <p>Scan as you shop, keep an eye on your total, and breeze through checkout.</p>
        </div>
        <div className="auth-illustration" aria-hidden="true">
          <div className="illustration-sun" />
          <div className="illustration-bag">
            <span className="produce produce-one" />
            <span className="produce produce-two" />
            <span className="produce produce-three" />
            <span className="bag-body"><span>Q</span></span>
          </div>
          <span className="floating-label"><Icon name="check" size={16} /> All set in a few taps</span>
        </div>
        <div className="auth-story-footer"><span>01</span><span className="story-line" /><span>SHOP AT YOUR PACE</span></div>
      </section>
      <section className="auth-panel">
        <div className="auth-panel-top"><span>{mode === 'login' ? 'New to QueueSmart?' : 'Already have an account?'}</span><Link to={mode === 'login' ? '/register' : '/login'}>{mode === 'login' ? 'Create account' : 'Log in'}</Link></div>
        {children}
        <p className="auth-legal">By continuing, you agree to our <a href="#terms">Terms of Service</a> and <a href="#privacy">Privacy Policy</a>.</p>
      </section>
    </main>
  );
}

function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      await apiRequest('/login', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      navigate('/');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout mode="login">
      <div className="auth-form-wrap">
        <span className="eyebrow">WELCOME BACK</span>
        <h2>Good to see you.</h2>
        <p className="form-intro">Log in to pick up right where you left off.</p>
        {location.state?.message && <div className="notice success-notice"><Icon name="check" size={17} /> {location.state.message}</div>}
        {error && <div className="notice error-notice" role="alert">{error}</div>}
        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="login-email">Email address</label>
          <input id="login-email" type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required />
          <div className="label-row"><label htmlFor="login-password">Password</label><a href="#forgot-password">Forgot password?</a></div>
          <input id="login-password" type="password" autoComplete="current-password" placeholder="Enter your password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required />
          <button className="button button-dark button-full auth-submit" type="submit" disabled={loading}>
            {loading ? 'Logging in…' : <>Log in <Icon name="arrow" size={18} /></>}
          </button>
        </form>
        <div className="auth-separator"><span>YOUR SHOPPING, YOUR WAY</span></div>
        <div className="auth-benefits"><span><Icon name="scan" size={17} /> Scan items as you go</span><span><Icon name="shield" size={17} /> Secure account</span></div>
      </div>
    </AuthLayout>
  );
}

function RegisterPage() {
  const [form, setForm] = useState({ name: '', email: '', phone_number: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const { message } = await apiRequest('/register', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      navigate('/login', { state: { message: message || 'Account created. Log in to start shopping.' } });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout mode="register">
      <div className="auth-form-wrap register-form-wrap">
        <span className="eyebrow">LET'S GET YOU STARTED</span>
        <h2>Make room for easier.</h2>
        <p className="form-intro">Create your account and shop at your own pace.</p>
        {error && <div className="notice error-notice" role="alert">{error}</div>}
        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="register-name">Your name</label>
          <input id="register-name" type="text" autoComplete="name" placeholder="e.g. Alex Morgan" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
          <label htmlFor="register-email">Email address</label>
          <input id="register-email" type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required />
          <label htmlFor="register-phone">Phone number</label>
          <input id="register-phone" type="tel" autoComplete="tel" placeholder="Your contact number" value={form.phone_number} onChange={(event) => setForm({ ...form, phone_number: event.target.value })} required />
          <label htmlFor="register-password">Password</label>
          <input id="register-password" type="password" autoComplete="new-password" placeholder="Create a password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required />
          <button className="button button-dark button-full auth-submit" type="submit" disabled={loading}>
            {loading ? 'Creating account…' : <>Create account <Icon name="arrow" size={18} /></>}
          </button>
        </form>
      </div>
    </AuthLayout>
  );
}

function HomePage({ count, refreshCartCount }) {
  const [barcode, setBarcode] = useState('');
  const [product, setProduct] = useState(null);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('success');
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState(false);

  async function findProduct(event) {
    event.preventDefault();
    const value = barcode.trim();
    if (!value) return;
    setProduct(null);
    setMessage('');
    setLoading(true);
    try {
      const result = await apiRequest(`/api/findproduct/${encodeURIComponent(value)}`);
      setProduct(result);
    } catch (requestError) {
      setMessage(requestError.message);
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  }

  async function addProduct() {
    if (!product) return;
    setAdding(true);
    setMessage('');
    try {
      await apiRequest('/api/cart/items', {
        method: 'POST',
        body: JSON.stringify({ barcode: product.barcode }),
      });
      setMessage(`${product.name} added to your cart.`);
      setMessageType('success');
      setProduct(null);
      setBarcode('');
      await refreshCartCount();
    } catch (requestError) {
      setMessage(requestError.message);
      setMessageType('error');
    } finally {
      setAdding(false);
    }
  }

  return (
    <>
      <Header count={count} />
      <main>
        <section className="home-hero">
          <div className="hero-copy">
            <span className="eyebrow"><span className="eyebrow-dot" /> YOUR NEIGHBOURHOOD SHOP, REIMAGINED</span>
            <h1>Take the quick<br />way <em>home.</em></h1>
            <p>Scan your groceries as you shop. See your running total. Skip the checkout queue.</p>
            <a className="button button-dark hero-cta" href="#scan">Start scanning <Icon name="arrow" size={18} /></a>
            <div className="hero-proof"><span className="proof-avatars"><i>J</i><i>A</i><i>M</i></span><span>Made for a more <strong>easygoing</strong> shop</span></div>
          </div>
          <div className="hero-art" aria-label="Illustration of a grocery bag and fresh produce">
            <div className="art-shape art-shape-back" />
            <div className="art-sun" />
            <div className="art-leaf leaf-left"><Icon name="leaf" size={56} /></div>
            <div className="art-orange"><span /></div>
            <div className="art-pear"><span /></div>
            <div className="art-bag"><div className="bag-handles" /><div className="bag-front"><Brand compact /><span>GOOD<br />THINGS<br />INSIDE.</span></div></div>
            <div className="art-caption"><span className="caption-dot" /> SHOP YOUR WAY</div>
            <div className="art-sticker"><Icon name="sparkle" size={17} /> LESS QUEUE<br />MORE YOU</div>
          </div>
        </section>

        <section className="scan-section" id="scan">
          <div className="scan-heading">
            <span className="eyebrow">YOUR BASKET STARTS HERE</span>
            <h2>One little scan.<br /><em>One less queue.</em></h2>
            <p>Enter the barcode on an item to add it to your basket. We’ll find the product and price for you.</p>
            <div className="scan-tip"><Icon name="shield" size={18} /><span>Prices are checked by the store, so your total stays accurate.</span></div>
          </div>
          <div className="scan-card">
            <div className="scan-card-top"><span className="scan-icon"><Icon name="scan" size={21} /></span><span className="live-indicator"><i /> READY TO SCAN</span></div>
            <h3>Scan an item</h3>
            <p>Type or scan the barcode printed on the product.</p>
            <form className="barcode-form" onSubmit={findProduct}>
              <label htmlFor="barcode">Product barcode</label>
              <div className="barcode-input-wrap">
                <Icon name="scan" size={20} />
                <input id="barcode" inputMode="numeric" autoComplete="off" placeholder="e.g. 8901234567890" value={barcode} onChange={(event) => setBarcode(event.target.value)} />
                <button type="submit" aria-label="Find product" disabled={loading}>{loading ? <span className="spinner" /> : <Icon name="arrow" size={19} />}</button>
              </div>
              <span className="input-hint">Camera scanning is coming soon. Barcode entry works now.</span>
            </form>
            {message && <div className={`notice ${messageType === 'error' ? 'error-notice' : 'success-notice'}`} role="status">{message}</div>}
            {product && (
              <div className="product-preview">
                <div className="product-thumb"><Icon name="leaf" size={24} /></div>
                <div className="product-details"><strong>{product.name}</strong><span>{product.category} · {product.barcode}</span></div>
                <strong className="product-price">{formatPrice(product.price)}</strong>
                <button className="button button-green add-button" type="button" onClick={addProduct} disabled={adding}>{adding ? 'Adding…' : <><Icon name="plus" size={17} /> Add</>}</button>
              </div>
            )}
            <div className="scan-card-footer"><Icon name="lock" size={15} /> Your basket is saved securely as you shop.</div>
          </div>
        </section>

        <section className="how-section" id="how-it-works">
          <div className="how-heading"><span className="eyebrow">A BETTER KIND OF ERRAND</span><h2>Three steps. <em>You're out.</em></h2></div>
          <div className="steps-grid">
            <article className="step-card"><span className="step-number">01</span><span className="step-icon step-icon-peach"><Icon name="scan" size={25} /></span><h3>Scan as you shop</h3><p>Enter the barcode of each item and watch your basket build in real time.</p></article>
            <article className="step-card"><span className="step-number">02</span><span className="step-icon step-icon-yellow"><Icon name="bag" size={25} /></span><h3>Keep your total close</h3><p>Your basket shows the items and running total, so there are no surprises.</p></article>
            <article className="step-card"><span className="step-number">03</span><span className="step-icon step-icon-green"><Icon name="arrow" size={25} /></span><h3>Head out happy</h3><p>Review your basket and get ready for the quicker checkout experience.</p></article>
          </div>
        </section>
        <section className="home-cta"><div><span className="eyebrow eyebrow-light">YOUR NEXT SHOP, SIMPLIFIED</span><h2>Ready when <em>you are.</em></h2></div><Link className="button button-light" to="/cart">View your basket <Icon name="arrow" size={18} /></Link></section>
      </main>
      <Footer />
    </>
  );
}

function CartPage({ refreshCartCount }) {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [checkoutMessage, setCheckoutMessage] = useState('');
  const [checkingOut, setCheckingOut] = useState(false);
  const navigate = useNavigate();

  const loadCart = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await getCart();
      setItems(result.items || []);
      setTotal(Number(result.total) || 0);
      await refreshCartCount();
    } catch (requestError) {
      setError(requestError.message);
      setItems([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [refreshCartCount]);

  useEffect(() => {
    loadCart();
  }, [loadCart]);

  async function changeQuantity(item, quantity) {
    const productId = item.product?._id;
    if (!productId) {
      setError('This cart item is missing its product details. Please refresh the cart.');
      return;
    }
    setBusyId(productId);
    setError('');
    try {
      await apiRequest(`/api/cart/items/${encodeURIComponent(productId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ quantity }),
      });
      await loadCart();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyId('');
    }
  }

  async function clearCart() {
    setBusyId('clear');
    setError('');
    try {
      await apiRequest('/api/cart/clear', { method: 'DELETE' });
      await loadCart();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyId('');
    }
  }

  async function validateCheckout() {
    setCheckingOut(true);
    setCheckoutMessage('');
    setError('');
    try {
      const result = await apiRequest('/api/cart/validate', { method: 'POST' });
      setCheckoutMessage(`Your basket is ready to review. Total: ${formatPrice(result.total)}. Online payment and checkout are not available yet.`);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setCheckingOut(false);
    }
  }

  return (
    <>
      <Header count={cartItemCount(items)} />
      <main className="cart-page">
        <div className="cart-topline"><Link to="/" className="back-link">← Continue shopping</Link><span>YOUR BASKET</span></div>
        <div className="cart-title-row"><div><span className="eyebrow">A LITTLE LOOK AT WHAT YOU'VE GOT</span><h1>Your basket<span className="title-period">.</span></h1></div><span className="cart-items-label">{cartItemCount(items)} {cartItemCount(items) === 1 ? 'item' : 'items'}</span></div>
        {error && <div className="notice error-notice cart-notice" role="alert">{error}{error.toLowerCase().includes('login') || error.toLowerCase().includes('token') ? <Link to="/login"> Log in</Link> : null}</div>}
        {checkoutMessage && <div className="notice success-notice cart-notice" role="status">{checkoutMessage}</div>}
        {loading ? (
          <div className="cart-loading"><span className="spinner spinner-dark" /> Loading your basket…</div>
        ) : items.length === 0 ? (
          <div className="empty-cart">
            <span className="empty-cart-icon"><Icon name="bag" size={34} /></span>
            <h2>Your basket is taking a breather.</h2>
            <p>Head back to the shop and scan something you love.</p>
            <Link className="button button-dark" to="/">Start shopping <Icon name="arrow" size={18} /></Link>
          </div>
        ) : (
          <div className="cart-layout">
            <section className="cart-items-panel">
              <div className="cart-list-heading"><span>ITEM</span><span>QUANTITY</span><span>TOTAL</span></div>
              {items.map((item) => {
                const product = item.product || {};
                const id = product._id;
                const amount = item.subtotal ?? Number(product.price || 0) * Number(item.quantity || 0);
                return (
                  <article className="cart-item" key={id || product.barcode}>
                    <div className="cart-product">
                      <span className="cart-product-image"><Icon name="leaf" size={24} /></span>
                      <div><h3>{product.name || 'Product details unavailable'}</h3><p>{product.category || 'Grocery'}{product.barcode ? ` · ${product.barcode}` : ''}</p><span className="unit-price">{formatPrice(product.price)} <small>/ item</small></span></div>
                    </div>
                    <div className="quantity-control" aria-label={`Quantity for ${product.name || 'product'}`}>
                      <button type="button" aria-label="Decrease quantity" disabled={busyId === id || Number(item.quantity) <= 1} onClick={() => changeQuantity(item, Number(item.quantity) - 1)}><Icon name="minus" size={15} /></button>
                      <span>{item.quantity}</span>
                      <button type="button" aria-label="Increase quantity" disabled={busyId === id} onClick={() => changeQuantity(item, Number(item.quantity) + 1)}><Icon name="plus" size={15} /></button>
                    </div>
                    <div className="cart-line-total"><strong>{formatPrice(amount)}</strong><button className="remove-button" type="button" disabled={busyId === id} onClick={() => changeQuantity(item, 0)}><Icon name="trash" size={15} /> Remove</button></div>
                  </article>
                );
              })}
              <button className="clear-cart" type="button" disabled={busyId === 'clear'} onClick={clearCart}>{busyId === 'clear' ? 'Clearing…' : 'Clear basket'}</button>
            </section>
            <aside className="order-summary">
              <span className="eyebrow">THE QUICK RECAP</span>
              <h2>Order summary</h2>
              <div className="summary-row"><span>Items ({cartItemCount(items)})</span><span>{formatPrice(total)}</span></div>
              <div className="summary-row"><span>Taxes</span><span className="summary-muted">Included where applicable</span></div>
              <div className="summary-divider" />
              <div className="summary-total"><span>Estimated total</span><strong>{formatPrice(total)}</strong></div>
              <p className="summary-note"><Icon name="shield" size={16} /> Your total is calculated from store prices.</p>
              <button className="button button-dark button-full checkout-button" type="button" onClick={validateCheckout} disabled={checkingOut}>{checkingOut ? 'Checking basket…' : <>Review basket <Icon name="arrow" size={18} /></>}</button>
              <div className="checkout-footnote"><Icon name="lock" size={14} /> Checkout and payment are coming soon</div>
            </aside>
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}

function App() {
  const [count, setCount] = useState(0);
  const location = useLocation();
  const refreshCartCount = useCallback(async () => {
    try {
      const result = await getCart();
      setCount(cartItemCount(result.items));
    } catch {
      setCount(0);
    }
  }, []);

  useEffect(() => {
    refreshCartCount();
  }, [refreshCartCount, location.pathname]);

  return (
    <Routes>
      <Route path="/" element={<HomePage count={count} refreshCartCount={refreshCartCount} />} />
      <Route path="/home" element={<HomePage count={count} refreshCartCount={refreshCartCount} />} />
      <Route path="/cart" element={<CartPage refreshCartCount={refreshCartCount} />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

function NotFound() {
  return <main className="not-found"><Brand /><span className="eyebrow">THAT PAGE TOOK A WRONG TURN</span><h1>We can’t find that page.</h1><Link className="button button-dark" to="/">Back to the shop <Icon name="arrow" size={18} /></Link></main>;
}

export default App;
