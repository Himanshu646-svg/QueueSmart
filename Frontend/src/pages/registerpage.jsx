import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Brand from "../components/Brand.jsx";
import { registerUser } from "../services/authservice.js";

function RegisterPage() {
    const navigate = useNavigate();
    const [form, setForm] = useState({
        name: "",
        email: "",
        phone_number: "",
        password: "",
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const updateField = (event) => {
        setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
        setError("");
    };

    const handleRegister = async (event) => {
        event.preventDefault();
        setLoading(true);
        setError("");

        try {
            await registerUser({
                ...form,
                name: form.name.trim(),
                email: form.email.trim(),
                phone_number: form.phone_number.trim(),
            });
            navigate("/login", {
                replace: true,
                state: { notice: "Your account is ready. Sign in to start shopping." },
            });
        } catch (registrationError) {
            setError(registrationError.message || "We couldn't create your account. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="account-page">
            <header className="account-nav">
                <Brand />
                <p>Already have an account? <Link to="/login">Sign in</Link></p>
            </header>
            <section className="account-layout">
                <div className="account-intro">
                    <p className="home-kicker"><span className="kicker-sun" /> Come on in</p>
                    <h1>Let's get your<br /><em>basket ready.</em></h1>
                    <p>A few details, then you're ready to scan your next shop.</p>
                    <div className="account-doodle" aria-hidden="true">
                        <span>FRESH PICKS</span>
                        <i>✳</i><i>●</i><i>✦</i>
                    </div>
                </div>
                <form className="account-form" onSubmit={handleRegister}>
                    <p className="eyebrow">New shopper</p>
                    <h2>Create your account</h2>
                    <p className="account-subtitle">Your details are used to set up your shopping account.</p>

                    <div className="auth-fields">
                        <div>
                            <label className="field-label" htmlFor="register-name">Full name</label>
                            <input
                                className="text-input"
                                id="register-name"
                                name="name"
                                autoComplete="name"
                                placeholder="Your name"
                                value={form.name}
                                onChange={updateField}
                                required
                            />
                        </div>
                        <div>
                            <label className="field-label" htmlFor="register-email">Email address</label>
                            <input
                                className="text-input"
                                id="register-email"
                                name="email"
                                type="email"
                                autoComplete="email"
                                placeholder="you@example.com"
                                value={form.email}
                                onChange={updateField}
                                required
                            />
                        </div>
                        <div>
                            <label className="field-label" htmlFor="register-phone">Phone number</label>
                            <input
                                className="text-input"
                                id="register-phone"
                                name="phone_number"
                                type="tel"
                                autoComplete="tel"
                                placeholder="Your contact number"
                                value={form.phone_number}
                                onChange={updateField}
                                required
                            />
                        </div>
                        <div>
                            <label className="field-label" htmlFor="register-password">Password</label>
                            <input
                                className="text-input"
                                id="register-password"
                                name="password"
                                type="password"
                                autoComplete="new-password"
                                placeholder="Create a password"
                                value={form.password}
                                onChange={updateField}
                                minLength={8}
                                required
                            />
                        </div>
                    </div>

                    {error && <p className="feedback feedback-error" role="alert">{error}</p>}

                    <button className="primary-button account-submit" type="submit" disabled={loading}>
                        {loading ? <><span className="spinner" /> Creating account…</> : <>Create account <span aria-hidden="true">→</span></>}
                    </button>

                    <p className="account-footnote">We'll only use these details for your QueueSmart account.</p>
                </form>
            </section>
            <footer className="account-footer"><Link to="/">← Back to QueueSmart</Link></footer>
        </main>
    );
}

export default RegisterPage;
