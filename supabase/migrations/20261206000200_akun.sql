-- Authentication support table. Not a competition-domain entity.

create table if not exists akun (
  akun_id        serial primary key,
  login_key      varchar(120) not null,
  password_hash  varchar(255) not null,
  mahasiswa_nrp  char(10) references mahasiswa(nrp) on delete cascade,
  juri_id        int references juri(juri_id) on delete cascade,
  is_active      boolean not null default true,
  last_login     timestamptz,
  created_at     timestamptz not null default now(),
  constraint akun_satu_aktor check (
    (mahasiswa_nrp is not null)::int + (juri_id is not null)::int <= 1
  ),
  constraint akun_mhs_uq unique (mahasiswa_nrp),
  constraint akun_juri_uq unique (juri_id)
);

create unique index if not exists akun_login_key_ci on akun (lower(login_key));
