-- Server-only access. The browser must go through the API, never PostgREST directly.

alter table departemen            enable row level security;
alter table mahasiswa             enable row level security;
alter table edisi                 enable row level security;
alter table cabang_lomba          enable row level security;
alter table tim                   enable row level security;
alter table anggota_tim           enable row level security;
alter table pembayaran            enable row level security;
alter table tahap                 enable row level security;
alter table partisipasi_tahap     enable row level security;
alter table bahasa_pemrograman    enable row level security;
alter table cabang_bahasa         enable row level security;
alter table submisi               enable row level security;
alter table juri                  enable row level security;
alter table penilaian             enable row level security;
alter table sponsor               enable row level security;
alter table kontrak_sponsor       enable row level security;
alter table akun                  enable row level security;

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from anon, authenticated;
