// Pure role helpers. Kept separate from `lib/auth.ts` so client components can
// import them without pulling in `next/headers` and `jose`.

export type Role = "mahasiswa" | "juri" | "panitia";

export function homeFor(role: Role): string {
  if (role === "mahasiswa") return "/peserta";
  if (role === "juri") return "/juri";
  return "/panitia";
}

export function roleLabel(role: Role): string {
  if (role === "mahasiswa") return "Peserta";
  if (role === "juri") return "Juri";
  return "Panitia";
}

/** Label shown in the dashboard header, e.g. "Panel Juri". */
export function panelLabel(role: Role): string {
  return role === "mahasiswa" ? "Portal Peserta" : `Panel ${roleLabel(role)}`;
}
