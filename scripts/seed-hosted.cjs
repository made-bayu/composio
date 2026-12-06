const { Pool } = require("pg");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const pw = fs.readFileSync(path.join(root, ".secrets", "supabase-db-password.txt"), "utf8").trim();
const ref = "vexbkaajlkmbpltcvawi";
const cs = `postgresql://postgres.${ref}:${encodeURIComponent(pw)}@aws-0-ap-southeast-2.pooler.supabase.com:5432/postgres`;

(async () => {
  const sql = fs.readFileSync(path.join(root, "supabase", "seed.sql"), "utf8");
  const pool = new Pool({ connectionString: cs, ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 20000 });
  const client = await pool.connect();
  try {
    const existing = await client.query("select count(*)::int as n from akun");
    if (existing.rows[0].n > 0) {
      console.log("seed skipped: akun already has", existing.rows[0].n, "rows");
      return;
    }
    await client.query("begin");
    await client.query(sql);
    await client.query("commit");
    const summary = await client.query(
      `select (select count(*)::int from akun) as akun,
              (select count(*)::int from tim) as tim,
              (select count(*)::int from mahasiswa) as mahasiswa,
              (select count(*)::int from pembayaran) as pembayaran`,
    );
    console.log("seed ok:", summary.rows[0]);
  } catch (e) {
    await client.query("rollback").catch(() => {});
    console.error("seed failed:", e.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
})();
