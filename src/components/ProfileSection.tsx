import { API_BASE_URL } from "../config/api";
interface ProfileSectionProps {
  name: string;
  title: string;
  bio: string;
  photo: string;
  isArabic: boolean;
}
function ProfileSection({
  name,
  title,
  bio,
  photo,
  isArabic,
}: ProfileSectionProps) {
  const photoUrl = photo.startsWith("/api/")
    ? `${API_BASE_URL}${photo}`
    : photo;
  return (
    <div className="profile">
      <a href={import.meta.env.BASE_URL} className="profile-link">
        {photo ? (
          <img className="profile-photo" src={photoUrl} alt={name} />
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
  );
}

export default ProfileSection;
