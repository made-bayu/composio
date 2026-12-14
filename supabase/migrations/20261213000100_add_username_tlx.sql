begin;

alter table peserta add column if not exists username_tlx varchar(30);

-- Backfill deterministically from e-mail local part, keeping it unique.
update peserta
   set username_tlx = lower(regexp_replace(split_part(email, '@', 1), '[^a-z0-9._]', '_', 'g'))
 where username_tlx is null;

update peserta p
   set username_tlx = left(p.username_tlx, 26) || '_' || p.id_peserta
 where exists (
   select 1 from peserta q
    where q.username_tlx = p.username_tlx and q.id_peserta <> p.id_peserta
 );

alter table peserta alter column username_tlx set not null;
alter table peserta drop constraint if exists peserta_tlx_uq;
alter table peserta  add constraint peserta_tlx_uq unique (username_tlx);
alter table peserta drop constraint if exists peserta_tlx_format;
alter table peserta  add constraint peserta_tlx_format
  check (username_tlx ~ '^[a-z0-9][a-z0-9._]{2,29}$');

comment on column peserta.username_tlx is 'Username akun TLX (tlx.toki.id); lomba dikerjakan di TLX sehingga satu username hanya boleh dipakai satu peserta.';

-- Match the local seed values for the demo accounts.
update peserta set username_tlx = v.tlx
  from (values
    (1,  'anindya_pr'),
    (2,  'bagas.prakoso'),
    (3,  'citra_mhr'),
    (4,  'dimassptr'),
    (5,  'elina.kusuma'),
    (6,  'fajar.rmd'),
    (7,  'gita_lrs'),
    (8,  'haryawbw'),
    (9,  'intan.permata'),
    (10, 'jokosantoso')
  ) as v(id, tlx)
 where peserta.id_peserta = v.id;

drop view if exists v_klasemen cascade;

create or replace view v_klasemen as
select
  h.id_hasil,
  h.id_pendaftaran,
  pd.id_tahap,
  tl.nama_tahap,
  pd.id_peserta,
  ps.nama_peserta,
  ps.asal_sekolah,
  ps.username_tlx,
  h.skor,
  h.waktu_input,
  dense_rank() over (
    partition by pd.id_tahap
    order by h.skor desc, h.waktu_input asc
  ) as peringkat
from hasil h
join pendaftaran pd on pd.id_pendaftaran = h.id_pendaftaran
join peserta ps     on ps.id_peserta     = pd.id_peserta
join tahap_lomba tl on tl.id_tahap       = pd.id_tahap;

commit;
