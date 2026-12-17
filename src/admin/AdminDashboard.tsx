import { ROUTES } from "../config/routes";
import { useEffect, useState } from "react";
import type { BusinessCardData } from "../types/business-card";
import "./Admin.css";
import { socialPlatforms } from "../components/SocialIcons";
import { API_BASE_URL } from "../config/api";
import { getAuthHeaders, clearSessionToken } from "../config/auth";
//Components...
import AdminHeader from "../components/AdminHeader";
import AdminBusinessProfile from "../components/AdminBusinessProfile";
import AdminAppearanceSettings from "../components/AdminApperanceSettings";
import AdminSocialLinks from "../components/AdminSocialLinks";
import AdminChangePassword from "../components/AdminChangePassword";

function AdminDashboard() {
  const [data, setData] = useState<BusinessCardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoPreview, setPhotoPreview] = useState("");
  const [pendingPhoto, setPendingPhoto] = useState<Blob | null>(null);
  const [activeSection, setActiveSection] = useState("profile");

  useEffect(() => {
    Promise.all([
      fetch(`${API_BASE_URL}/api/session`, {
        headers: getAuthHeaders(),
        credentials: "same-origin",
      }),
      fetch(`${API_BASE_URL}/api/data`),
    ])
      .then(async ([sessionResponse, dataResponse]) => {
        const session = await sessionResponse.json();

        if (!session.authenticated) {
          window.location.replace(ROUTES.admin);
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

  function moveLink(id: string, direction: number) {
    if (direction !== -1 && direction !== 1) return;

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
        const photoResponse = await fetch(`${API_BASE_URL}/api/profile-photo`, {
          method: "POST",
          headers: getAuthHeaders({
            "Content-Type": "image/jpeg",
          }),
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
      const response = await fetch(`${API_BASE_URL}/api/data`, {
        method: "PUT",
        headers: getAuthHeaders({
          "Content-Type": "application/json",
        }),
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
      await fetch(`${API_BASE_URL}/api/logout`, {
        method: "POST",
        headers: getAuthHeaders(),
        credentials: "same-origin",
      });
    } finally {
      clearSessionToken();
      window.location.replace(ROUTES.admin);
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

  // const cardThemes = [
  //   {
  //     id: "classic",
  //     name: "Classic",
  //     description: "Warm and traditional",
  //     color: "#a77a4e",
  //     background: "#f3eee7",
  //   },
  //   {
  //     id: "clean",
  //     name: "Clean SaaS",
  //     description: "Modern and professional",
  //     color: "#2563eb",
  //     background: "#f1f5f9",
  //   },
  //   {
  //     id: "dark",
  //     name: "Premium Dark",
  //     description: "Elegant dark appearance",
  //     color: "#d4af37",
  //     background: "#171717",
  //   },
  //   {
  //     id: "colorful",
  //     name: "Modern Colorful",
  //     description: "Vibrant and playful",
  //     color: "#8b5cf6",
  //     background: "#f5f0ff",
  //   },
  //   {
  //     id: "elegant",
  //     name: "Elegant Minimal",
  //     description: "Refined neutral appearance",
  //     color: "#92704d",
  //     background: "#eee9e0",
  //   },
  // ] as const;

  const sortedLinks = [...data.links].sort((a, b) => a.order - b.order);

  return (
    <main className="admin-page dashboard-page">
      <AdminHeader handleLogout={handleLogout} />

      <div className="dashboard-layout">
        <nav className="dashboard-sidebar">
          <button
            className={activeSection === "profile" ? "active" : ""}
            onClick={() => setActiveSection("profile")}>
            <span>👤</span> Business Profile
          </button>

          <button
            className={activeSection === "appearance" ? "active" : ""}
            onClick={() => setActiveSection("appearance")}>
            <span>🎨</span> Appearance
          </button>

          <button
            className={activeSection === "social" ? "active" : ""}
            onClick={() => setActiveSection("social")}>
            <span>🔗</span> Social Links
          </button>

          <button
            className={activeSection === "password" ? "active" : ""}
            onClick={() => setActiveSection("password")}>
            <span>🔒</span> Change Password
          </button>
        </nav>

        <div className="dashboard-content">
          {activeSection === "profile" && (
            <AdminBusinessProfile
              data={data}
              updateProfile={updateProfile}
              updateSettings={updateSettings}
              handlePhotoSelection={handlePhotoSelection}
              handleSave={handleSave}
              uploadingPhoto={uploadingPhoto}
              photoPreview={photoPreview}
              saving={saving}
              error={error}
              message={message}
              fields={fields}
            />
          )}

          {activeSection === "appearance" && (
            <AdminAppearanceSettings
              data={data}
              updateSettings={updateSettings}
              handleSave={handleSave}
              saving={saving}
            />
          )}

          {activeSection === "social" && (
            <AdminSocialLinks
              updateLink={updateLink}
              deleteLink={deleteLink}
              sortedLinks={sortedLinks}
              socialPlatforms={[...socialPlatforms]}
              moveLink={moveLink}
              addLink={addLink}
              handleSave={handleSave}
              saving={saving}
              error={error}
              message={message}
            />
          )}

          {activeSection === "password" && <AdminChangePassword />}
        </div>
      </div>
    </main>
  );
}

export default AdminDashboard;
