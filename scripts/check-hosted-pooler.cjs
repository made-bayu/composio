const { Pool } = require("pg");
const fs = require("fs");
const path = require("path");

const envPath = path.join(__dirname, "..", ".env.hosted");
const env = Object.fromEntries(
  fs
    .readFileSync(envPath, "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]),
);

const pool = new Pool({
  connectionString: env.DATABASE_URL,
  max: 5,
  ssl: env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : undefined,
});

(async () => {
  try {
    const v = await pool.query(
      `select cabang_id, nama_cabang, biaya_daftar::text, sisa_kuota from v_sisa_kuota order by cabang_id`,
    );
    console.table(v.rows);

    const a = await pool.query(
      `select a.login_key,
              coalesce(m.nama_lengkap, j.nama_juri, 'Panitia') as display_name
         from akun a
         left join mahasiswa m on m.nrp = a.mahasiswa_nrp
         left join juri j on j.juri_id = a.juri_id
        order by a.akun_id`,
    );
    console.table(a.rows);

    const bcrypt = require("bcryptjs");
    const p = await pool.query(
      `select password_hash from akun where lower(login_key) = lower($1)`,
      ["2210000001"],
    );
    console.log("bcrypt verify:", bcrypt.compareSync("composio123", p.rows[0].password_hash));

    // transaction round-trip through pgbouncer
    const c = await pool.connect();
    try {
      await c.query("begin");
      await c.query("select 1");
      await c.query("commit");
      console.log("transaction ok");
    } finally {
      c.release();
    }
  } catch (e) {
    console.error("FAIL:", e.message || "(no message)", e.code || "", Object.keys(e || {}));
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
})();
