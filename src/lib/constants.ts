export const COURT_LEVELS = [
  { id: "trial", label: "Trial Court" },
  { id: "superior", label: "Superior Court" },
  { id: "appellate", label: "Court of Appeals" },
  { id: "supreme", label: "Supreme Court" },
] as const;

export type CourtLevelId = (typeof COURT_LEVELS)[number]["id"];

export const DEADLINE_TYPES = [
  { id: "filing", label: "Filing deadline", color: "bg-[#F5E6E0] text-[#7C3D1E]" },
  { id: "signature", label: "Signature deadline", color: "bg-[#FCE8DC] text-[#9A3412]" },
  { id: "hearing", label: "Hearing / court date", color: "bg-[#E8F2F2] text-[#1E4A4A]" },
  { id: "response", label: "Expected response", color: "bg-[#E8EFE9] text-[#2D4A38]" },
] as const;

export type DeadlineTypeId = (typeof DEADLINE_TYPES)[number]["id"];

export const USER_ROLES = [
  { id: "admin", label: "Administrator", description: "Full access — upload, download, manage team" },
  { id: "family", label: "Family / helper", description: "Custom access per case or court track" },
  { id: "lawyer", label: "Lawyer", description: "Only documents and folders you explicitly share" },
] as const;

export type UserRoleId = (typeof USER_ROLES)[number]["id"];

export const RESOURCE_TYPES = ["case", "court_track", "document", "folder"] as const;
export type ResourceType = (typeof RESOURCE_TYPES)[number];
