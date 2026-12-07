import { useEffect, useState } from "react";
import type { BusinessCardData } from "../types/business-card";
import "./Admin.css";
import SocialIcon, { socialPlatforms } from "../components/SocialIcons";

function AdminDashboard() {
  const [data, setData] = useState<BusinessCardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoPreview, setPhotoPreview] = useState("");
  const [pendingPhoto, setPendingPhoto] = useState<Blob | null>(null);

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
  function updateSettings(
    field: keyof BusinessCardData["settings"],
    value: string,
  ) {
    setData((current) => {
      if (!current) return current;

      return {
        ...current,
        settings: {
          ...current.settings,
          [field]: value,
        },
      };
    });
  }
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

  async function handlePhotoSelection(file: File | undefined) {
    if (!file) return;

    setError("");
    setMessage("");

    if (!file.type.startsWith("image/")) {
      setError("Please select an image file.");
      return;
    }

    setUploadingPhoto(true);

    try {
      const bitmap = await createImageBitmap(file);

      const maxDimension = 1200;
      const scale = Math.min(
        1,
        maxDimension / Math.max(bitmap.width, bitmap.height),
      );

      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);

      const context = canvas.getContext("2d");

      if (!context) {
        bitmap.close();
        throw new Error("Could not process the image.");
      }

      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (result) => {
            if (result) resolve(result);
            else reject(new Error("Image compression failed."));
          },
          "image/jpeg",
          0.82,
        );
      });

      if (blob.size > 1_000_000) {
        throw new Error("Compressed image is larger than 1 MB.");
      }

      // Keep the image locally until Save Changes is clicked.
      setPendingPhoto(blob);
      setPhotoPreview(URL.createObjectURL(blob));

      setMessage("Photo selected. Click Save Changes to upload it.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Image processing failed.");
    } finally {
      setUploadingPhoto(false);
    }
  }

  function updateLink(
    id: string,
    updates: Partial<BusinessCardData["links"][number]>,
  ) {
    setData((current) => {
      if (!current) return current;

      return {
        ...current,
        links: current.links.map((link) =>
          link.id === id ? { ...link, ...updates } : link,
        ),
      };
    });
  }

  function addLink() {
    setData((current) => {
      if (!current) return current;

      return {
        ...current,
        links: [
          ...current.links,
          {
            id: crypto.randomUUID(),
            platform: "website",
            label: "Website",
            labelAr: "الموقع الإلكتروني",
            url: "",
            enabled: true,
            order: current.links.length + 1,
          },
        ],
      };
    });
  }

  function deleteLink(id: string) {
    setData((current) => {
      if (!current) return current;

      const links = current.links
        .filter((link) => link.id !== id)
        .map((link, index) => ({
          ...link,
          order: index + 1,
        }));

      return { ...current, links };
    });
  }

  function moveLink(id: string, direction: -1 | 1) {
    setData((current) => {
      if (!current) return current;

      const links = [...current.links].sort((a, b) => a.order - b.order);

      const index = links.findIndex((link) => link.id === id);
      const newIndex = index + direction;

      if (index === -1 || newIndex < 0 || newIndex >= links.length) {
        return current;
      }

      [links[index], links[newIndex]] = [links[newIndex], links[index]];

      return {
        ...current,
        links: links.map((link, index) => ({
          ...link,
          order: index + 1,
        })),
      };
    });
  }

  async function handleSave() {
    if (!data) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      let updatedData = data;

      // Upload the selected photo only when Save Changes is clicked.
      if (pendingPhoto) {
        const photoResponse = await fetch("/api/profile-photo", {
          method: "POST",
          headers: {
            "Content-Type": "image/jpeg",
          },
          credentials: "same-origin",
          body: pendingPhoto,
        });

        const photoResult = await photoResponse.json();

        if (!photoResponse.ok) {
          throw new Error(photoResult.message || "Could not upload photo.");
        }

        updatedData = {
          ...data,
          profile: {
            ...data.profile,
            photo: photoResult.photoUrl,
          },
        };
      }

      // Save the profile and other changes.
      const response = await fetch("/api/data", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify(updatedData),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Could not save changes.");
      }

      setData(updatedData);
      setPendingPhoto(null);
      setPhotoPreview("");
      setMessage("Changes saved successfully!");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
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
    // { label: "Photo URL", field: "photo" },
    { label: "Phone", field: "phone", type: "tel" },
    // { label: "WhatsApp", field: "whatsapp", type: "tel" },
    { label: "Email", field: "email", type: "email" },
    { label: "Address", field: "address" },
    { label: "Address (Arabic)", field: "addressAr" },
  ];

  const cardThemes = [
    {
      id: "classic",
      name: "Classic",
      description: "Warm and traditional",
      color: "#a77a4e",
      background: "#f3eee7",
    },
    {
      id: "clean",
      name: "Clean SaaS",
      description: "Modern and professional",
      color: "#2563eb",
      background: "#f1f5f9",
    },
    {
      id: "dark",
      name: "Premium Dark",
      description: "Elegant dark appearance",
      color: "#d4af37",
      background: "#171717",
    },
    {
      id: "colorful",
      name: "Modern Colorful",
      description: "Vibrant and playful",
      color: "#8b5cf6",
      background: "#f5f0ff",
    },
    {
      id: "elegant",
      name: "Elegant Minimal",
      description: "Refined neutral appearance",
      color: "#92704d",
      background: "#eee9e0",
    },
  ] as const;

  const sortedLinks = [...data.links].sort((a, b) => a.order - b.order);

  return (
    <main className="admin-page dashboard-page">
      <header className="dashboard-header">
        <button
          type="button"
          className="logout-button"
          onClick={() => {
            window.location.href = "/";
          }}>
          home
        </button>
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
        {/* ********************************************* */}
        <div className="admin-field center">
          <label htmlFor="profile-photo">Profile Photo</label>

          {(photoPreview || data.profile.photo) && (
            <img
              className="profile-photo-preview"
              src={photoPreview || data.profile.photo}
              alt="Profile preview"
            />
          )}

          <input
            className="profile-photo-input"
            id="profile-photo"
            type="file"
            accept="image/*"
            onChange={(e) => handlePhotoSelection(e.target.files?.[0])}
            disabled={uploadingPhoto}
          />

          <small>
            Choose an image. It will be resized and converted to JPEG
            automatically. Maximum uploaded size: 1 MB.
          </small>

          {uploadingPhoto && <p>Uploading photo...</p>}
        </div>
        {/* ********************************************* */}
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
        {/* Theme Options */}
        <div className="theme-options">
          {cardThemes.map((theme) => (
            <button
              key={theme.id}
              type="button"
              className={`theme-option ${
                data.settings.cardTheme === theme.id ? "active" : ""
              }`}
              onClick={() => updateSettings("cardTheme", theme.id)}
              aria-pressed={data.settings.cardTheme === theme.id}>
              <div
                className="theme-preview"
                style={{
                  backgroundColor: theme.background,
                  borderColor: theme.color,
                }}>
                <div
                  className="theme-preview-avatar"
                  style={{ backgroundColor: theme.color }}
                />
                <div className="theme-preview-heading">
                  <span />
                  <span />
                </div>

                <div
                  className="theme-preview-link"
                  style={{ backgroundColor: theme.color }}
                />
                <div className="theme-preview-link secondary" />
              </div>

              <div className="theme-option-copy">
                <strong>{theme.name}</strong>
                <span>{theme.description}</span>
              </div>
            </button>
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
        <button
          type="button"
          className="preview-button"
          onClick={() => window.open("/", "_blank", "noopener,noreferrer")}>
          Preview Public Card
        </button>
        <button
          type="button"
          className="preview-button"
          onClick={() => {
            if (!data) return;

            // sessionStorage.setItem("businessCardPreview", JSON.stringify(data));
            localStorage.setItem("businessCardPreview", JSON.stringify(data));

            window.open("/?preview=true", "_blank", "noopener,noreferrer");
          }}>
          Preview Unsaved Changes
        </button>
      </section>
      <section className="dashboard-card">
        <h2>Appearance Settings</h2>

        <p className="section-description">
          {/* Customize the default language and appearance of your public card. */}
          Choose the default language, light or dark color mode, and visual
          design of your public business card.
        </p>

        <div className="admin-form-grid">
          <div className="admin-field">
            <label htmlFor="default-language">Default Language</label>

            <select
              id="default-language"
              value={data.settings.defaultLanguage}
              onChange={(e) =>
                updateSettings("defaultLanguage", e.target.value)
              }>
              <option value="en">English</option>
              <option value="ar">Arabic</option>
            </select>
          </div>

          <div className="admin-field">
            <label htmlFor="default-theme">Default Color Mode</label>

            <select
              id="default-theme"
              value={data.settings.theme}
              onChange={(e) => updateSettings("theme", e.target.value)}>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </div>
        </div>

        <button
          type="button"
          className="save-button"
          onClick={handleSave}
          disabled={saving}>
          {saving ? "Saving..." : "Save Appearance Settings"}
        </button>
      </section>
      <section className="dashboard-card links-manager">
        <div className="section-heading">
          <div>
            <h2>Social Links</h2>
            <p className="section-description">
              Add and manage the links displayed on your public card.
            </p>
          </div>

          <button type="button" className="add-link-button" onClick={addLink}>
            + Add Link
          </button>
        </div>

        {sortedLinks.length === 0 && (
          <p className="empty-links">No social links added yet.</p>
        )}

        <div className="links-list">
          {sortedLinks.map((link, index) => (
            <div className="link-editor" key={link.id}>
              <div className="link-editor-header">
                <strong>Link {index + 1}</strong>

                <div className="link-actions">
                  <button
                    type="button"
                    onClick={() => moveLink(link.id, -1)}
                    disabled={index === 0}
                    aria-label="Move link up">
                    ↑
                  </button>

                  <button
                    type="button"
                    onClick={() => moveLink(link.id, 1)}
                    disabled={index === sortedLinks.length - 1}
                    aria-label="Move link down">
                    ↓
                  </button>

                  <button
                    type="button"
                    className="delete-link-button"
                    onClick={() => deleteLink(link.id)}>
                    Delete
                  </button>
                </div>
              </div>

              <div className="admin-form-grid">
                <div className="admin-field">
                  <label htmlFor={`platform-${link.id}`}>Platform</label>
                  <div className="admin-platform-preview">
                    <SocialIcon platform={link.platform} size={24} />
                    <span>{link.platform}</span>
                  </div>

                  <select
                    id={`platform-${link.id}`}
                    value={link.platform}
                    onChange={(e) =>
                      updateLink(link.id, { platform: e.target.value })
                    }>
                    {socialPlatforms.map((platform) => (
                      <option key={platform} value={platform}>
                        {platform.charAt(0).toUpperCase() + platform.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="admin-field">
                  <label htmlFor={`url-${link.id}`}>URL</label>
                  <input
                    id={`url-${link.id}`}
                    type="url"
                    value={link.url}
                    onChange={(e) =>
                      updateLink(link.id, { url: e.target.value })
                    }
                    placeholder="https://example.com"
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor={`label-${link.id}`}>English Label</label>
                  <input
                    id={`label-${link.id}`}
                    value={link.label}
                    onChange={(e) =>
                      updateLink(link.id, { label: e.target.value })
                    }
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor={`labelAr-${link.id}`}>Arabic Label</label>
                  <input
                    id={`labelAr-${link.id}`}
                    value={link.labelAr}
                    onChange={(e) =>
                      updateLink(link.id, { labelAr: e.target.value })
                    }
                  />
                </div>
              </div>

              <label className="link-enabled">
                <input
                  type="checkbox"
                  checked={link.enabled}
                  onChange={(e) =>
                    updateLink(link.id, { enabled: e.target.checked })
                  }
                />
                Show this link on the public card
              </label>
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
          {saving ? "Saving..." : "Save All Changes"}
        </button>
      </section>
    </main>
  );
}

export default AdminDashboard;
