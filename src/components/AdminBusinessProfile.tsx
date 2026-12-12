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

function AdminBusinessProfile({
  data,
  updateProfile,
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
