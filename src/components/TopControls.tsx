import { ROUTES } from "../config/routes";
interface TopControlsProps {
  isPreview: boolean;
  previewMessage?: string;
  savingPreview: boolean;
  handlePreviewSave: () => void;
  isArabic: boolean;
  setLanguage: (lang: "ar" | "en") => void;
  darkMode: boolean;
  setDarkMode: (mode: boolean) => void;
}
function TopControls({
  isPreview,
  previewMessage,
  savingPreview,
  handlePreviewSave,
  isArabic,
  setLanguage,
  darkMode,
  setDarkMode,
}: TopControlsProps) {
  return (
    <>
      <div className="top-controls">
        {isPreview && (
          <button
            className="control-button"
            onClick={handlePreviewSave}
            disabled={savingPreview}>
            {savingPreview ? "Saving..." : "Save Changes"}
          </button>
        )}
        <button
          className="control-button"
          onClick={() => setLanguage(isArabic ? "en" : "ar")}>
          {isArabic ? "English" : "العربية"}
        </button>

        <button
          className="control-button"
          onClick={() => setDarkMode(!darkMode)}
          aria-label="Toggle color theme">
          {darkMode ? "☀" : "☾"}
        </button>
        <button
          className="control-button"
          onClick={() => {
            // window.location.href = `${API_BASE_URL}/admin/dashboard`;
            window.location.href = ROUTES.dashboard;
          }}>
          ...
        </button>
      </div>
      {isPreview && previewMessage && (
        <div className="status">{previewMessage}</div>
      )}
    </>
  );
}

export default TopControls;
