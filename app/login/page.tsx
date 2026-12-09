import Link from "next/link";
import { loginAction } from "@/app/actions/auth";
import { Badge, Card, PageShell } from "@/components/ui";
import { WindowFrame } from "@/components/window-frame";

export const metadata = { title: "Masuk" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const { error, next } = await searchParams;

  return (
    <PageShell size="lg">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <WindowFrame title="akses" bodyClassName="p-6">
          <h1 className="font-display text-3xl font-bold text-white">Masuk ke Composio</h1>
          <p className="text-sm text-pale-sage/60 mt-2 max-w-md">
            Gunakan satu identifier: NIM untuk mahasiswa, email untuk juri, atau
            nama pengguna untuk panitia.
          </p>

          <div className="space-y-3 mt-6">
            <div className="flex items-start gap-3">
              <Badge tone="success">Mahasiswa</Badge>
              <p className="text-sm text-pale-sage/60">Masuk dengan NIM untuk mendaftar tim.</p>
            </div>
            <div className="flex items-start gap-3">
              <Badge tone="info">Juri</Badge>
              <p className="text-sm text-pale-sage/60">Masuk dengan email untuk menilai proyek.</p>
            </div>
            <div className="flex items-start gap-3">
              <Badge tone="warning">Panitia</Badge>
              <p className="text-sm text-pale-sage/60">Masuk dengan nama pengguna panitia.</p>
            </div>
          </div>

          <Card className="p-4 mt-8">
            <p className="text-xs font-semibold text-soft-mint uppercase tracking-wide">
              Akun demo
            </p>
            <p className="text-xs text-pale-sage/60 mt-2 font-mono-data">
              Mahasiswa · 2210000001
              <br />
              Juri · anindya.prameswari@example.com
              <br />
              Panitia · panitia1
              <br />
              Kata sandi · composio123
            </p>
          </Card>
        </WindowFrame>

        <WindowFrame title="masuk" bodyClassName="p-6">
          <form action={loginAction} className="space-y-4">
            <input type="hidden" name="next" value={next ?? ""} />
            <div>
              <label htmlFor="login_key" className="block text-sm font-semibold text-mist">
                NIM, email, atau nama pengguna
              </label>
              <input
                id="login_key"
                name="login_key"
                type="text"
                autoComplete="username"
                required
                className="field mt-1 font-mono-data"
                placeholder="2210000001"
              />
            </div>
            <div>
              <label htmlFor="password" className="block text-sm font-semibold text-mist">
                Kata sandi
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                className="field mt-1"
                placeholder="••••••••"
              />
            </div>

            {error ? (
              <p className="text-sm text-danger-text bg-danger-bg border border-danger-line rounded-ui px-3 py-2">
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              className="w-full rounded-ui bg-emerald-action hover:bg-mint text-white font-semibold text-sm py-2.5"
            >
              Masuk
            </button>
          </form>

          <p className="text-xs text-pale-sage/60 mt-4">
            Belum punya akun? Hubungi panitia. Pendaftaran akun tidak dibuka untuk umum.
          </p>
          <Link href="/" className="text-xs font-semibold text-mint hover:text-pale-sage mt-2 inline-block">
            ← Kembali ke beranda
          </Link>
        </WindowFrame>
      </div>
    </PageShell>
  );
}
