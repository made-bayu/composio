-- Business rules enforced at the database layer.

-- BR-09: quota and registration deadline.
create or replace function fn_cek_kuota_dan_batas()
returns trigger
language plpgsql
as $$
declare
  v_kuota int;
  v_batas date;
  v_count int;
begin
  select kuota_tim, batas_daftar
    into v_kuota, v_batas
    from cabang_lomba
   where cabang_id = new.cabang_id
     for update;

  if current_date > v_batas then
    raise exception 'Batas pendaftaran cabang telah lewat';
  end if;

  select count(*) into v_count from tim where cabang_id = new.cabang_id;
  if v_count >= v_kuota then
    raise exception 'Kuota cabang penuh (% dari %)', v_count, v_kuota;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_cek_kuota_dan_batas on tim;
create trigger trg_cek_kuota_dan_batas
before insert on tim
for each row execute function fn_cek_kuota_dan_batas();

-- BR-07: team leader must be a member. Deferred so the team row can exist first.
create or replace function fn_cek_ketua_anggota()
returns trigger
language plpgsql
as $$
begin
  if not exists (
    select 1 from anggota_tim
     where tim_id = new.tim_id
       and nrp = new.ketua_nrp
  ) then
    raise exception 'Ketua tim harus tercatat sebagai anggota tim';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_cek_ketua_anggota on tim;
create constraint trigger trg_cek_ketua_anggota
after insert or update on tim
deferrable initially deferred
for each row execute function fn_cek_ketua_anggota();

-- BR-08: member count within branch limits. Deferred until all members are inserted.
create or replace function fn_cek_jumlah_anggota()
returns trigger
language plpgsql
as $$
declare
  v_tim_id int;
  v_cabang int;
  v_min smallint;
  v_max smallint;
  v_count int;
begin
  v_tim_id := coalesce(new.tim_id, old.tim_id);

  select cabang_id into v_cabang from tim where tim_id = v_tim_id;

  -- Parent team is being deleted; cascade handles members.
  if v_cabang is null then
    return null;
  end if;

  select min_anggota, maks_anggota into v_min, v_max
    from cabang_lomba
   where cabang_id = v_cabang;

  select count(*) into v_count from anggota_tim where tim_id = v_tim_id;

  if v_count < v_min or v_count > v_max then
    raise exception 'Jumlah anggota % di luar batas % sampai %', v_count, v_min, v_max;
  end if;

  return null;
end;
$$;

drop trigger if exists trg_cek_jumlah_anggota on anggota_tim;
create constraint trigger trg_cek_jumlah_anggota
after insert or update or delete on anggota_tim
deferrable initially deferred
for each row execute function fn_cek_jumlah_anggota();

-- BR-11: a team may only enter a later round after passing the previous one.
create or replace function fn_cek_kelolosan()
returns trigger
language plpgsql
as $$
declare
  v_urutan smallint;
  v_cabang int;
  v_prev text;
begin
  select urutan, cabang_id into v_urutan, v_cabang
    from tahap
   where tahap_id = new.tahap_id;

  if v_urutan > 1 then
    select pt.status into v_prev
      from partisipasi_tahap pt
      join tahap t on t.tahap_id = pt.tahap_id
     where pt.tim_id = new.tim_id
       and t.cabang_id = v_cabang
       and t.urutan = v_urutan - 1;

    if v_prev is distinct from 'lolos' then
      raise exception 'Tim belum lolos pada babak sebelumnya';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_cek_kelolosan on partisipasi_tahap;
create trigger trg_cek_kelolosan
before insert or update of tahap_id on partisipasi_tahap
for each row execute function fn_cek_kelolosan();

-- BR-13: submission language must be allowed for the branch.
create or replace function fn_cek_bahasa_submisi()
returns trigger
language plpgsql
as $$
declare
  v_cabang int;
begin
  select t.cabang_id into v_cabang
    from partisipasi_tahap pt
    join tahap t on t.tahap_id = pt.tahap_id
   where pt.partisipasi_id = new.partisipasi_id;

  if not exists (
    select 1 from cabang_bahasa
     where cabang_id = v_cabang
       and bahasa_id = new.bahasa_id
  ) then
    raise exception 'Bahasa pemrograman tidak diizinkan pada cabang ini';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_cek_bahasa_submisi on submisi;
create trigger trg_cek_bahasa_submisi
before insert or update of partisipasi_id, bahasa_id on submisi
for each row execute function fn_cek_bahasa_submisi();

-- BR-18 / BR-21: login_key must match the linked actor.
create or replace function fn_validasi_login_key()
returns trigger
language plpgsql
as $$
declare
  v_nrp char(10);
  v_email text;
begin
  if new.mahasiswa_nrp is not null then
    select nrp into v_nrp from mahasiswa where nrp = new.mahasiswa_nrp;
    if new.login_key <> v_nrp then
      raise exception 'login_key mahasiswa harus sama dengan NRP';
    end if;
  elsif new.juri_id is not null then
    select lower(email) into v_email from juri where juri_id = new.juri_id;
    if new.login_key <> v_email then
      raise exception 'login_key juri harus sama dengan email';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_validasi_login_key on akun;
create trigger trg_validasi_login_key
before insert or update of login_key, mahasiswa_nrp, juri_id on akun
for each row execute function fn_validasi_login_key();

-- BR-21: keep juri login_key in sync when the email changes.
create or replace function fn_sinkron_login_key_juri()
returns trigger
language plpgsql
as $$
begin
  if new.email is distinct from old.email then
    update akun
       set login_key = lower(new.email)
     where juri_id = new.juri_id;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_sinkron_login_key_juri on juri;
create trigger trg_sinkron_login_key_juri
after update of email on juri
for each row execute function fn_sinkron_login_key_juri();
