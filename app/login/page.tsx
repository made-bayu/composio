import Link from "next/link";
import { loginAction } from "@/app/actions/auth";
import { Badge, Card } from "@/components/ui";

export const metadata = { title: "Masuk" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const { error, next } = await searchParams;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
      <div>
        <h1 className="font-display text-3xl font-bold text-pine">Masuk ke Composio</h1>
        <p className="text-sm text-hunter mt-2 max-w-md">
          Gunakan satu identifier: NIM untuk mahasiswa, email untuk juri, atau
          nama pengguna untuk panitia.
        </p>

        <div className="space-y-3 mt-6">
          <div className="flex items-start gap-3">
            <Badge tone="success">Mahasiswa</Badge>
            <p className="text-sm text-hunter">Masuk dengan NIM untuk mendaftar tim.</p>
          </div>
          <div className="flex items-start gap-3">
            <Badge tone="info">Juri</Badge>
            <p className="text-sm text-hunter">Masuk dengan email untuk menilai proyek.</p>
          </div>
          <div className="flex items-start gap-3">
            <Badge tone="warning">Panitia</Badge>
            <p className="text-sm text-hunter">Masuk dengan nama pengguna panitia.</p>
          </div>
        </div>

        <Card className="p-4 mt-8 bg-crisp">
          <p className="text-xs font-semibold text-forest uppercase tracking-wide">
            Akun demo
          </p>
          <p className="text-xs text-hunter mt-2 font-mono-data">
            Mahasiswa · 2210000001
            <br />
            Juri · anindya.prameswari@example.com
            <br />
            Panitia · panitia1
            <br />
            Kata sandi · composio123
          </p>
        </Card>
      </div>

      <Card className="p-6">
        <form action={loginAction} className="space-y-4">
          <input type="hidden" name="next" value={next ?? ""} />
          <div>
            <label htmlFor="login_key" className="block text-sm font-semibold text-pine">
              NIM, email, atau nama pengguna
            </label>
            <input
              id="login_key"
              name="login_key"
              type="text"
              autoComplete="username"
              required
              className="mt-1 w-full rounded-ui border border-pale-sage bg-white px-3 py-2 text-sm font-mono-data focus:border-mint"
              placeholder="2210000001"
            />
          </div>
          <div>
            <label htmlFor="password" className="block text-sm font-semibold text-pine">
              Kata sandi
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              className="mt-1 w-full rounded-ui border border-pale-sage bg-white px-3 py-2 text-sm focus:border-mint"
              placeholder="••••••••"
            />
          </div>

          {error ? (
            <p className="text-sm text-terra-text bg-terra-bg border border-terra-bg rounded-ui px-3 py-2">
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

        <p className="text-xs text-hunter mt-4">
          Belum punya akun? Hubungi panitia. Pendaftaran akun tidak dibuka untuk umum.
        </p>
        <Link href="/" className="text-xs font-semibold text-emerald-action mt-2 inline-block">
          ← Kembali ke beranda
        </Link>
      </Card>
    </div>
  );
}
