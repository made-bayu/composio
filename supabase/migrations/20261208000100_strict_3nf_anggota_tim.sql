-- Align the database with composio_sql_changes.md.
--
-- 1. anggota_tim becomes strict 3NF: only (tim_id, nrp). The branch of a
--    member is always read from tim.cabang_id.
-- 2. BR-06 is no longer a UNIQUE(nrp, cabang_id) constraint; it is enforced
--    by trg_anggota_satu_tim_per_cabang, because the column it depended on
--    is gone.
-- 3. Trigger and view names follow the documented schema.

begin;

-- ---------------------------------------------------------------------------
-- 1. Strict 3NF for anggota_tim
-- ---------------------------------------------------------------------------

-- Dropping the column also drops the composite FK
-- (tim_id, cabang_id) -> tim(tim_id, cabang_id) and UNIQUE (nrp, cabang_id).
alter table anggota_tim drop column if exists cabang_id;

do $$
declare
  r record;
begin
  -- tim: drop only the composite unique that existed for the old composite FK.
  -- The (cabang_id, nama_tim) unique (BR-05) must stay.
  for r in
    select c.conname
      from pg_constraint c
     where c.conrelid = 'tim'::regclass
       and c.contype = 'u'
       and (
         select array_agg(a.attname::text order by a.attname)
           from pg_attribute a
          where a.attrelid = c.conrelid
            and a.attnum = any (c.conkey)
       ) = array['cabang_id', 'tim_id']
  loop
    execute format('alter table tim drop constraint %I', r.conname);
  end loop;

  -- anggota_tim.tim_id -> plain FK with CASCADE (deleting a team removes
  -- its members, pembayaran and partisipasi_tahap).
  if not exists (
    select 1
      from pg_constraint c
      join pg_attribute a
        on a.attrelid = c.conrelid
       and a.attnum = any (c.conkey)
     where c.conrelid = 'anggota_tim'::regclass
       and c.contype = 'f'
       and c.confrelid = 'tim'::regclass
       and a.attname = 'tim_id'
  ) then
    alter table anggota_tim
      add constraint anggota_tim_tim_id_fkey
      foreign key (tim_id) references tim (tim_id) on delete cascade;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 2. Triggers, named and worded per the documented schema
-- ---------------------------------------------------------------------------

-- Remove the pre-rename triggers from 20261206000300_triggers.sql.
drop trigger if exists trg_cek_kuota_dan_batas  on tim;
drop trigger if exists trg_cek_ketua_anggota    on tim;
drop trigger if exists trg_cek_jumlah_anggota   on anggota_tim;
drop trigger if exists trg_cek_kelolosan        on partisipasi_tahap;
drop trigger if exists trg_cek_bahasa_submisi   on submisi;
drop trigger if exists trg_validasi_login_key   on akun;
drop trigger if exists trg_sinkron_login_key_juri on juri;

-- Remove the documented triggers too, so this migration is repeatable.
drop trigger if exists trg_tim_cek_pendaftaran        on tim;
drop trigger if exists trg_tim_cabang_tetap           on tim;
drop trigger if exists trg_anggota_cek_maks           on anggota_tim;
drop trigger if exists trg_anggota_satu_tim_per_cabang on anggota_tim;
drop trigger if exists ctrg_tim_integritas            on tim;
drop trigger if exists ctrg_anggota_integritas        on anggota_tim;
drop trigger if exists trg_partisipasi_cek_urutan     on partisipasi_tahap;
drop trigger if exists trg_submisi_cek_bahasa         on submisi;
drop trigger if exists trg_akun_validasi_login_key    on akun;
drop trigger if exists trg_juri_sinkron_login_key     on juri;

drop function if exists fn_cek_kuota_dan_batas();
drop function if exists fn_cek_ketua_anggota();
drop function if exists fn_cek_jumlah_anggota();
drop function if exists fn_cek_kelolosan();
drop function if exists fn_cek_bahasa_submisi();
drop function if exists fn_validasi_login_key();
drop function if exists fn_sinkron_login_key_juri();

-- BR-09: reject registration when the branch is full or past its deadline.
create or replace function fn_tim_cek_pendaftaran()
returns trigger
language plpgsql
as $$
declare
  v_kuota int;
  v_batas date;
  v_terisi int;
begin
  select kuota_tim, batas_daftar
    into v_kuota, v_batas
    from cabang_lomba
   where cabang_id = new.cabang_id
     for update;

  if current_date > v_batas then
    raise exception 'Pendaftaran cabang % ditutup pada %', new.cabang_id, v_batas;
  end if;

  select count(*) into v_terisi from tim where cabang_id = new.cabang_id;
  if v_terisi >= v_kuota then
    raise exception 'Kuota cabang % penuh (% tim)', new.cabang_id, v_kuota;
  end if;

  return new;
end;
$$;

create trigger trg_tim_cek_pendaftaran
before insert on tim
for each row execute function fn_tim_cek_pendaftaran();

-- BR-06: a student may join only one team per branch (branch via tim).
create or replace function fn_anggota_satu_tim_per_cabang()
returns trigger
language plpgsql
as $$
declare
  v_cabang int;
begin
  select cabang_id into v_cabang from tim where tim_id = new.tim_id;

  if exists (
    select 1
      from anggota_tim a
      join tim t on t.tim_id = a.tim_id
     where a.nrp = new.nrp
       and t.cabang_id = v_cabang
       and a.tim_id <> new.tim_id
  ) then
    raise exception 'Mahasiswa % sudah menjadi anggota tim lain pada cabang %',
      new.nrp, v_cabang;
  end if;

  return new;
end;
$$;

create trigger trg_anggota_satu_tim_per_cabang
before insert or update of nrp, tim_id on anggota_tim
for each row execute function fn_anggota_satu_tim_per_cabang();

-- BR-06 (extra): a team's branch is frozen once it has members, because
-- moving the team would silently change the scope of the check above.
create or replace function fn_tim_cabang_tetap()
returns trigger
language plpgsql
as $$
begin
  if new.cabang_id is distinct from old.cabang_id
     and exists (select 1 from anggota_tim where tim_id = old.tim_id) then
    raise exception 'Cabang tim % tidak dapat diubah karena sudah memiliki anggota',
      old.tim_id;
  end if;

  return new;
end;
$$;

create trigger trg_tim_cabang_tetap
before update of cabang_id on tim
for each row execute function fn_tim_cabang_tetap();

-- BR-08 (maximum): reject the member that would exceed the branch cap.
create or replace function fn_anggota_cek_maks()
returns trigger
language plpgsql
as $$
declare
  v_cabang int;
  v_maks int;
  v_jumlah int;
begin
  select cabang_id into v_cabang from tim where tim_id = new.tim_id;

  -- Parent team is being deleted; the cascade removes members too.
  if v_cabang is null then
    return new;
  end if;

  select maks_anggota into v_maks
    from cabang_lomba
   where cabang_id = v_cabang;

  select count(*) into v_jumlah from anggota_tim where tim_id = new.tim_id;
  if v_jumlah + 1 > v_maks then
    raise exception 'Tim % melebihi batas maksimal % anggota', new.tim_id, v_maks;
  end if;

  return new;
end;
$$;

create trigger trg_anggota_cek_maks
before insert on anggota_tim
for each row execute function fn_anggota_cek_maks();

-- BR-07 and BR-08 (minimum): checked at COMMIT so a team and its members can
-- be created in one transaction.
create or replace function fn_tim_cek_integritas(p_tim_id int)
returns void
language plpgsql
as $$
declare
  v_ketua char(10);
  v_cabang int;
  v_min int;
  v_maks int;
  v_jumlah int;
begin
  select ketua_nrp, cabang_id
    into v_ketua, v_cabang
    from tim
   where tim_id = p_tim_id;

  if not found then
    return; -- team already deleted; cascade handles the rest
  end if;

  if not exists (
    select 1 from anggota_tim where tim_id = p_tim_id and nrp = v_ketua
  ) then
    raise exception 'Ketua (%) tim % harus tercatat sebagai anggota',
      v_ketua, p_tim_id;
  end if;

  select min_anggota, maks_anggota
    into v_min, v_maks
    from cabang_lomba
   where cabang_id = v_cabang;

  select count(*) into v_jumlah from anggota_tim where tim_id = p_tim_id;
  if v_jumlah < v_min or v_jumlah > v_maks then
    raise exception 'Jumlah anggota tim % (%) harus antara % dan %',
      p_tim_id, v_jumlah, v_min, v_maks;
  end if;
end;
$$;

create or replace function fn_trg_tim_integritas()
returns trigger
language plpgsql
as $$
begin
  if tg_table_name = 'tim' then
    perform fn_tim_cek_integritas(new.tim_id);
  elsif tg_op = 'delete' then
    perform fn_tim_cek_integritas(old.tim_id);
  else
    perform fn_tim_cek_integritas(new.tim_id);
  end if;

  return null;
end;
$$;

create constraint trigger ctrg_tim_integritas
after insert or update of ketua_nrp on tim
deferrable initially deferred
for each row execute function fn_trg_tim_integritas();

create constraint trigger ctrg_anggota_integritas
after insert or delete on anggota_tim
deferrable initially deferred
for each row execute function fn_trg_tim_integritas();

-- BR-11: a team may only enter a later round after passing the previous one,
-- and the round must belong to the team's branch.
create or replace function fn_partisipasi_cek_urutan()
returns trigger
language plpgsql
as $$
declare
  v_cabang_tahap int;
  v_urutan int;
  v_cabang_tim int;
begin
  select cabang_id, urutan
    into v_cabang_tahap, v_urutan
    from tahap
   where tahap_id = new.tahap_id;

  select cabang_id into v_cabang_tim from tim where tim_id = new.tim_id;

  if v_cabang_tahap is distinct from v_cabang_tim then
    raise exception 'Babak % bukan bagian dari cabang tim %',
      new.tahap_id, new.tim_id;
  end if;

  if v_urutan > 1 and not exists (
    select 1
      from partisipasi_tahap p
      join tahap t on t.tahap_id = p.tahap_id
     where p.tim_id = new.tim_id
       and t.cabang_id = v_cabang_tahap
       and t.urutan = v_urutan - 1
       and p.status = 'lolos'
  ) then
    raise exception 'Tim % belum lolos babak urutan %', new.tim_id, v_urutan - 1;
  end if;

  return new;
end;
$$;

create trigger trg_partisipasi_cek_urutan
before insert or update of tahap_id on partisipasi_tahap
for each row execute function fn_partisipasi_cek_urutan();

-- BR-13: a submission language must be allowed for the branch.
create or replace function fn_submisi_cek_bahasa()
returns trigger
language plpgsql
as $$
begin
  if not exists (
    select 1
      from partisipasi_tahap p
      join tahap t on t.tahap_id = p.tahap_id
      join cabang_bahasa cb on cb.cabang_id = t.cabang_id
     where p.partisipasi_id = new.partisipasi_id
       and cb.bahasa_id = new.bahasa_id
  ) then
    raise exception 'Bahasa % tidak diizinkan pada cabang partisipasi %',
      new.bahasa_id, new.partisipasi_id;
  end if;

  return new;
end;
$$;

create trigger trg_submisi_cek_bahasa
before insert or update of bahasa_id, partisipasi_id on submisi
for each row execute function fn_submisi_cek_bahasa();

-- BR-21: login_key must match the linked actor.
create or replace function fn_akun_validasi_login_key()
returns trigger
language plpgsql
as $$
declare
  v_email juri.email%type;
begin
  if new.mahasiswa_nrp is not null then
    if lower(new.login_key) <> lower(trim(new.mahasiswa_nrp)) then
      raise exception 'login_key (%) harus sama dengan NRP (%)',
        new.login_key, new.mahasiswa_nrp;
    end if;
  elsif new.juri_id is not null then
    select email into v_email from juri where juri_id = new.juri_id;
    if lower(new.login_key) <> lower(v_email) then
      raise exception 'login_key (%) harus sama dengan email juri (%)',
        new.login_key, v_email;
    end if;
  end if;

  return new;
end;
$$;

create trigger trg_akun_validasi_login_key
before insert or update on akun
for each row execute function fn_akun_validasi_login_key();

-- BR-21: keep a juri's login_key in sync when the email changes.
create or replace function fn_juri_sinkron_login_key()
returns trigger
language plpgsql
as $$
begin
  update akun set login_key = lower(new.email) where juri_id = new.juri_id;
  return new;
end;
$$;

create trigger trg_juri_sinkron_login_key
after update of email on juri
for each row
when (old.email is distinct from new.email)
execute function fn_juri_sinkron_login_key();

-- ---------------------------------------------------------------------------
-- 3. Views, named per the documented schema
-- ---------------------------------------------------------------------------

do $$
begin
  if to_regclass('public.v_peringkat_proyek') is not null
     and to_regclass('public.v_peringkat_juri') is null then
    execute 'alter view public.v_peringkat_proyek rename to v_peringkat_juri';
  end if;

  if to_regclass('public.v_rekap_pemasukan') is not null
     and to_regclass('public.v_pemasukan_edisi') is null then
    execute 'alter view public.v_rekap_pemasukan rename to v_pemasukan_edisi';
  end if;

  if to_regclass('public.v_partisipasi_departemen') is not null
     and to_regclass('public.v_peserta_per_departemen') is null then
    execute 'alter view public.v_partisipasi_departemen rename to v_peserta_per_departemen';
  end if;
end $$;

-- BR-10: a team is officially registered when it has a verified payment.
create or replace view v_tim_terdaftar as
select
  t.tim_id,
  t.nama_tim,
  t.cabang_id,
  c.nama_cabang,
  c.edisi_id,
  exists (
    select 1 from pembayaran p
     where p.tim_id = t.tim_id
       and p.status = 'terverifikasi'
  ) as terdaftar_resmi
from tim t
join cabang_lomba c on c.cabang_id = t.cabang_id;

-- Views created by migrations are not covered by 20261206000500_rls.sql.
revoke all on all tables in schema public from anon, authenticated;

commit;
