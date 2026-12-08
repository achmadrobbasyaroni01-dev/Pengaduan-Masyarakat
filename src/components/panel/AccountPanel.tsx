import { changeOwnPassword, updateOwnName } from "@/app/panel/account-actions";
import { getCurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import Labeled from "@/components/ui/Labeled";
import { inputClass } from "@/components/ui/fields";
import ActionForm from "./ActionForm";

const card = "rounded-card border border-line bg-surface p-5";

export default async function AccountPanel() {
  const profile = await getCurrentProfile();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let division = "-";
  if (profile?.division_id) {
    const { data } = await supabase.from("divisions").select("name").eq("id", profile.division_id).maybeSingle();
    division = data?.name ?? "-";
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight">Profil akun</h1>
        <p className="mt-1 text-muted">Data akun dan keamanan login.</p>
      </header>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className={card}>
          <h2 className="text-lg font-bold">Data akun</h2>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-muted">Email</dt>
              <dd className="mt-0.5 break-all font-medium">{user?.email ?? "-"}</dd>
            </div>
            <div>
              <dt className="text-muted">Peran</dt>
              <dd className="mt-0.5 font-medium capitalize">{profile?.role ?? "-"}</dd>
            </div>
            <div>
              <dt className="text-muted">Divisi</dt>
              <dd className="mt-0.5 font-medium">{division}</dd>
            </div>
          </dl>
          <div className="mt-5 border-t border-line pt-5">
            <ActionForm action={updateOwnName} submitLabel="Simpan nama" tone="neutral">
              <Labeled id="full_name" label="Nama lengkap">
                <input id="full_name" name="full_name" defaultValue={profile?.full_name ?? ""} required className={inputClass} />
              </Labeled>
            </ActionForm>
          </div>
        </section>

        <section className={card}>
          <h2 className="text-lg font-bold">Ganti kata sandi</h2>
          <div className="mt-4">
            <ActionForm action={changeOwnPassword} submitLabel="Ganti kata sandi">
              <Labeled id="current" label="Kata sandi saat ini">
                <input id="current" name="current" type="password" autoComplete="current-password" required className={inputClass} />
              </Labeled>
              <Labeled id="next" label="Kata sandi baru" hint="Minimal 8 karakter.">
                <input id="next" name="next" type="password" autoComplete="new-password" minLength={8} required className={inputClass} />
              </Labeled>
              <Labeled id="confirm" label="Ulangi kata sandi baru">
                <input id="confirm" name="confirm" type="password" autoComplete="new-password" required className={inputClass} />
              </Labeled>
            </ActionForm>
          </div>
        </section>
      </div>
    </div>
  );
}
