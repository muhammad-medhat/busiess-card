import SocialIcon from "./SocialIcons";
type SocialLinks = {
  id: string;
  platform: string;
  label: string;
  labelAr?: string;
  url: string;
};
interface SocialLinksSectionProps {
  links: SocialLinks[];
  isArabic: boolean;
  iconLg: number;
}
function SocialLinksSection({
  links,
  isArabic,
  iconLg,
}: SocialLinksSectionProps) {
  return (
    <>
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
    </>
  );
}

export default SocialLinksSection;
