import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Brand from "../components/Brand.jsx";
import { loginUser } from "../services/authservice.js";

function LoginPage() {
    const navigate = useNavigate();
    const location = useLocation();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const notice = location.state?.notice;

    const handleLogin = async (event) => {
        event.preventDefault();
        setLoading(true);
        setError("");

        try {
            await loginUser(email.trim(), password);
            navigate("/scanner", { replace: true });
        } catch (loginError) {
            setError(loginError.message || "We couldn't sign you in. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="account-page">
            <header className="account-nav">
                <Brand />
                <p>New to QueueSmart? <Link to="/register">Make an account</Link></p>
            </header>
            <section className="account-layout">
                <div className="account-intro">
                    <p className="home-kicker"><span className="kicker-sun" /> Welcome back</p>
                    <h1>Ready for a<br /><em>quicker shop?</em></h1>
                    <p>Sign in, pick up your basket, and carry on with your day.</p>
                    <div className="account-doodle account-doodle-login" aria-hidden="true">
                        <span>YOUR BASKET</span>
                        <i>✳</i><i>●</i><i>✦</i>
                    </div>
                </div>
                <form className="account-form" onSubmit={handleLogin}>
                    <p className="eyebrow">Shopper sign in</p>
                    <h2>Let's get you in.</h2>
                    <p className="account-subtitle">Use the email and password on your account.</p>

                    {notice && <p className="feedback feedback-success" role="status">{notice}</p>}

                    <div className="auth-fields">
                        <div>
                            <label className="field-label" htmlFor="login-email">Email address</label>
                            <input
                                className="text-input"
                                id="login-email"
                                type="email"
                                autoComplete="email"
                                placeholder="you@example.com"
                                value={email}
                                onChange={(event) => setEmail(event.target.value)}
                                required
                            />
                        </div>
                        <div>
                            <label className="field-label" htmlFor="login-password">Password</label>
                            <input
                                className="text-input"
                                id="login-password"
                                type="password"
                                autoComplete="current-password"
                                placeholder="Your password"
                                value={password}
                                onChange={(event) => setPassword(event.target.value)}
                                required
                            />
                        </div>
                    </div>

                    {error && <p className="feedback feedback-error" role="alert">{error}</p>}

                    <button className="primary-button account-submit" type="submit" disabled={loading}>
                        {loading ? <><span className="spinner" /> Signing you in…</> : <>Sign in <span aria-hidden="true">→</span></>}
                    </button>
                    <p className="account-footnote">Your shopping basket is tied to your account.</p>
                </form>
            </section>
            <footer className="account-footer"><Link to="/">← Back to QueueSmart</Link></footer>
        </main>
    );
}

export default LoginPage;
