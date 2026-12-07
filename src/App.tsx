import { useEffect, useState } from "react";
import type { BusinessCardData } from "./types/business-card";
import "./App.css";
import AdminLogin from "./admin/AdminLogin";
import AdminDashboard from "./admin/AdminDashboard";
import SocialIcon from "./components/SocialIcons";

function PublicCard() {
  const [data, setData] = useState<BusinessCardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [language, setLanguage] = useState<"en" | "ar">("en");
  const [darkMode, setDarkMode] = useState(false);
  const [cardTheme, setCardTheme] = useState<
    "classic" | "clean" | "dark" | "colorful" | "elegant"
  >("classic");
  const [savingPreview, setSavingPreview] = useState(false);
  const [previewMessage, setPreviewMessage] = useState("");
  const [iconSm, iconLg] = [20, 25];
  const isPreview =
    new URLSearchParams(window.location.search).get("preview") === "true";
  useEffect(() => {
    // debugger;
    if (isPreview) {
      const previewData = localStorage.getItem("businessCardPreview");

      if (previewData) {
        try {
          const result: BusinessCardData = JSON.parse(previewData);

          setData(result);
          setLanguage(result.settings.defaultLanguage);
          setDarkMode(result.settings.theme === "dark");
          setCardTheme(result.settings.cardTheme || "classic");
        } catch {
          setError("Could not load preview data");
        } finally {
          setLoading(false);
          // localStorage.removeItem("businessCardPreview");
        }

        return;
      }
    }

    fetch("/api/data")
      .then((response) => {
        if (!response.ok) {
          throw new Error("Could not load business card data");
        }
        return response.json();
      })
      .then((result: BusinessCardData) => {
        setData(result);
        setLanguage(result.settings.defaultLanguage);
        setDarkMode(result.settings.theme === "dark");
        setCardTheme(result.settings.cardTheme || "classic");
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, [isPreview]);
  if (loading) return <div className="status">Loading...</div>;
  async function handlePreviewSave() {
    if (!data) return;

    setSavingPreview(true);
    setPreviewMessage("");

    try {
      const response = await fetch("/api/data", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        throw new Error(
          "Could not save changes. Please check your admin login.",
        );
      }

      localStorage.removeItem("businessCardPreview");
      setPreviewMessage("Changes saved successfully!");
    } catch (err) {
      setPreviewMessage(
        err instanceof Error ? err.message : "Something went wrong.",
      );
    } finally {
      setSavingPreview(false);
    }
  }
  if (error) return <div className="status">{error}</div>;
  if (!data) return null;

  const isArabic = language === "ar";
  const profile = data.profile;

  const name = isArabic ? profile.nameAr || profile.name : profile.name;
  const title = isArabic ? profile.titleAr || profile.title : profile.title;
  const bio = isArabic ? profile.bioAr || profile.bio : profile.bio;
  const address = isArabic
    ? profile.addressAr || profile.address
    : profile.address;

  const whatsappNumber = profile.whatsapp.replace(/\D/g, "");

  const links = [...data.links]
    .filter((link) => link.enabled && link.url)
    .sort((a, b) => a.order - b.order);

  return (
    <main
      // className={`page ${darkMode ? "dark" : ""}`}
      className={`page theme-${cardTheme} ${darkMode ? "dark" : ""}`}
      dir={isArabic ? "rtl" : "ltr"}>
      {isPreview && (
        <div className="preview-banner">
          <span>Preview Mode — Changes are not published yet</span>
          <button
            type="button"
            onClick={() => {
              window.location.href = "/admin/dashboard";
            }}>
            Back to Dashboard
          </button>
        </div>
      )}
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
            window.location.href = "/admin/dashboard";
          }}>
          ...
        </button>
      </div>
      {isPreview && previewMessage && (
        <div className="status">{previewMessage}</div>
      )}

      <section className="business-card">
        <div className="card-decoration" />

        <div className="profile">
          {/* surround with a link to home */}
          <a href="/" className="profile-link">
            {profile.photo ? (
              <img className="profile-photo" src={profile.photo} alt={name} />
            ) : (
              <div className="profile-placeholder">
                {name.charAt(0).toUpperCase()}
              </div>
            )}
          </a>

          <span className="profile-label">
            {isArabic ? "مرحباً بك" : "WELCOME"}
          </span>

          <h1>{name}</h1>
          <p className="profile-title">{title}</p>
          {bio && <p className="profile-bio">{bio}</p>}
        </div>

        <div className="card-divider" />

        <div className="contact-actions">
          {profile.phone && (
            <a className="contact-button primary" href={`tel:${profile.phone}`}>
              {/* <span>☎</span>
               */}
              <SocialIcon platform="phone" size={iconSm} />

              {isArabic ? "اتصل بنا" : "Call"}
            </a>
          )}

          {profile.whatsapp && (
            <a
              className="contact-button secondary"
              href={`https://wa.me/${whatsappNumber}`}
              target="_blank"
              rel="noreferrer">
              <span>
                <SocialIcon platform="whatsapp" size={iconSm} />
              </span>
              WhatsApp
            </a>
          )}

          {profile.email && (
            <a
              className="contact-button secondary"
              href={`mailto:${profile.email}`}>
              <span>
                <SocialIcon platform="email" size={iconSm} />
              </span>
              {isArabic ? "البريد الإلكتروني" : "Email"}
            </a>
          )}
        </div>

        {links.length > 0 && (
          <div className="social-section">
            <h2>{isArabic ? "تواصل معنا" : "Connect With Us"}</h2>

            <div className="social-links">
              {links.map((link) => (
                <a
                  className="social-link"
                  key={link.id}
                  href={link.url}
                  target="_blank"
                  rel="noreferrer">
                  <span className="social-icon">
                    <SocialIcon platform={link.platform} size={iconLg} />
                  </span>
                  <span>
                    {isArabic ? link.labelAr || link.label : link.label}
                  </span>
                  <span className="social-arrow">↗</span>
                </a>
              ))}
            </div>
          </div>
        )}

        {(address || profile.email) && (
          <div className="business-details">
            {address && <p>⌖ {address}</p>}
            {profile.email && <p>✉ {profile.email}</p>}
          </div>
        )}

        <footer className="card-footer">
          {isArabic ? "نسعد بتواصلكم معنا" : "We'd love to hear from you"}
        </footer>
      </section>
    </main>
  );
}
function App() {
  const path = window.location.pathname;

  if (path === "/admin") {
    return <AdminLogin />;
  }

  if (path === "/admin/dashboard") {
    return <AdminDashboard />;
  }

  return <PublicCard />;
}

export default App;
