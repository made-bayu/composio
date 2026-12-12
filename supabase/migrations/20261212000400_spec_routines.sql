-- Functions, stored procedures, and triggers that implement the business rules.

begin;

-- ---------------------------------------------------------------------------
-- FUNCTION: is a registration fully paid?
-- ---------------------------------------------------------------------------
create or replace function fn_status_lunas(p_id_pendaftaran integer)
returns boolean
language sql
stable
as $$
  select exists (
    select 1
      from pembayaran
     where id_pendaftaran = p_id_pendaftaran
       and status_verifikasi = 'Lunas'
  );
$$;
comment on function fn_status_lunas(integer) is 'TRUE bila pendaftaran memiliki pembayaran berstatus Lunas.';

-- ---------------------------------------------------------------------------
-- FUNCTION: verified revenue of one stage.
-- ---------------------------------------------------------------------------
create or replace function fn_total_pendapatan_tahap(p_id_tahap integer)
returns numeric
language sql
stable
as $$
  select coalesce(sum(p.jumlah_bayar), 0)
    from pembayaran p
    join pendaftaran pd on pd.id_pendaftaran = p.id_pendaftaran
   where pd.id_tahap = p_id_tahap
     and p.status_verifikasi = 'Lunas';
$$;
comment on function fn_total_pendapatan_tahap(integer) is 'Omzet terverifikasi (Lunas) untuk satu tahap.';

-- ---------------------------------------------------------------------------
-- TRIGGER: payment status drives registration status.
--   Lunas   -> Terdaftar
--   Ditolak -> Ditolak
--   Pending -> Menunggu Pembayaran
-- ---------------------------------------------------------------------------
create or replace function fn_pembayaran_sinkron_status()
returns trigger
language plpgsql
as $$
declare
  v_baru varchar(30);
begin
  v_baru := case new.status_verifikasi
              when 'Lunas'   then 'Terdaftar'
              when 'Ditolak' then 'Ditolak'
              else 'Menunggu Pembayaran'
            end;

  update pendaftaran
     set status_pendaftaran = v_baru
   where id_pendaftaran = new.id_pendaftaran
     and status_pendaftaran is distinct from v_baru;

  return new;
end;
$$;

create trigger trg_pembayaran_sinkron_status
after insert or update of status_verifikasi on pembayaran
for each row execute function fn_pembayaran_sinkron_status();

-- ---------------------------------------------------------------------------
-- TRIGGER: a score may only be entered for a paid, registered participant.
-- ---------------------------------------------------------------------------
create or replace function fn_hasil_validasi()
returns trigger
language plpgsql
as $$
declare
  v_status varchar(30);
begin
  if not fn_status_lunas(new.id_pendaftaran) then
    raise exception 'Skor hanya dapat diinput setelah pembayaran Lunas (pendaftaran %)',
      new.id_pendaftaran;
  end if;

  select status_pendaftaran
    into v_status
    from pendaftaran
   where id_pendaftaran = new.id_pendaftaran;

  if v_status is distinct from 'Terdaftar' then
    raise exception 'Pendaftaran % belum berstatus Terdaftar (status: %)',
      new.id_pendaftaran, v_status;
  end if;

  return new;
end;
$$;

create trigger trg_hasil_validasi
before insert or update on hasil
for each row execute function fn_hasil_validasi();

-- ---------------------------------------------------------------------------
-- PROCEDURE: register a participant for a stage (creates a pending payment).
-- Raises on duplicate, closed registration, or failure to qualify.
-- ---------------------------------------------------------------------------
create or replace procedure sp_daftar_tahap(
  p_id_peserta integer,
  p_id_tahap   integer,
  out o_id_pendaftaran integer
)
language plpgsql
as $$
declare
  v_tahap   tahap_lomba%rowtype;
  v_prev    tahap_lomba%rowtype;
  v_rank    integer;
begin
  if not exists (select 1 from peserta where id_peserta = p_id_peserta) then
    raise exception 'Peserta % tidak ditemukan', p_id_peserta;
  end if;

  select * into v_tahap from tahap_lomba where id_tahap = p_id_tahap;
  if not found then
    raise exception 'Tahap % tidak ditemukan', p_id_tahap;
  end if;

  if exists (
    select 1 from pendaftaran
     where id_peserta = p_id_peserta and id_tahap = p_id_tahap
  ) then
    raise exception 'Peserta sudah terdaftar pada tahap %', v_tahap.nama_tahap;
  end if;

  if current_date > v_tahap.tanggal_mulai then
    raise exception 'Pendaftaran tahap % ditutup (mulai %)',
      v_tahap.nama_tahap, v_tahap.tanggal_mulai;
  end if;

  -- Qualification check for any stage that follows an earlier one.
  select * into v_prev
    from tahap_lomba
   where tanggal_mulai < v_tahap.tanggal_mulai
   order by tanggal_mulai desc
   limit 1;

  if found then
    select k.peringkat into v_rank
      from v_klasemen k
     where k.id_peserta = p_id_peserta
       and k.id_tahap = v_prev.id_tahap
     limit 1;

    if v_rank is null then
      raise exception 'Belum ada hasil pada tahap % sehingga belum dapat mendaftar %',
        v_prev.nama_tahap, v_tahap.nama_tahap;
    end if;
    if v_rank > v_prev.kuota_lolos then
      raise exception 'Peringkat % pada % di luar kuota lolos (%)',
        v_rank, v_prev.nama_tahap, v_prev.kuota_lolos;
    end if;
  end if;

  insert into pendaftaran (id_peserta, id_tahap, status_pendaftaran)
  values (p_id_peserta, p_id_tahap, 'Menunggu Pembayaran')
  returning id_pendaftaran into o_id_pendaftaran;

  insert into pembayaran (id_pendaftaran, jumlah_bayar, metode_pembayaran)
  values (o_id_pendaftaran, v_tahap.biaya_pendaftaran, 'transfer');
end;
$$;
comment on procedure sp_daftar_tahap(integer, integer) is 'Pendaftaran peserta + tagihan Pending; memvalidasi duplikat, tanggal, dan kelolosan.';

-- ---------------------------------------------------------------------------
-- PROCEDURE: verify or reject a payment (the trigger syncs the registration).
-- ---------------------------------------------------------------------------
create or replace procedure sp_verifikasi_pembayaran(
  p_id_pembayaran integer,
  p_id_panitia    integer,
  p_status        varchar
)
language plpgsql
as $$
begin
  if p_status not in ('Pending', 'Lunas', 'Ditolak') then
    raise exception 'Status verifikasi % tidak valid', p_status;
  end if;

  if not exists (select 1 from panitia where id_panitia = p_id_panitia) then
    raise exception 'Panitia % tidak ditemukan', p_id_panitia;
  end if;

  update pembayaran
     set status_verifikasi = p_status,
         id_panitia = p_id_panitia
   where id_pembayaran = p_id_pembayaran;

  if not found then
    raise exception 'Pembayaran % tidak ditemukan', p_id_pembayaran;
  end if;
end;
$$;
comment on procedure sp_verifikasi_pembayaran(integer, integer, varchar) is 'Verifikasi pembayaran; trigger memperbarui status pendaftaran.';

commit;
