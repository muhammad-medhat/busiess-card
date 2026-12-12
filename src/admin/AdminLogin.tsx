import { useEffect, useState } from "react";
import "./Admin.css";

function AdminLogin() {
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/session")
      .then((response) => response.json())
      .then((result: { authenticated: boolean }) => {
        if (result.authenticated) {
          window.location.replace("/admin/dashboard");
        }
      })
      .catch(() => setError("Unable to connect to the server"))
      .finally(() => setChecking(false));
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);
    // const url =
    //   "https://business-card-api.muhammad-medhat.workers.dev/api/login";

    try {
      const response = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ password }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Login failed");
      }

      window.location.replace("/admin/dashboard");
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
        <a className="back-link" href="/">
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

        <a className="back-link" href="/">
          ← Back to business card
        </a>
      </section>
    </main>
  );
}

export default AdminLogin;
