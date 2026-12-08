import Link from "next/link";
import { redirect } from "next/navigation";
import { Landmark } from "lucide-react";
import { siteConfig } from "@/config/site";
import { getCurrentProfile } from "@/lib/auth";
import LoginForm from "./LoginForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Masuk Panel" };

export default async function LoginPage() {
  const profile = await getCurrentProfile();
  if (profile) redirect("/panel");

  return (
    <main className="grid min-h-screen place-items-center bg-canvas px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-field bg-primary text-on-primary">
            <Landmark className="size-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-xl font-bold leading-tight">Masuk panel</h1>
            <p className="text-sm text-muted">Admin dan petugas {siteConfig.name}</p>
          </div>
        </div>
        <div className="rounded-card border border-line bg-surface p-6">
          <LoginForm />
        </div>
        <p className="mt-6 text-center text-sm">
          <Link href="/" className="font-medium text-primary-hover hover:underline">
            Kembali ke situs desa
          </Link>
        </p>
      </div>
    </main>
  );
}
