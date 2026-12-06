import { redirect } from "next/navigation";
import { getSession, homeFor } from "@/lib/auth";

export const metadata = { title: "Dasbor" };

export default async function DashboardRedirect() {
  const session = await getSession();
  redirect(session ? homeFor(session.role) : "/login");
}
