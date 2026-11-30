export type InboxKind = {
  key: string;
  label: string;
  intro: string;
  statusField: "status" | "moderation" | null;
  statuses: { value: string; label: string }[];
  title: (r: Record<string, unknown>) => string;
  fields: { key: string; label: string; format?: "bool" | "datetime" | "long" | "enum" }[];
  notes?: boolean;
  contacted?: boolean;
};

const submission = [
  { value: "NEW", label: "New" },
  { value: "IN_PROGRESS", label: "In progress" },
  { value: "DONE", label: "Done" },
];

export const INBOX: InboxKind[] = [
  {
    key: "registrations",
    label: "Community sign-ups",
    intro: "People who joined through the website. Delete a record when someone asks to be removed.",
    statusField: "status",
    statuses: submission,
    title: (r) => String(r.fullName),
    fields: [
      { key: "email", label: "Email" },
      { key: "phone", label: "Phone" },
      { key: "memberStatus", label: "Studying or working", format: "enum" },
      { key: "institution", label: "Institution" },
      { key: "workplace", label: "Workplace" },
      { key: "country", label: "Country" },
      { key: "contactMethod", label: "Prefers", format: "enum" },
      { key: "ministryInterests", label: "Interests", format: "long" },
      { key: "source", label: "Heard about us" },
    ],
    notes: true,
  },
  {
    key: "followups",
    label: "Visitor follow-ups",
    intro: "Visitors who asked for someone to get in touch.",
    statusField: "status",
    statuses: submission,
    title: (r) => String(r.name),
    fields: [
      { key: "contact", label: "Contact" },
      { key: "message", label: "Message", format: "long" },
      { key: "lastContactedAt", label: "Last contacted", format: "datetime" },
    ],
    notes: true,
    contacted: true,
  },
  {
    key: "prayers",
    label: "Prayer requests",
    intro: "Kept private. Closed requests are deleted automatically after 90 days.",
    statusField: "status",
    statuses: [
      { value: "NEW", label: "New" },
      { value: "PRAYING", label: "Praying" },
      { value: "CLOSED", label: "Closed" },
    ],
    title: (r) => String(r.name || "Anonymous"),
    fields: [
      { key: "contact", label: "Contact" },
      { key: "request", label: "Request", format: "long" },
      { key: "shareWithTeam", label: "May be shared with the prayer team", format: "bool" },
    ],
  },
  {
    key: "messages",
    label: "Messages",
    intro: "From the contact form. Reply by email; mark them done when answered.",
    statusField: "status",
    statuses: submission,
    title: (r) => `${r.name}${r.subject ? `: ${r.subject}` : ""}`,
    fields: [
      { key: "email", label: "Email" },
      { key: "message", label: "Message", format: "long" },
    ],
  },
  {
    key: "testimonies",
    label: "Testimonies",
    intro: "Approved testimonies appear on the Testimonies page under the name the person chose.",
    statusField: "moderation",
    statuses: [
      { value: "PENDING", label: "Waiting for review" },
      { value: "APPROVED", label: "Approved (published)" },
      { value: "REJECTED", label: "Not published" },
    ],
    title: (r) => String(r.name),
    fields: [
      { key: "email", label: "Email" },
      { key: "display", label: "Name shown as", format: "enum" },
      { key: "body", label: "Testimony", format: "long" },
    ],
  },
  {
    key: "subscribers",
    label: "Newsletter",
    intro: "Confirmed subscribers have clicked the link in their confirmation email.",
    statusField: null,
    statuses: [
      { value: "PENDING", label: "Not confirmed" },
      { value: "CONFIRMED", label: "Subscribed" },
      { value: "UNSUBSCRIBED", label: "Unsubscribed" },
    ],
    title: (r) => String(r.email),
    fields: [
      { key: "confirmedAt", label: "Confirmed", format: "datetime" },
      { key: "unsubscribedAt", label: "Unsubscribed", format: "datetime" },
    ],
  },
];

export const inboxByKey = (key: string) => INBOX.find((k) => k.key === key);
