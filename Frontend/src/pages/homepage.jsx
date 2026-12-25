import { Link } from "react-router-dom";
import Brand from "../components/Brand.jsx";

function BasketIllustration() {
    return (
        <svg className="market-art" viewBox="0 0 620 500" role="img" aria-labelledby="market-art-title">
            <title id="market-art-title">A hand-drawn grocery basket with fresh produce</title>
            <path d="M80 274c-18-67 13-145 76-185 70-45 189-49 280-9 93 41 142 122 119 207-21 79-107 129-220 137-116 8-226-41-255-150Z" fill="#d5dfbd" />
            <path d="M121 438c78 22 266 22 362-4" stroke="#5d7651" strokeOpacity=".2" strokeWidth="10" strokeLinecap="round" />

            <path d="M238 190c6-65 35-107 78-107s72 42 78 107" fill="none" stroke="#a74631" strokeWidth="13" strokeLinecap="round" />
            <path d="M198 178h236l-22 242c-2 20-18 35-38 35H258c-20 0-36-15-38-35l-22-242Z" fill="#e9a845" stroke="#8f4b31" strokeWidth="5" strokeLinejoin="round" />
            <path d="M211 223h210m-206 43h202m-198 43h194m-190 43h186m-182 43h178" stroke="#a96735" strokeWidth="5" strokeLinecap="round" opacity=".62" />
            <path d="M264 453h105" stroke="#8f4b31" strokeWidth="5" strokeLinecap="round" />
            <path d="M224 197c8 2 17 2 25 0m159 0c8 2 17 2 25 0" stroke="#fff0c5" strokeWidth="4" strokeLinecap="round" />

            <g className="produce-sway produce-sway-left">
                <path d="M229 187c-49-32-53-80-21-115 12 38 38 54 68 69-2-29 12-55 42-79 7 42-2 77-31 111" fill="#70935e" stroke="#46684b" strokeWidth="4" strokeLinejoin="round" />
                <path d="M252 177c-16-29-30-55-39-85m42 78c10-25 23-45 43-65" fill="none" stroke="#d8e1ae" strokeWidth="4" strokeLinecap="round" />
            </g>
            <g className="produce-sway produce-sway-right">
                <path d="M343 180c-29-36-34-72-10-109 13 29 32 44 58 57 1-27 17-49 48-68 1 40-12 77-43 110" fill="#81975c" stroke="#486344" strokeWidth="4" strokeLinejoin="round" />
                <path d="M355 169c-9-24-15-49-16-78m21 74c11-23 27-43 49-62" fill="none" stroke="#dce4b5" strokeWidth="4" strokeLinecap="round" />
            </g>
            <g className="produce-sway produce-sway-tomato">
                <path d="M251 181c-5-27 14-50 39-48 24 2 39 27 30 51-6 16-21 27-38 25-16-1-28-12-31-28Z" fill="#d95a3e" stroke="#913d2f" strokeWidth="4" />
                <path d="M282 137c-4-10-1-18 8-22m-8 22c-9-7-17-7-24-1m24 1c6-10 15-13 24-9" fill="none" stroke="#456542" strokeWidth="4" strokeLinecap="round" />
            </g>
            <g className="produce-sway produce-sway-orange">
                <path d="M344 158c2-29 24-49 49-43 24 5 35 32 23 54-9 16-26 24-42 19-17-5-29-16-30-30Z" fill="#e67b36" stroke="#a84b2f" strokeWidth="4" />
                <path d="M382 117c-2-10 3-17 13-20m-13 20c-7-8-15-10-24-5m24 5c8-8 17-10 26-4" fill="none" stroke="#4b6842" strokeWidth="4" strokeLinecap="round" />
            </g>
            <g className="produce-sway produce-sway-banana">
                <path d="m293 179 40-10 28 11-27 7-24 34-10-8 22-28-26 5-3-11Z" fill="#e7c84e" stroke="#99763b" strokeWidth="3" strokeLinejoin="round" />
                <path d="m302 183 15 1m-20 8 12 3" stroke="#fff0aa" strokeWidth="3" strokeLinecap="round" />
            </g>
            <g className="produce-sway produce-sway-front">
                <path d="M181 290c8-28 33-43 56-35 22 8 30 33 17 52-13 19-42 23-61 8-11-8-16-16-12-25Z" fill="#e96a4d" stroke="#9d4937" strokeWidth="4" />
                <path d="M211 253c-2-9 3-15 12-18m-12 18c-8-6-15-5-22 1m22-1c7-8 15-9 22-4" fill="none" stroke="#4b6842" strokeWidth="4" strokeLinecap="round" />
            </g>

            <path d="M429 105h130v84H429z" fill="#fff9ed" stroke="#31523c" strokeWidth="3" transform="rotate(7 429 105)" />
            <text x="452" y="130" fill="#31523c" fontFamily="Georgia, serif" fontSize="13" fontStyle="italic" transform="rotate(7 452 130)">scan as you shop</text>
            <path d="m452 151 3 19m9-18 2 20m8-18 1 19m8-18v18m8-18 1 18m8-17v17m8-17 2 17m8-16 1 16" stroke="#d95a3e" strokeWidth="3" strokeLinecap="round" transform="rotate(7 452 151)" />
            <path className="art-spark art-spark-left" d="M110 135c10-20 19-29 34-34m-39 49c-2-7-2-13-1-20" stroke="#d95a3e" strokeWidth="4" strokeLinecap="round" />
            <path className="art-spark art-spark-right" d="M513 337c14 6 24 15 30 28m-42-21c6 0 12 2 17 5" stroke="#d95a3e" strokeWidth="4" strokeLinecap="round" />
        </svg>
    );
}

function HomePage() {
    return (
        <main className="home-page">
            <section className="home-hero">
                <header className="home-nav">
                    <Brand />
                    <nav aria-label="Main navigation">
                        <a className="home-nav-link" href="#how-it-works">How it works</a>
                        <Link className="home-signin" to="/login">Sign in</Link>
                        <Link className="home-nav-cta" to="/login">Start shopping <span aria-hidden="true">↗</span></Link>
                    </nav>
                </header>

                <div className="home-hero-content">
                    <div className="home-copy">
                        <p className="home-kicker"><span className="kicker-sun" /> A better kind of grocery run</p>
                        <h1>Pick it.<br />Scan it.<br /><em>Keep moving.</em></h1>
                        <p className="home-lede">
                            Add groceries as you shop and keep your basket and running total in view.
                            No guesswork at the till.
                        </p>
                        <div className="home-actions">
                            <Link className="home-primary" to="/login">Start your shop <span aria-hidden="true">→</span></Link>
                            <a className="home-secondary" href="#how-it-works">See how it works <span aria-hidden="true">↓</span></a>
                        </div>
                        <p className="home-note"><span>✳</span> Made for the everyday shop, big or small.</p>
                    </div>
                    <div className="home-illustration">
                        <span className="art-note art-note-top">YOUR SHOP<br />YOUR PACE</span>
                        <BasketIllustration />
                        <span className="art-note art-note-bottom">a little less waiting</span>
                    </div>
                </div>
                <div className="hero-bottom-line">
                    <span>QUEUE SMARTER, NOT FASTER</span>
                    <span>01 — YOUR SHOP, MADE SIMPLE</span>
                </div>
            </section>

            <section className="how-section" id="how-it-works">
                <div className="how-heading">
                    <p className="home-kicker"><span className="kicker-sun" /> Easy as one, two, three</p>
                    <h2>Shopping, with fewer<br /><em>little hassles.</em></h2>
                </div>
                <div className="steps-list">
                    <article className="shop-step">
                        <span className="step-number">01</span>
                        <div>
                            <h3>Bring your phone</h3>
                            <p>Sign in and open your personal shopping basket.</p>
                        </div>
                        <span className="step-doodle" aria-hidden="true">⌁</span>
                    </article>
                    <article className="shop-step">
                        <span className="step-number">02</span>
                        <div>
                            <h3>Scan as you go</h3>
                            <p>Use your camera or type in a product barcode.</p>
                        </div>
                        <span className="step-doodle" aria-hidden="true">⌗</span>
                    </article>
                    <article className="shop-step">
                        <span className="step-number">03</span>
                        <div>
                            <h3>Keep an eye on it</h3>
                            <p>Your basket updates with quantities and a running total.</p>
                        </div>
                        <span className="step-doodle" aria-hidden="true">✓</span>
                    </article>
                </div>
            </section>

            <footer className="home-footer">
                <Brand />
                <p>A calmer way through the weekly shop.</p>
                <Link to="/login">Ready when you are <span aria-hidden="true">→</span></Link>
            </footer>
        </main>
    );
}

export default HomePage;
