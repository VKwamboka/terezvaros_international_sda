/**
 * Weekly Sabbath programmes. The sample below is transcribed from the
 * church's bulletin for 29 August 2026. In Phase 4 these rows live in the
 * `sabbath_programmes` and `programme_items` tables.
 */
import type { ImageRef } from "./images";

export type ProgrammeSection = "early_morning" | "divine_service" | "afternoon";

export type ProgrammeItem = {
  section: ProgrammeSection;
  start?: string;
  end?: string;
  activity: string;
  facilitator?: string;
  detail?: string;
};

export type SabbathProgramme = {
  date: string; // ISO date, Saturday
  ministryFocus?: string;
  preacher: string;
  sermonTitle: string;
  keyVerse: string;
  divineService: { start: string; end: string };
  items: ProgrammeItem[];
  announcements: string[];
  closingVerse?: { reference: string; text: string; translation: string };
  isSample?: boolean;
  poster?: ImageRef;
};

export const sectionLabels: Record<ProgrammeSection, string> = {
  early_morning: "Early morning",
  divine_service: "Divine service",
  afternoon: "Afternoon",
};

export const programmes: SabbathProgramme[] = [
  {
    date: "2026-08-29",
    ministryFocus: "Adventist Men Ministries",
    preacher: "Nerickson Monteiro",
    sermonTitle: "The bigger picture",
    keyVerse: "Job 38:2",
    divineService: { start: "11:00", end: "12:00" },
    isSample: true,
    items: [
      { section: "early_morning", start: "09:00", end: "09:25", activity: "Devotion", facilitator: "Daudi Amani" },
      { section: "early_morning", start: "09:30", end: "10:20", activity: "Church at study", facilitator: "Daniel Arwonga" },
      { section: "early_morning", start: "10:20", end: "10:30", activity: "Health break", facilitator: "All" },
      { section: "early_morning", start: "10:30", end: "10:45", activity: "Hymn worship", facilitator: "Choristers" },
      { section: "early_morning", start: "10:45", end: "10:55", activity: "Prayer session", facilitator: "Fanirina Sala" },
      { section: "divine_service", activity: "Divine lead", facilitator: "Kelvin Kipronoh" },
      { section: "divine_service", activity: "Doxology", facilitator: "All" },
      { section: "divine_service", activity: "Invocation", facilitator: "Nerickson Monteiro" },
      { section: "divine_service", activity: "Welcome and introduction", facilitator: "Kelvin Kipronoh" },
      { section: "divine_service", activity: "Opening hymn", detail: "SDAH 100, Great Is Thy Faithfulness" },
      { section: "divine_service", activity: "Prayer", facilitator: "Kelvin Kipronoh" },
      { section: "divine_service", activity: "Song during tithes", detail: "Hymn 572, Give of Your Best to the Master" },
      { section: "divine_service", activity: "Children's story", facilitator: "Maurice Onyango" },
      { section: "divine_service", activity: "Special item", facilitator: "Church choir" },
      { section: "divine_service", activity: "Key verse reading", facilitator: "Kelvin Kipronoh", detail: "Job 38:2" },
      { section: "divine_service", activity: "Sermon", facilitator: "Nerickson Monteiro" },
      { section: "divine_service", activity: "Closing hymn", detail: "SDAH 537, He Leadeth Me" },
      { section: "divine_service", activity: "Benediction", facilitator: "Nerickson Monteiro" },
      { section: "afternoon", start: "12:00", end: "14:00", activity: "Lunch break", facilitator: "All" },
      { section: "afternoon", start: "14:00", end: "15:30", activity: "Afternoon programme", facilitator: "Karthen Stanley" },
    ],
    announcements: [
      "Follow, like and subscribe to the church's social media channels, which the Communication team will share.",
      "Keep praying for and encouraging each other in your buddy groups.",
      "Online Vespers continue every Friday from 7 pm to 8 pm.",
      "Baptismal classes are running. Anyone interested can register with the Church Clerk or the Elders.",
      "Please bring a reusable bottle and use disposable cups responsibly.",
      "Department leaders: prepare your plan for the quarter and the year for the Church Workers meeting.",
      "Keep hydrated during the hot weather.",
    ],
  },
];
