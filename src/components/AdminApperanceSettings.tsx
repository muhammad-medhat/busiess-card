import type { BusinessCardData } from "../types/business-card";

interface AdminAppearanceSettingsProps {
  data: BusinessCardData;

  updateSettings: (
    field: keyof BusinessCardData["settings"],
    value: string,
  ) => void;
  handleSave: () => void;
  saving: boolean;
  error: string;
  message: string;
  fields: {
    label: string;
    type?: string;
    multiline?: boolean;
  }[];
}
function AdminAppearanceSettings({
  handleSave,
  data,
  updateSettings,
  saving,
}: AdminAppearanceSettingsProps) {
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

      <button
        type="button"
        className="save-button"
        onClick={handleSave}
        disabled={saving}>
        {saving ? "Saving..." : "Save Appearance Settings"}
      </button>
    </section>
  );
}

export default AdminAppearanceSettings;
