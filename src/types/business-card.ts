export interface BusinessProfile {
  name: string;
  nameAr: string;
  title: string;
  titleAr: string;
  bio: string;
  bioAr: string;
  photo: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  addressAr: string;
}

export interface SocialLink {
  id: string;
  platform: string;
  label: string;
  labelAr: string;
  url: string;
  enabled: boolean;
  order: number;
}

export interface CardSettings {
  defaultLanguage: "en" | "ar";
  theme: "light" | "dark";
  cardTheme: "classic" | "clean" | "dark" | "colorful" | "elegant";
}

export interface BusinessCardData {
  profile: BusinessProfile;
  links: SocialLink[];
  settings: CardSettings;
}
