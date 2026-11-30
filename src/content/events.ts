/**
 * Events. Two weekly series are confirmed (Sabbath worship, online Vespers).
 * One-off events are added by admins from Phase 4.
 */
export type EventCategory =
  | "sabbath"
  | "vespers"
  | "bible-study"
  | "prayer"
  | "youth"
  | "special"
  | "outreach";

export const categoryLabels: Record<EventCategory, string> = {
  sabbath: "Sabbath worship",
  vespers: "Vespers",
  "bible-study": "Bible study",
  prayer: "Prayer meeting",
  youth: "Youth",
  special: "Special event",
  outreach: "Community outreach",
};

import type { ImageRef } from "./images";

export type ChurchEvent = {
  slug: string;
  title: string;
  category: EventCategory;
  mode: "in_person" | "online" | "hybrid";
  summary: string;
  description: string[];
  /** Weekly series: weekday 0 = Sunday … 6 = Saturday, times in Europe/Budapest */
  recurrence?: { weekday: number; start: string; end: string };
  /** One-off event: ISO local date-times in Europe/Budapest */
  start?: string;
  end?: string;
  location?: string;
  onlineUrl?: string | null;
  image?: ImageRef;
  registration?: string;
  /** Set by the dashboard: cancelled or completed events show a notice. */
  state?: "scheduled" | "completed" | "cancelled";
  stateNote?: string | null;
};

export const events: ChurchEvent[] = [
  {
    slug: "sabbath-worship",
    title: "Sabbath worship",
    category: "sabbath",
    mode: "in_person",
    summary:
      "Devotion, Bible study, hymns and the divine service, then lunch together and an afternoon programme.",
    description: [
      "Every Saturday the church meets for its full Sabbath programme in English. The morning starts with a devotion and the church at study, followed by hymn worship, prayer and the divine service at 11:00.",
      "After lunch together the afternoon programme runs until 16:30. Visitors are welcome for any part of the day.",
    ],
    recurrence: { weekday: 6, start: "09:00", end: "16:30" },
    location: "Székely Bertalan u. 13, 1062 Budapest",
    image: "hall-organ-singing",
  },
  {
    slug: "online-vespers",
    title: "Vespers to welcome the Sabbath",
    category: "vespers",
    mode: "online",
    summary: "An hour of worship and reflection on Friday evening, held on Google Meet.",
    description: [
      "Vespers opens the Sabbath on Friday evening with worship, a short message and prayer. It runs online on Google Meet, so anyone can join from home.",
      "Each week has its own topic and presenter, announced on the church's social media.",
    ],
    recurrence: { weekday: 5, start: "19:00", end: "20:00" },
    onlineUrl: null, // Public Google Meet link — to be supplied by the communications team
    image: "vespers-poster",
  },
];
