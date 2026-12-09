import {
  FaFacebook,
  FaInstagram,
  FaLinkedin,
  FaTiktok,
  FaYoutube,
  FaWhatsapp,
  FaTelegram,
  FaXTwitter,
  FaSnapchat,
  FaPinterest,
  FaGithub,
  FaGlobe,
  FaEnvelopeOpen,
  FaEnvelopeCircleCheck,
  FaPhone,
} from "react-icons/fa6";
export const socialPlatforms = [
  "facebook",
  "instagram",
  "linkedin",
  "tiktok",
  "youtube",
  "whatsapp",
  "telegram",
  "x",
  "snapchat",
  "pinterest",
  "github",
  "website",
] as const;

interface SocialIconProps {
  platform: string;
  size?: number;
}

const icons: Record<string, React.ComponentType<{ size?: number }>> = {
  facebook: FaFacebook,
  instagram: FaInstagram,
  linkedin: FaLinkedin,
  tiktok: FaTiktok,
  youtube: FaYoutube,
  whatsapp: FaWhatsapp,
  telegram: FaTelegram,
  x: FaXTwitter,
  twitter: FaXTwitter,
  snapchat: FaSnapchat,
  pinterest: FaPinterest,
  github: FaGithub,
  email: FaEnvelopeCircleCheck,
  emailopen: FaEnvelopeOpen,
  phone: FaPhone,
};

export default function SocialIcon({ platform, size = 22 }: SocialIconProps) {
  const Icon = icons[platform.toLowerCase()] || FaGlobe;
  // size === 15 && console.log("platform", platform, "size", size, "Icon", Icon);
  return <Icon size={size} />;
}
