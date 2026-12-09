import type { BusinessCardData } from "../types/business-card";

interface AdminBusinessProfileProps {
  data: BusinessCardData;
  updateProfile: (
    field: keyof BusinessCardData["profile"],
    value: string,
  ) => void;
  updateSettings: (
    field: keyof BusinessCardData["settings"],
    value: string,
  ) => void;
  handlePhotoSelection: (file: File | undefined) => void;
  handleSave: () => void;
  uploadingPhoto: boolean;
  saving: boolean;
  photoPreview: string;
  error: string;
  message: string;
  fields: {
    label: string;
    field: keyof BusinessCardData["profile"];
    type?: string;
    multiline?: boolean;
  }[];
}

// const fields: {
//   label: string;
//   field: keyof BusinessCardData["profile"];
//   type?: string;
//   multiline?: boolean;
// }[] = [
//   { label: "Business Name", field: "name" },
//   { label: "Business Name (Arabic)", field: "nameAr" },
//   { label: "Title", field: "title" },
//   { label: "Title (Arabic)", field: "titleAr" },
//   { label: "Description", field: "bio", multiline: true },
//   { label: "Description (Arabic)", field: "bioAr", multiline: true },
//   { label: "Phone", field: "phone", type: "tel" },
//   { label: "Email", field: "email", type: "email" },
//   { label: "Address", field: "address" },
//   { label: "Address (Arabic)", field: "addressAr" },
// ];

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

function AdminBusinessProfile({
  data,
  updateProfile,
  updateSettings,
  handlePhotoSelection,
  handleSave,
  uploadingPhoto,
  photoPreview,
  saving,
  error,
  message,
  fields,
}: AdminBusinessProfileProps) {
  return (
    <section className="dashboard-card">
      <h2>Business Profile</h2>
      <p className="section-description">
        Update the information displayed on your public business card.
      </p>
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
      <div className="btns">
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
          onClick={() => {
            localStorage.setItem("businessCardPreview", JSON.stringify(data));
            window.open("/?preview=true", "_blank", "noopener,noreferrer");
          }}>
          Preview Unsaved Changes
        </button>
      </div>
    </section>
  );
}

export default AdminBusinessProfile;
