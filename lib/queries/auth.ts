import { queryOne } from "@/lib/db";

export type AkunRow = {
  akun_id: number;
  login_key: string;
  password_hash: string;
  peserta_id: number | null;
  panitia_id: number | null;
  is_active: boolean;
  display_name: string;
};

export async function findAkun(loginKey: string): Promise<AkunRow | null> {
  return queryOne<AkunRow>(
    `select a.akun_id, a.login_key, a.password_hash, a.peserta_id, a.panitia_id,
            a.is_active,
            coalesce(ps.nama_peserta, pn.nama_panitia, a.login_key) as display_name
       from akun a
       left join peserta ps on ps.id_peserta = a.peserta_id
       left join panitia pn on pn.id_panitia = a.panitia_id
      where lower(a.login_key) = lower($1)
      limit 1`,
    [loginKey],
  );
}

export async function touchLogin(akunId: number): Promise<void> {
  await queryOne(`update akun set last_login = now() where akun_id = $1 returning akun_id`, [
    akunId,
  ]);
}
