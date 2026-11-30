/**
 * What the dashboard can edit, described once: the list columns and the form
 * fields for each kind of content. The API validates everything again; these
 * definitions only drive the screens.
 */

export type Option = { value: string; label: string };

export type FieldDef =
  | { name: string; label: string; type: "text" | "url" | "slug"; required?: boolean; hint?: string; maxLength?: number; showIf?: Cond }
  | { name: string; label: string; type: "textarea" | "paragraphs" | "lines"; required?: boolean; hint?: string; rows?: number; showIf?: Cond }
  | { name: string; label: string; type: "date" | "time" | "datetime" | "number"; required?: boolean; hint?: string; showIf?: Cond }
  | { name: string; label: string; type: "select"; options: Option[]; required?: boolean; hint?: string; showIf?: Cond }
  | { name: string; label: string; type: "checkbox"; hint?: string; showIf?: Cond }
  | { name: string; label: string; type: "image"; hint?: string; showIf?: Cond }
  | { name: string; label: string; type: "programmeItems" }
  | { name: string; label: string; type: "photos" };

/** Show a field only when another field has one of these values. */
export type Cond = { field: string; in: string[] };

export type Column = { key: string; label: string; format?: "date" | "datetime" | "weekday" | "bool" | "category" };

export type ResourceConfig = {
  key: string;
  label: string;
  singular: string;
  intro: string;
  titleField: string;
  columns: Column[];
  fields: FieldDef[];
  /** Has draft/published/archived. */
  hasStatus: boolean;
  /** Has publish-from / publish-until dates. */
  hasSchedule: boolean;
  /** Where the item appears on the website, for the "View on site" link. */
  publicPath?: (item: Record<string, unknown>) => string | null;
  defaults?: Record<string, unknown>;
};

export const WEEKDAYS: Option[] = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map((label, i) => ({
  value: String(i),
  label,
}));

export const CATEGORY_LABELS: Record<string, string> = {
  SABBATH: "Sabbath worship",
  VESPERS: "Vespers",
  BIBLE_STUDY: "Bible study",
  PRAYER: "Prayer meeting",
  YOUTH: "Youth",
  SPECIAL: "Special event",
  OUTREACH: "Community outreach",
};

const translations: Option[] = [
  { value: "NKJV", label: "NKJV" },
  { value: "KJV", label: "KJV (public domain)" },
  { value: "WEB", label: "WEB (public domain)" },
];

export const RESOURCES: ResourceConfig[] = [
  {
    key: "announcements",
    label: "Announcements",
    singular: "announcement",
    intro: "Short notices shown on the home page. Pinned ones stay at the top.",
    titleField: "title",
    columns: [
      { key: "title", label: "Title" },
      { key: "pinned", label: "Pinned", format: "bool" },
      { key: "publishAt", label: "Publish from", format: "datetime" },
    ],
    fields: [
      { name: "title", label: "Title", type: "text", required: true, maxLength: 200 },
      { name: "body", label: "Text", type: "textarea", required: true, rows: 5 },
      { name: "linkUrl", label: "Link", type: "url", hint: "Optional. A full address starting with https://" },
      { name: "linkLabel", label: "Link text", type: "text", hint: "For example: Register here", maxLength: 80 },
      { name: "imageId", label: "Image", type: "image" },
      { name: "pinned", label: "Pin to the top", type: "checkbox" },
    ],
    hasStatus: true,
    hasSchedule: true,
    publicPath: () => "/",
    defaults: { pinned: false },
  },
  {
    key: "events",
    label: "Events",
    singular: "event",
    intro: "One-off events and weekly series. Published events appear on the Events page and the home page.",
    titleField: "title",
    columns: [
      { key: "title", label: "Title" },
      { key: "category", label: "Type", format: "category" },
      { key: "startsAt", label: "Starts", format: "datetime" },
      { key: "recurrenceWeekday", label: "Weekly on", format: "weekday" },
    ],
    fields: [
      { name: "title", label: "Title", type: "text", required: true, maxLength: 200 },
      { name: "summary", label: "Summary", type: "textarea", required: true, rows: 2, hint: "One or two sentences for lists." },
      { name: "description", label: "Description", type: "paragraphs", rows: 6, hint: "Leave a blank line between paragraphs." },
      { name: "category", label: "Type", type: "select", options: Object.entries(CATEGORY_LABELS).map(([value, label]) => ({ value, label })) },
      {
        name: "mode",
        label: "Where",
        type: "select",
        options: [
          { value: "IN_PERSON", label: "In person" },
          { value: "ONLINE", label: "Online" },
          { value: "HYBRID", label: "In person and online" },
        ],
      },
      {
        name: "kind",
        label: "When",
        type: "select",
        options: [
          { value: "one_off", label: "Once, on a date" },
          { value: "weekly", label: "Every week" },
        ],
      },
      { name: "startsAt", label: "Starts", type: "datetime", required: true, showIf: { field: "kind", in: ["one_off"] } },
      { name: "endsAt", label: "Ends", type: "datetime", showIf: { field: "kind", in: ["one_off"] } },
      { name: "recurrenceWeekday", label: "Day of the week", type: "select", options: WEEKDAYS, required: true, showIf: { field: "kind", in: ["weekly"] } },
      { name: "recurrenceStart", label: "Start time", type: "time", required: true, showIf: { field: "kind", in: ["weekly"] } },
      { name: "recurrenceEnd", label: "End time", type: "time", required: true, showIf: { field: "kind", in: ["weekly"] } },
      { name: "venue", label: "Venue", type: "text", hint: "Address or room", showIf: { field: "mode", in: ["IN_PERSON", "HYBRID"] } },
      { name: "onlineUrl", label: "Online link", type: "url", hint: "Google Meet or another public link", showIf: { field: "mode", in: ["ONLINE", "HYBRID"] } },
      { name: "registrationUrl", label: "Registration link", type: "url" },
      { name: "posterId", label: "Poster", type: "image" },
      { name: "slug", label: "Web address", type: "slug", hint: "Made from the title if left empty." },
    ],
    hasStatus: true,
    hasSchedule: true,
    publicPath: (i) => (i.slug ? `/events/${i.slug}` : null),
    defaults: { category: "SPECIAL", mode: "IN_PERSON", kind: "one_off", venue: "Székely Bertalan u. 13, 1062 Budapest" },
  },
  {
    key: "programmes",
    label: "Sabbath programmes",
    singular: "programme",
    intro: "The weekly bulletin: who leads each part of the Sabbath, and the week's announcements.",
    titleField: "date",
    columns: [
      { key: "date", label: "Sabbath", format: "date" },
      { key: "sermonTitle", label: "Sermon" },
      { key: "preacher", label: "Preacher" },
    ],
    fields: [
      { name: "date", label: "Sabbath date", type: "date", required: true },
      { name: "ministryFocus", label: "Ministry leading", type: "text", hint: "For example: Adventist Men's Ministries" },
      { name: "preacher", label: "Preacher", type: "text", required: true },
      { name: "sermonTitle", label: "Sermon title", type: "text", required: true },
      { name: "keyVerse", label: "Key verse", type: "text", required: true, hint: "For example: Job 38:2" },
      { name: "divineServiceStart", label: "Divine service starts", type: "time", required: true },
      { name: "divineServiceEnd", label: "Divine service ends", type: "time", required: true },
      { name: "items", label: "Programme", type: "programmeItems" },
      { name: "announcements", label: "Announcements", type: "lines", rows: 6, hint: "One announcement per line." },
      { name: "closingVerseRef", label: "Closing verse reference", type: "text" },
      { name: "closingVerseText", label: "Closing verse text", type: "textarea", rows: 3 },
      { name: "closingVerseTranslation", label: "Translation", type: "select", options: [{ value: "", label: "—" }, ...translations] },
      { name: "posterId", label: "Bulletin image", type: "image" },
    ],
    hasStatus: true,
    hasSchedule: true,
    publicPath: (i) => (i.date ? `/sabbath/${i.date}` : null),
    defaults: { divineServiceStart: "11:00", divineServiceEnd: "12:00", items: [], announcements: [] },
  },
  {
    key: "sermons",
    label: "Sermons",
    singular: "sermon",
    intro: "Listed on the Sermons page, with a link to the recording on Facebook, Instagram or YouTube.",
    titleField: "title",
    columns: [
      { key: "title", label: "Title" },
      { key: "preacher", label: "Preacher" },
      { key: "date", label: "Date", format: "date" },
    ],
    fields: [
      { name: "title", label: "Title", type: "text", required: true },
      { name: "preacher", label: "Preacher", type: "text", required: true },
      { name: "date", label: "Date preached", type: "date", required: true },
      { name: "scripture", label: "Bible passage", type: "text" },
      { name: "series", label: "Series", type: "text" },
      { name: "summary", label: "Summary", type: "textarea", rows: 4 },
      { name: "videoUrl", label: "Video link", type: "url" },
      { name: "audioUrl", label: "Audio link", type: "url" },
      { name: "thumbnailId", label: "Image", type: "image" },
      { name: "slug", label: "Web address", type: "slug", hint: "Made from the title if left empty." },
    ],
    hasStatus: true,
    hasSchedule: true,
    publicPath: () => "/sermons",
  },
  {
    key: "posts",
    label: "News",
    singular: "article",
    intro: "Articles on the News page.",
    titleField: "title",
    columns: [
      { key: "title", label: "Title" },
      { key: "author", label: "Author" },
      { key: "publishAt", label: "Publish from", format: "datetime" },
    ],
    fields: [
      { name: "title", label: "Title", type: "text", required: true },
      { name: "excerpt", label: "Short summary", type: "textarea", required: true, rows: 2 },
      { name: "body", label: "Article", type: "paragraphs", required: true, rows: 14, hint: "Leave a blank line between paragraphs." },
      { name: "category", label: "Category", type: "text", required: true },
      { name: "author", label: "Author", type: "text", required: true },
      { name: "coverId", label: "Cover image", type: "image" },
      { name: "slug", label: "Web address", type: "slug", hint: "Made from the title if left empty." },
    ],
    hasStatus: true,
    hasSchedule: true,
    publicPath: (i) => (i.slug ? `/blog/${i.slug}` : null),
    defaults: { category: "Church news", author: "Communications team" },
  },
  {
    key: "ministries",
    label: "Ministries",
    singular: "ministry",
    intro: "Shown on the Ministries page and the home page, in the order set here.",
    titleField: "name",
    columns: [
      { key: "name", label: "Name" },
      { key: "position", label: "Order" },
    ],
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "summary", label: "Summary", type: "textarea", required: true, rows: 4 },
      { name: "imageId", label: "Photo", type: "image" },
      { name: "position", label: "Order", type: "number", hint: "Lower numbers come first." },
      { name: "slug", label: "Web address", type: "slug", hint: "Made from the name if left empty." },
    ],
    hasStatus: true,
    hasSchedule: false,
    publicPath: () => "/ministries",
    defaults: { position: 0 },
  },
  {
    key: "albums",
    label: "Gallery",
    singular: "album",
    intro: "Photo albums on the Gallery page. Only share photos of people who are happy to appear online.",
    titleField: "title",
    columns: [
      { key: "title", label: "Album" },
      { key: "position", label: "Order" },
    ],
    fields: [
      { name: "title", label: "Album title", type: "text", required: true },
      { name: "photos", label: "Photos", type: "photos" },
      { name: "position", label: "Order", type: "number", hint: "Lower numbers come first." },
      { name: "slug", label: "Web address", type: "slug", hint: "Made from the title if left empty." },
    ],
    hasStatus: true,
    hasSchedule: false,
    publicPath: () => "/gallery",
    defaults: { photos: [], position: 0 },
  },
  {
    key: "verses",
    label: "Daily verses",
    singular: "verse",
    intro: "One verse per day. Verses for later days stay hidden until their day.",
    titleField: "reference",
    columns: [
      { key: "date", label: "Day", format: "date" },
      { key: "reference", label: "Reference" },
      { key: "translation", label: "Translation" },
    ],
    fields: [
      { name: "date", label: "Day", type: "date", required: true },
      { name: "reference", label: "Reference", type: "text", required: true, hint: "For example: Psalm 118:24" },
      { name: "text", label: "Verse", type: "textarea", required: true, rows: 4 },
      { name: "translation", label: "Translation", type: "select", options: translations },
    ],
    hasStatus: true,
    hasSchedule: false,
    publicPath: () => "/verse",
    defaults: { translation: "NKJV" },
  },
  {
    key: "faqs",
    label: "Questions",
    singular: "question",
    intro: "Frequently asked questions on the Plan Your Visit page.",
    titleField: "question",
    columns: [
      { key: "question", label: "Question" },
      { key: "position", label: "Order" },
    ],
    fields: [
      { name: "question", label: "Question", type: "text", required: true },
      { name: "answer", label: "Answer", type: "textarea", required: true, rows: 4 },
      { name: "position", label: "Order", type: "number" },
    ],
    hasStatus: true,
    hasSchedule: false,
    publicPath: () => "/visit",
    defaults: { position: 0 },
  },
  {
    key: "beliefs",
    label: "Beliefs",
    singular: "belief",
    intro: "The short summary of beliefs on the About page.",
    titleField: "title",
    columns: [
      { key: "title", label: "Title" },
      { key: "position", label: "Order" },
    ],
    fields: [
      { name: "title", label: "Title", type: "text", required: true },
      { name: "text", label: "Text", type: "textarea", required: true, rows: 4 },
      { name: "position", label: "Order", type: "number" },
    ],
    hasStatus: true,
    hasSchedule: false,
    publicPath: () => "/about",
    defaults: { position: 0 },
  },
  {
    key: "leaders",
    label: "Leaders",
    singular: "leader",
    intro: "Names appear on the About page only when “Show on the website” is ticked, after the person has agreed.",
    titleField: "name",
    columns: [
      { key: "name", label: "Name" },
      { key: "group", label: "Role" },
      { key: "showPublicly", label: "On website", format: "bool" },
    ],
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "group", label: "Role or group", type: "text", required: true, hint: "For example: Elders" },
      { name: "showPublicly", label: "Show on the website (the person has agreed)", type: "checkbox" },
      { name: "position", label: "Order", type: "number" },
    ],
    hasStatus: false,
    hasSchedule: false,
    publicPath: () => "/about",
    defaults: { showPublicly: false, position: 0 },
  },
];

export const resourceByKey = (key: string) => RESOURCES.find((r) => r.key === key);
