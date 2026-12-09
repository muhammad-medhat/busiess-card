import SocialIcon from "./SocialIcons";
interface ContactActionsProps {
  profile: {
    phone?: string;
    whatsapp?: string;
    email?: string;
  };
  isArabic: boolean;
  iconSize: number;
}
function ContactActions({ profile, isArabic, iconSize }: ContactActionsProps) {
  const whatsappNumber = profile?.whatsapp?.replace(/\D/g, "");

  return (
    <div className="contact-actions">
      {profile.phone && (
        <a className="contact-button primary" href={`tel:${profile.phone}`}>
          {/* <span>☎</span> */}
          <SocialIcon platform="phone" size={iconSize} />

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
            <SocialIcon platform="whatsapp" size={iconSize} />
          </span>
          WhatsApp
        </a>
      )}

      {profile.email && (
        <a
          className="contact-button secondary"
          href={`mailto:${profile.email}`}>
          <span>
            <SocialIcon platform="email" size={iconSize} />
          </span>
          {isArabic ? "البريد الإلكتروني" : "Email"}
        </a>
      )}
    </div>
  );
}

export default ContactActions;
