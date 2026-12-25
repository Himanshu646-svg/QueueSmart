import { Link } from "react-router-dom";

function Brand({ to = "/", className = "" }) {
    return (
        <Link className={`brand-link ${className}`.trim()} to={to} aria-label="QueueSmart home">
            <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
                <path d="M7 11h18l-1.6 16H8.6L7 11Z" fill="currentColor" />
                <path d="M12 12V9a4 4 0 0 1 8 0v3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                <path d="m13 19 2 2 4-4" stroke="#fff9ed" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>QueueSmart</span>
        </Link>
    );
}

export default Brand;
