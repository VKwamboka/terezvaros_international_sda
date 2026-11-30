/**
 * Consent wording shown on each form. The exact text is stored with every
 * consent record, together with the privacy notice version, so the church
 * can show what someone agreed to. Change the version when the notice changes.
 * The website shows the same wording; keep both in step.
 */
export const PRIVACY_POLICY_VERSION = "2026-11-draft";

export const consentText = {
  COMMUNITY_REGISTRATION:
    "I agree that Terézváros International SDA Church stores these details to stay in touch with me, as explained in the privacy notice. I can ask for them to be changed or deleted at any time.",
  VISITOR_FOLLOWUP: "I agree that someone from the church contacts me about visiting. This does not sign me up for newsletters.",
  PRAYER_REQUEST:
    "I agree that the church stores this request privately for up to 90 days after it is closed. Only the church's website administrators can read it.",
  PRAYER_TEAM_SHARING: "The church prayer team may pray for this request together.",
  TESTIMONY_PUBLICATION: "I agree that the church may publish this testimony on its website after review, under the name I chose above.",
  CONTACT_MESSAGE: "I agree that the church stores this message to reply to me, as explained in the privacy notice.",
  NEWSLETTER: "I'd like to receive the church newsletter by email. I can unsubscribe at any time.",
} as const;

export type ConsentPurpose = keyof typeof consentText;
