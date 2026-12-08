import { queryOne } from "@/lib/db";

export type AkunRow = {
  akun_id: number;
  login_key: string;
  password_hash: string;
  mahasiswa_nrp: string | null;
  juri_id: number | null;
  is_active: boolean;
  display_name: string;
};

export async function findAkun(loginKey: string): Promise<AkunRow | null> {
  return queryOne<AkunRow>(
    `select a.akun_id, a.login_key, a.password_hash, a.mahasiswa_nrp, a.juri_id,
            a.is_active,
            coalesce(m.nama_lengkap, j.nama_juri, a.login_key) as display_name
       from akun a
       left join mahasiswa m on m.nrp = a.mahasiswa_nrp
       left join juri j on j.juri_id = a.juri_id
      where lower(a.login_key) = lower($1)`,
    [loginKey],
  );
}

export async function touchLogin(akunId: number): Promise<void> {
  await queryOne(`update akun set last_login = now() where akun_id = $1 returning akun_id`, [akunId]);
}
