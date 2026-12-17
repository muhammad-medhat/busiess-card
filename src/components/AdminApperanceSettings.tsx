import type { BusinessCardData } from "../types/business-card";
import { ROUTES } from "../config/routes";

interface AdminAppearanceSettingsProps {
  data: BusinessCardData;
  updateSettings: (
    field: keyof BusinessCardData["settings"],
    value: string,
  ) => void;
  handleSave: () => void;
  saving: boolean;
}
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

function AdminAppearanceSettings({
  data,
  updateSettings,
  handleSave,
  saving,
}: AdminAppearanceSettingsProps) {
  console.log("ROUTES", ROUTES);
  return (
    <section className="dashboard-card">
      <h2>Appearance Settings</h2>

      <p className="section-description">
        {/* Customize the default language and appearance of your public card. */}
        Choose the default language, light or dark color mode, and visual design
        of your public business card.
      </p>

      <div className="admin-form-grid">
        <div className="admin-field">
          <label htmlFor="default-language">Default Language</label>

          <select
            id="default-language"
            value={data.settings.defaultLanguage}
            onChange={(e) => updateSettings("defaultLanguage", e.target.value)}>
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
      <div className="btns">
        <button
          type="button"
          className="save-button"
          onClick={handleSave}
          disabled={saving}>
          {saving ? "Saving..." : "Save Appearance Settings"}
        </button>

        <button
          type="button"
          className="preview-button"
          onClick={() => {
            localStorage.setItem("businessCardPreview", JSON.stringify(data));
            window.open(
              `${ROUTES.home}?preview=true`,
              "_blank",
              "noopener,noreferrer",
            );
          }}>
          Preview Unsaved Changes
        </button>
      </div>
    </section>
  );
}

export default AdminAppearanceSettings;
