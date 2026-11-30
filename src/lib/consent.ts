/**
 * Consent wording shown on each form. The exact text is stored with every
 * consent record, together with the privacy notice version, so the church
 * can show what someone agreed to. Change the version when the notice changes.
 */
export const PRIVACY_POLICY_VERSION = "2026-11-draft";

export const consentText = {
  community_registration:
    "I agree that Terézváros International SDA Church stores these details to stay in touch with me, as explained in the privacy notice. I can ask for them to be changed or deleted at any time.",
  visitor_followup:
    "I agree that someone from the church contacts me about visiting. This does not sign me up for newsletters.",
  prayer_request:
    "I agree that the church stores this request privately for up to 90 days after it is closed. Only the church's website administrators can read it.",
  prayer_team_sharing: "The church prayer team may pray for this request together.",
  testimony_publication:
    "I agree that the church may publish this testimony on its website after review, under the name I chose above.",
  contact_message: "I agree that the church stores this message to reply to me, as explained in the privacy notice.",
  newsletter: "I'd like to receive the church newsletter by email. I can unsubscribe at any time.",
} as const;

export type ConsentPurpose = keyof typeof consentText;
