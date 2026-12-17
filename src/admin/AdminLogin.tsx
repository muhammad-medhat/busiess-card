import { useEffect, useState } from "react";
import { ROUTES } from "../config/routes";
import { API_BASE_URL } from "../config/api";
import "./Admin.css";
import {
  getAuthHeaders,
  setSessionToken,
  clearSessionToken,
} from "../config/auth";

function AdminLogin() {
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState("");
  const returnToPreview =
    new URLSearchParams(window.location.search).get("returnTo") === "preview";

  const redirectUrl = returnToPreview
    ? `${ROUTES.home}?preview=true`
    : ROUTES.dashboard;

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/session`, {
      headers: getAuthHeaders(),
      credentials: "same-origin",
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error("Session check failed");
        }

        return response.json();
      })
      .then((result: { authenticated: boolean }) => {
        if (result.authenticated) {
          window.location.replace(redirectUrl);
        } else {
          clearSessionToken();
        }
      })
      .catch(() => setError("Unable to connect to the server"))
      .finally(() => setChecking(false));
  }, [redirectUrl]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ password }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Login failed");
      }

      if (import.meta.env.PROD) {
        if (typeof result.token !== "string" || !result.token) {
          throw new Error("Session token was not received");
        }

        setSessionToken(result.token);
      }

      window.location.replace(redirectUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  if (checking) {
    return <div className="admin-status">Checking session...</div>;
  }

  return (
    <main className="admin-page">
      <section className="login-card">
        {/* create a link to homepage */}
        <a className="back-link" href={ROUTES.home}>
          ← Back to business card
        </a>
        <div className="login-icon">◆</div>

        <h1>Admin Login</h1>
        <p>Sign in to manage your business card</p>

        <form onSubmit={handleSubmit}>
          <label htmlFor="admin-password">Password</label>

          <input
            id="admin-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            required
            autoComplete="current-password"
          />

          {error && <div className="admin-error">{error}</div>}

          <button type="submit" disabled={loading}>
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <a className="back-link" href={ROUTES.home}>
          ← Back to business card
        </a>
      </section>
    </main>
  );
}

export default AdminLogin;
