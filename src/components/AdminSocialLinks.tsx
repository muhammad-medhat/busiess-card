import type { SocialLink } from "../types/business-card";
import SocialIcon from "./SocialIcons";

interface SocialLinksProps {
  sortedLinks: SocialLink[];
  socialPlatforms: string[];
  updateLink: (id: string, updates: Partial<SocialLink>) => void;
  deleteLink: (id: string) => void;
  moveLink: (id: string, direction: number) => void;
  addLink: () => void;
  handleSave: () => void;
  saving: boolean;
  error: string | null;
  message: string | null;
}

function AdminSocialLinks({
  updateLink,
  deleteLink,
  moveLink,
  addLink,
  handleSave,
  sortedLinks,
  socialPlatforms,
  saving,
  error,
  message,
}: SocialLinksProps) {
  return (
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
                  onChange={(e) => updateLink(link.id, { url: e.target.value })}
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
  );
}

export default AdminSocialLinks;
