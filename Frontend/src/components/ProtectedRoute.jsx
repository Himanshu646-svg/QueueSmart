
import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { checkAuth } from "../services/authservice";

function ProtectedRoute() {
    const [authenticated, setAuthenticated] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        let isMounted = true;

        const verifyUser = async () => {
            try {
                const result = await checkAuth();
                if (isMounted) setAuthenticated(result !== null);
            } catch {
                if (isMounted) setError("We couldn't connect to your account. Check that the server is running and try again.");
            }
        };

        verifyUser();

        return () => {
            isMounted = false;
        };
    }, []);

    if (error) {
        return (
            <main className="loading-state" style={{ minHeight: "100vh", padding: 24 }}>
                <div>
                    <p role="alert">{error}</p>
                    <button className="primary-button" type="button" onClick={() => window.location.reload()}>
                        Try again
                    </button>
                </div>
            </main>
        );
    }

    if (authenticated === null) {
        return (
            <main className="loading-state" style={{ minHeight: "100vh", gap: 12 }}>
                <span className="spinner" />
                <span>Checking your account…</span>
            </main>
        );
    }

    if (!authenticated) {
        return <Navigate to="/login" replace />;
    }

    return <Outlet />;
}

export default ProtectedRoute;
