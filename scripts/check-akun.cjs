const { Pool } = require("pg");
const bcrypt = require("bcryptjs");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || "postgresql://postgres:postgres@127.0.0.1:54322/postgres",
});

(async () => {
  const keys = ["2210000001", "anindya.prameswari@example.com", "panitia1"];
  for (const key of keys) {
    const { rows } = await pool.query(
      `select a.akun_id, a.login_key, a.password_hash, a.is_active,
              coalesce(m.nama_lengkap, j.nama_juri, 'Panitia') as display_name
         from akun a
         left join mahasiswa m on m.nrp = a.mahasiswa_nrp
         left join juri j on j.juri_id = a.juri_id
        where lower(a.login_key) = lower($1)`,
      [key],
    );
    const row = rows[0];
    console.log(
      key,
      "->",
      row
        ? `${row.display_name} active=${row.is_active} pw=${bcrypt.compareSync("composio123", row.password_hash)}`
        : "NOT FOUND",
    );
  }
  await pool.end();
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
