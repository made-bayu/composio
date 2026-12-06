const { Pool } = require("pg");
const fs = require("fs");
const path = require("path");

const env = Object.fromEntries(
  fs
    .readFileSync(path.join(__dirname, "..", ".env.hosted"), "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]),
);

const pool = new Pool({
  connectionString: env.DATABASE_URL,
  max: 3,
  ssl: { rejectUnauthorized: false },
});

(async () => {
  const q = (label, sql) =>
    pool.query(sql).then((r) => ({ label, rows: r.rows }));

  const results = await Promise.all([
    q("kuota", `select cabang_id, terdaftar, sisa_kuota,
                       pg_typeof(terdaftar)::text as t_terdaftar,
                       pg_typeof(sisa_kuota)::text as t_sisa
                  from v_sisa_kuota order by cabang_id`),
    q("departemen", `select nama_departemen, jumlah_peserta, jumlah_tim,
                            pg_typeof(jumlah_peserta)::text as t
                       from v_partisipasi_departemen order by jumlah_peserta desc limit 3`),
    q("statistik", `select nama_bahasa, verdict, jumlah, pg_typeof(jumlah)::text as t
                      from v_statistik_submisi order by jumlah desc limit 3`),
    q("peringkat_proyek", `select nama_tim, nama_tahap, jumlah_juri, rata_skor::text, peringkat,
                                  pg_typeof(peringkat)::text as t
                             from v_peringkat_proyek order by cabang_id, nama_tahap, peringkat limit 5`),
  ]);

  for (const r of results) {
    console.log(`\n[${r.label}]`);
    console.table(r.rows);
  }

  const total = await pool.query(
    `select sum(terdaftar)::text as sum_text, sum(terdaftar)::int as sum_int from v_sisa_kuota`,
  );
  console.log("\nsum check:", total.rows[0]);

  await pool.end();
})().catch((e) => {
  console.error("FAIL:", e.message);
  process.exit(1);
});
