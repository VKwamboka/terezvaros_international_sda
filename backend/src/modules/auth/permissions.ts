/**
 * Every permission the API checks. Roles are rows in the database that hold
 * a list of these strings, so new roles (e.g. "clerk", "treasurer") can be
 * added later without code changes; new modules add their own permissions.
 */
export const PERMISSIONS = {
  "content:read": "See all content in the dashboard, including drafts",
  "content:write": "Create and edit content",
  "content:publish": "Publish, unpublish, schedule and archive content",
  "content:delete": "Permanently delete content",
  "media:write": "Upload media and edit descriptions",
  "media:delete": "Delete media files",
  "settings:write": "Change contact details and site settings",
  "submissions:read": "Read form submissions (personal data)",
  "submissions:write": "Update and delete form submissions",
  "testimonies:moderate": "Approve or reject testimonies",
  "users:manage": "Invite users and change their roles",
  "audit:read": "Read the activity log",
} as const;

export type Permission = keyof typeof PERMISSIONS;
export const ALL_PERMISSIONS = Object.keys(PERMISSIONS) as Permission[];

/** Built-in roles created by the seed. */
export const SYSTEM_ROLES: { key: string; name: string; description: string; permissions: Permission[] }[] = [
  {
    key: "admin",
    name: "Administrator",
    description: "Full access, including users, settings and personal data from forms.",
    permissions: ALL_PERMISSIONS,
  },
  {
    key: "editor",
    name: "Editor",
    description: "Manages website content and media. No access to personal data or users.",
    permissions: ["content:read", "content:write", "content:publish", "media:write"],
  },
];

export const isPermission = (p: string): p is Permission => p in PERMISSIONS;
