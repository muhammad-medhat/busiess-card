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
  //   FaEnvelope,
  //   FaEnvelopesBulk,
  //   FaEnvelopeOpen,
  FaEnvelopeCircleCheck,
  FaPhone,
  //   FaSquarePhone,
  //   FaBlenderPhone,
  //   FaPhoneSlash,
  //   FaPhoneFlip,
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
  phone: FaPhone,
};

export default function SocialIcon({ platform, size = 22 }: SocialIconProps) {
  const Icon = icons[platform.toLowerCase()] || FaGlobe;

  return <Icon size={size} />;
}
