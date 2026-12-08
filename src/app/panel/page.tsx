import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** /panel hanya perantara: arahkan sesuai peran. */
export default async function PanelIndex() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/panel/login");
  redirect(profile.role === "admin" ? "/panel/admin" : "/panel/petugas");
}
