/**
 * Smaller content collections: daily verses, blog posts, ministries,
 * leaders, beliefs summary, FAQs and gallery. All are placeholders for the
 * Phase 4 database tables of the same names.
 */

import type { ImageRef } from "./images";

// --- Daily Bible verses -------------------------------------------------
// Samples use the King James Version (public domain). From Phase 4 admins
// schedule NKJV verses, shown with the publisher's notice.
export type Verse = { date: string; reference: string; text: string; translation: "KJV" | "NKJV" | "WEB" };

export const verses: Verse[] = [
  {
    date: "2026-11-19",
    reference: "Psalm 118:24",
    text: "This is the day which the LORD hath made; we will rejoice and be glad in it.",
    translation: "KJV",
  },
  {
    date: "2026-11-20",
    reference: "Luke 17:32",
    text: "Remember Lot's wife.",
    translation: "KJV",
  },
  {
    date: "2026-11-21",
    reference: "Job 38:2",
    text: "Who is this that darkeneth counsel by words without knowledge?",
    translation: "KJV",
  },
  {
    date: "2026-11-22",
    reference: "Romans 15:13",
    text: "Now the God of hope fill you with all joy and peace in believing, that ye may abound in hope, through the power of the Holy Ghost.",
    translation: "KJV",
  },
];

export const translationNotice: Record<Verse["translation"], string> = {
  KJV: "King James Version, public domain.",
  WEB: "World English Bible, public domain.",
  NKJV: "Scripture taken from the New King James Version®. Copyright © 1982 by Thomas Nelson. Used by permission. All rights reserved.",
};

// --- Blog -------------------------------------------------------------
export type Post = {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  author: string;
  date: string;
  image: ImageRef;
  body: string[];
  isSample?: boolean;
};

export const posts: Post[] = [
  {
    slug: "welcome-to-our-new-website",
    title: "Welcome to our new website",
    excerpt:
      "Programmes, events, sermons and a way to stay in touch, all in one place for members and visitors.",
    category: "Church news",
    author: "Communications team",
    date: "2026-11-22",
    image: "park-circle",
    isSample: true,
    body: [
      "This website is a new home for our church online. Here you will find each week's Sabbath programme, upcoming events, sermons and a short Bible verse for every day.",
      "If you are new to Budapest or visiting for the first time, the Plan Your Visit page explains what a Sabbath with us looks like and how to find us.",
      "The communications team will keep the site up to date. If you notice something missing, write to us at terezvarosinternational@gmail.com.",
    ],
  },
];

// --- Ministries -------------------------------------------------------
export type Ministry = { slug: string; name: string; summary: string; image?: ImageRef };

export const ministries: Ministry[] = [
  {
    slug: "childrens-ministries",
    name: "Children's Ministries",
    summary:
      "Sabbath School classes, stories and songs for children, so the youngest members learn about God at their own level.",
    image: "sabbath-school",
  },
  {
    slug: "ambassadors",
    name: "Ambassadors",
    summary:
      "The Adventist ministry for young people in their late teens and early twenties: Bible study, service and friendship.",
    image: "evening-social",
  },
  {
    slug: "adventist-womens-ministries",
    name: "Adventist Women's Ministries",
    summary: "Fellowship, prayer and practical support for women, and a voice for women in the life of the church.",
    image: "women-terrace",
  },
  {
    slug: "adventist-mens-ministries",
    name: "Adventist Men's Ministries",
    summary: "Men meeting for prayer, Bible study and service, and leading the Sabbath programme from time to time.",
    image: "cake-leaders",
  },
];

// --- Leaders ------------------------------------------------------------
// Names appear only once each person agrees (`showPublicly`).
export type Leader = { name: string; group: string; showPublicly: boolean };
export const leaders: Leader[] = [];

// --- Beliefs summary ----------------------------------------------------
// Original short summary written for this site. Draft for church review.
export const beliefs: { title: string; text: string }[] = [
  {
    title: "God",
    text: "One God: Father, Son and Holy Spirit. The Bible is God's written Word and the guide for faith and life.",
  },
  {
    title: "Humanity",
    text: "People are created in God's image, with freedom to choose. Sin has broken that relationship, and God is restoring it.",
  },
  {
    title: "Salvation",
    text: "Salvation is a gift of grace, received through faith in Jesus Christ, who lived, died and rose again for us.",
  },
  {
    title: "The church",
    text: "The church is one family of believers. Baptism and the Lord's Supper mark that life together, and every member has gifts to serve.",
  },
  {
    title: "Daily life",
    text: "The seventh-day Sabbath, Friday sunset to Saturday sunset, is a day of rest and worship. Faith also shapes health, family and how we use what we have.",
  },
  {
    title: "Hope",
    text: "Jesus promised to return. Christians look forward to the resurrection and a world made new.",
  },
];

// --- Frequently asked questions -------------------------------------------
export const faqs: { q: string; a: string }[] = [
  {
    q: "Is the service in English?",
    a: "Yes. The whole Sabbath programme is in English, and people from many countries attend.",
  },
  {
    q: "When should I come?",
    a: "Saturday from 09:00. The divine service starts at 11:00. Come for the morning only, or stay for lunch and the afternoon programme, which ends at 16:30.",
  },
  {
    q: "Is there something for children?",
    a: "Yes. Children have their own Sabbath School, and the divine service includes a children's story.",
  },
  {
    q: "Can I join without coming in person?",
    a: "Vespers on Friday evening, 19:00 to 20:00, are held online on Google Meet. Sermons are shared on the church's Facebook and Instagram pages.",
  },
  {
    q: "Do I need to be a Seventh-day Adventist to attend?",
    a: "No. Everyone is welcome, whatever their background or church.",
  },
];

// --- Gallery ------------------------------------------------------------
export type Album = { slug: string; title: string; photos: { image: ImageRef; alt: string }[] };

export const albums: Album[] = [
  {
    slug: "church-life",
    title: "Church life",
    photos: [
      { image: "choir-hall", alt: "The church choir rehearsing in the worship hall, with a conductor in front" },
      { image: "hall-organ-singing", alt: "A group singing at the front of the worship hall, with the organ behind" },
      { image: "hall-evening", alt: "Members singing together at the front of the worship hall in the evening" },
      { image: "choir-room", alt: "Women singing from their phones in a church meeting room" },
      { image: "sabbath-school", alt: "A teacher sitting on the floor with children during Sabbath School" },
      { image: "community-group", alt: "Church members posing together for a group photo in a meeting room" },
    ],
  },
  {
    slug: "fellowship",
    title: "Fellowship and outings",
    photos: [
      { image: "picnic", alt: "Members sitting on picnic blankets in a park, smiling at the camera" },
      { image: "park-circle", alt: "A large circle of adults and children holding hands in a park" },
      { image: "shared-lunch", alt: "A long table of home-cooked dishes for a shared lunch" },
      { image: "evening-social", alt: "Young adults gathered on the floor and sofas for an evening together" },
      { image: "women-terrace", alt: "A group of women in colourful dresses on a sunny terrace" },
      { image: "cake-celebration", alt: "Three members cutting a celebration cake together" },
      { image: "cake-leaders", alt: "Five men cutting a cake that reads One Family Church" },
    ],
  },
];

// --- Types for content that only exists in the dashboard -----------------
export type Announcement = {
  id: string;
  title: string;
  body: string;
  linkUrl: string | null;
  linkLabel: string | null;
  image?: ImageRef;
  pinned: boolean;
  date: string;
};

export type Sermon = {
  slug: string;
  title: string;
  preacher: string;
  date: string;
  scripture: string | null;
  series: string | null;
  summary: string | null;
  videoUrl: string | null;
  audioUrl: string | null;
  image?: ImageRef;
};

export type PublishedTestimony = { id: string; name: string | null; body: string; date: string };
