import { useEffect, useState } from "react";
import type { BusinessCardData } from "./types/business-card";
import "./App.css";
import AdminLogin from "./admin/AdminLogin";
import AdminDashboard from "./admin/AdminDashboard";
import SocialIcon from "./components/SocialIcons";
import ProfileSection from "./components/ProfileSection";
import ContactActions from "./components/ContactActions";
import TopControls from "./components/TopControls";
import SocialLinksSection from "./components/SocialLinksSection";
import Footer from "./components/Footer";
import { getAuthHeaders } from "./config/auth";
import { API_BASE_URL } from "./config/api";
import { ROUTES } from "./config/routes";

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

    fetch(`${API_BASE_URL}/api/data`)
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
      const response = await fetch(`${API_BASE_URL}/api/data`, {
        method: "PUT",
        headers: getAuthHeaders({
          "Content-Type": "application/json",
        }),
        credentials: "same-origin",
        body: JSON.stringify(data),
      });

      if (response.status === 401) {
        window.location.href = `${ROUTES.admin}?returnTo=preview`;
        return;
      }

      if (!response.ok) {
        throw new Error("Could not save changes.");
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

  const links = [...data.links]
    .filter((link) => link.enabled && link.url)
    .sort((a, b) => a.order - b.order);

  return (
    <main
      className={`page theme-${cardTheme} ${darkMode ? "dark" : ""}`}
      dir={isArabic ? "rtl" : "ltr"}>
      {isPreview && (
        <div className="preview-banner">
          <span>Preview Mode — Changes are not published yet</span>
          <button
            type="button"
            onClick={() => {
              // window.location.href = "/admin/dashboard";
              window.location.href = ROUTES.dashboard;
            }}>
            Back to Dashboard
          </button>
        </div>
      )}
      <TopControls
        isPreview={isPreview}
        previewMessage={previewMessage}
        savingPreview={savingPreview}
        handlePreviewSave={handlePreviewSave}
        isArabic={isArabic}
        setLanguage={setLanguage}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
      />

      <section className="business-card">
        <div className="card-decoration" />

        <ProfileSection
          name={name}
          title={title}
          bio={bio}
          photo={profile.photo}
          isArabic={isArabic}
        />

        <div className="card-divider" />
        <ContactActions
          profile={profile}
          isArabic={isArabic}
          iconSize={iconSm}
        />

        <SocialLinksSection links={links} isArabic={isArabic} iconLg={iconLg} />

        {(address || profile.email) && (
          <div className="business-details">
            {address && <p>⌖ {address}</p>}
            {profile.email && (
              <p>
                <SocialIcon platform="emailopen" size={15} /> {profile.email}
              </p>
            )}
          </div>
        )}

        <Footer isArabic={isArabic} />
      </section>
    </main>
  );
}

function App() {
  const path = window.location.pathname.replace(/\/+$/, "");

  if (path === ROUTES.admin) {
    return <AdminLogin />;
  }

  if (path === ROUTES.dashboard) {
    return <AdminDashboard />;
  }

  return <PublicCard />;
}

export default App;
