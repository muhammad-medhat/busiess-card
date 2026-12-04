import { useEffect, useState } from "react";
import type { BusinessCardData } from "./types/business-card";
import "./Admin.css";

function AdminDashboard() {
  const [data, setData] = useState<BusinessCardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    Promise.all([fetch("/api/session"), fetch("/api/data")])
      .then(async ([sessionResponse, dataResponse]) => {
        const session = await sessionResponse.json();

        if (!session.authenticated) {
          window.location.replace("/admin");
          return null;
        }

        if (!dataResponse.ok) {
          throw new Error("Could not load business card data");
        }

        return dataResponse.json() as Promise<BusinessCardData>;
      })
      .then((result) => {
        if (result) setData(result);
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  function updateProfile(
    field: keyof BusinessCardData["profile"],
    value: string,
  ) {
    setData((current) => {
      if (!current) return current;

      return {
        ...current,
        profile: {
          ...current.profile,
          [field]: value,
        },
      };
    });
  }

  async function handleSave() {
    if (!data) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/data", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Could not save changes");
      }

      setMessage("Changes saved successfully!");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    try {
      await fetch("/api/logout", {
        method: "POST",
        credentials: "same-origin",
      });
    } finally {
      window.location.replace("/admin");
    }
  }

  if (loading) {
    return <div className="admin-status">Loading dashboard...</div>;
  }

  if (!data) {
    return (
      <div className="admin-status">{error || "Unable to load dashboard"}</div>
    );
  }

  const fields: {
    label: string;
    field: keyof BusinessCardData["profile"];
    type?: string;
    multiline?: boolean;
  }[] = [
    { label: "Business Name", field: "name" },
    { label: "Business Name (Arabic)", field: "nameAr" },
    { label: "Title", field: "title" },
    { label: "Title (Arabic)", field: "titleAr" },
    { label: "Description", field: "bio", multiline: true },
    { label: "Description (Arabic)", field: "bioAr", multiline: true },
    { label: "Photo URL", field: "photo" },
    { label: "Phone", field: "phone", type: "tel" },
    { label: "WhatsApp", field: "whatsapp", type: "tel" },
    { label: "Email", field: "email", type: "email" },
    { label: "Address", field: "address" },
    { label: "Address (Arabic)", field: "addressAr" },
  ];

  return (
    <main className="admin-page dashboard-page">
      <header className="dashboard-header">
        <div>
          <h1>Business Card Admin</h1>
          <p>Manage your business information</p>
        </div>

        <button type="button" className="logout-button" onClick={handleLogout}>
          Logout
        </button>
      </header>

      <section className="dashboard-card">
        <h2>Business Profile</h2>
        <p className="section-description">
          Update the information displayed on your public business card.
        </p>

        <div className="admin-form-grid">
          {fields.map(({ label, field, type, multiline }) => (
            <div className="admin-field" key={field}>
              <label htmlFor={field}>{label}</label>

              {multiline ? (
                <textarea
                  id={field}
                  value={data.profile[field]}
                  onChange={(e) => updateProfile(field, e.target.value)}
                  rows={3}
                />
              ) : (
                <input
                  id={field}
                  type={type || "text"}
                  value={data.profile[field]}
                  onChange={(e) => updateProfile(field, e.target.value)}
                />
              )}
            </div>
          ))}
        </div>

        {error && <div className="admin-error">{error}</div>}
        {message && <div className="admin-success">{message}</div>}

        <button
          type="button"
          className="save-button"
          onClick={handleSave}
          disabled={saving}>
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </section>
    </main>
  );
}

export default AdminDashboard;
