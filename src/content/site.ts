/**
 * Church details confirmed by the church on 22 November 2026.
 * In Phase 4 this moves to the `site_settings` table and becomes editable
 * in the admin dashboard. Fields set to `null` are not confirmed yet and
 * render as placeholders or stay hidden.
 */
export type SiteSettings = {
  name: string;
  shortName: string;
  denomination: string;
  tagline: string;
  address: {
    street: string;
    postalCode: string;
    city: string;
    country: string;
    countryCode: string;
  };
  /** Approximate; replace with the exact pin from Google Maps before launch. */
  geo: { lat: number; lng: number } | null;
  email: string;
  phone: string | null;
  whatsapp: string | null;
  services: { label: string; day: string; start: string; end: string }[];
  social: { label: string; url: string }[];
  giving: { accountHolder: string; accountNumber: string; bank: string } | null;
  language: string;
};

export const site: SiteSettings = {
  name: "Terézváros International SDA Church",
  shortName: "Terézváros International",
  denomination: "Seventh-day Adventist Church",
  tagline:
    "An English-speaking Seventh-day Adventist church in central Budapest, made up of students, families and professionals from many countries.",
  address: {
    street: "Székely Bertalan u. 13",
    postalCode: "1062",
    city: "Budapest",
    country: "Hungary",
    countryCode: "HU",
  },
  geo: null,
  email: "terezvarosinternational@gmail.com",
  phone: null,
  whatsapp: null,
  services: [
    { label: "Morning programme and divine service", day: "Saturday", start: "09:00", end: "12:00" },
    { label: "Afternoon programme", day: "Saturday", start: "14:00", end: "16:30" },
  ],
  social: [
    { label: "Facebook", url: "https://www.facebook.com/profile.php?id=61556484651208" },
    { label: "Instagram", url: "https://www.instagram.com/international_sda_church/" },
  ],
  giving: {
    accountHolder: "Hetednapi Adventista Egyház Terézvárosi Gyülekezet",
    accountNumber: "10404072-50495750-53561009",
    bank: "K&H Bank",
  },
  language: "English",
};

/** Address and map links for any version of the settings (the dashboard can change them). */
export const addressOf = (s: SiteSettings) => `${s.address.street}, ${s.address.postalCode} ${s.address.city}, ${s.address.country}`;
const mapsQueryOf = (s: SiteSettings) => encodeURIComponent(`${s.address.street}, ${s.address.postalCode} ${s.address.city}`);
export const mapsLinkOf = (s: SiteSettings) => `https://www.google.com/maps/search/?api=1&query=${mapsQueryOf(s)}`;
export const mapsEmbedOf = (s: SiteSettings) => `https://www.google.com/maps?q=${mapsQueryOf(s)}&output=embed`;

export const fullAddress = addressOf(site);
export const mapsLink = mapsLinkOf(site);
export const mapsEmbed = mapsEmbedOf(site);
