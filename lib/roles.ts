// Pure role helpers. Kept separate from `lib/auth.ts` so client components can
// import them without pulling in `next/headers` and `jose`.

export type Role = "peserta" | "panitia";

export function homeFor(role: Role): string {
  return role === "peserta" ? "/peserta" : "/panitia";
}

export function roleLabel(role: Role): string {
  return role === "peserta" ? "Peserta" : "Panitia";
}
