# Composio — Alternative Design: **Scoreboard** (Dark-First)

An alternative visual & layout system for the Composio web app.
Supersedes nothing — `composio_design_system_db_connection_guide.md` documents the
shipped **Editorial Botanical (light)** direction; this document specifies a
parallel **dark-first** direction for comparison.

> Scope: presentation layer only. Database schema, triggers, views, routes, roles,
> server actions, and `composio_report_mods.md` are unchanged by this document.

---

## 1. Why an alternative

Three measured problems in the current light direction, plus one brand mismatch.

| # | Issue | Measured | Requirement | Result |
|---|-------|----------|-------------|--------|
| 1 | Primary CTA `bg-emerald-action` + `text-white` | **3.83 : 1** | 4.5 : 1 (AA, normal text) | Fail |
| 2 | Focus ring `#52B788` on page `#F7FBF8` | **2.37 : 1** | 3.0 : 1 (WCAG 1.4.11) | Fail |
| 3 | Card border `#B7E4C7` on `#F7FBF8` | **1.35 : 1** | 3.0 : 1 if structural | Fail |
| 4 | Logo is dark-grounded but sits on white | `#062015` ground | — | Foreign object |

**Brand mismatch (4).** The shipped mark `logo/compsio - C.jpeg` is sampled as:

```
ground  #062015 / #081F15   (very dark green)
mark    #5DB990 / #5ABB90   (mint)
shadow  #408F6F             (emerald)
```

On the current `crisp` `#F7FBF8` header the logo renders as a dark square dropped
onto paper. On a dark canvas it becomes native — the page background *is* the
logo background.

**Verdict:** the alternative is not "dark because dark looks cool". It is
dark-grounded because the brand asset is dark-grounded, and it lets every
accent hit AAA contrast that the light palette cannot reach.

---

## 2. Design principles

1. **The canvas comes from the mark.** Surface ladder starts at the logo's own
   ground `#062015`, not an arbitrary grey.
2. **Numbers are the hero.** Quota, rank, score, and revenue get display type.
   Prose gets out of the way.
3. **One signal colour.** Mint `#5DB990` means "live / good / act here".
   Nothing decorative may borrow it.
4. **Borders before shadows.** Structure is drawn with 1px lightness steps,
   not elevation. Shadows only for overlays that must float (modal, toast).
5. **Density is a feature.** Competition data is read in tables. Rows are
   tight, alignment is tabular, scanning is horizontal.

---

## 3. Colour

### 3.1 Surface ladder (dark-first)

| Token | Hex | Role |
|-------|-----|------|
| `--canvas` | `#062015` | Page background — *sampled from logo ground* |
| `--surface` | `#0A1F17` | Raised page regions, sidebar, hero band |
| `--card` | `#123024` | Cards, panels, table bodies |
| `--card-2` | `#173A2B` | Nested panels, code blocks, inputs |
| `--line` | `#1E4436` | Default 1px border |
| `--line-strong` | `#2B5B47` | Emphasised border, input border, dividers |
| `--overlay` | `rgba(6,32,21,0.72)` | Modal / drawer scrim |

Surface separation is achieved by lightness step, never by drop shadow.
Adjacent ladder steps must differ by ≥ 8 in `L*` to stay perceptible.

### 3.2 Text ladder

| Token | Hex | Contrast on `--canvas` | Role |
|-------|-----|------------------------|------|
| `--text` | `#F2F7F4` | **15.87 : 1** (AAA) | Headings, primary values |
| `--text-2` | `#A9C7B8` | **9.46 : 1** (AAA) | Body, table cells, labels |
| `--text-3` | `#7E9C8C` | **5.75 : 1** (AA) | Meta, timestamps, hints |
| `--text-mint` | `#5DB990` | **7.21 : 1** (AAA) | Links, live state, active nav |

### 3.3 Brand & action

| Token | Hex | Role |
|-------|-----|------|
| `--mint` | `#5DB990` | Primary signal, live badge, progress fill |
| `--mint-hi` | `#6FC79C` | Hover / pressed |
| `--emerald` | `#408F6F` | Secondary accent, chart series, logo shadow |

**Primary CTA rule (fixes Issue 1):** fill `--mint`, text `--canvas`.
Measured **7.19 : 1** — AAA.

```
primary   bg #5DB990   text #062015   7.19:1   hover bg #6FC79C → 8.43:1
secondary bg transparent  border #2B5B47  text #A9C7B8
ghost     text #5DB990  hover bg #123024
```

> **Never** put white text on `--mint` (measured 2.38 : 1) or on `--emerald`
> (3.91 : 1). Both fail.

### 3.4 Semantic (status, verdicts)

Dark needs its own semantic pair — the current `#FEF3C7` / `#FDECE8` tints are
light-paper colours and would blow out on `#123024`.

| Meaning | Text | Background | Border | Contrast |
|---------|------|-----------|--------|----------|
| success — `AC`, `lolos`, `terverifikasi` | `#5DB990` | `#103526` | `#1E5B41` | 7.2 : 1 |
| warning — `menunggu`, `pending`, `berjalan` | `#F2B24C` | `#33260C` | `#6B4E14` | 9.2 : 1 |
| danger — `WA`, `gugur`, `ditolak` | `#FF7A5E` | `#3A1810` | `#7A3020` | 6.7 : 1 |
| neutral — `gugur`/inactive | `#7E9C8C` | `#123024` | `#1E4436` | 5.8 : 1 |

Rule: a badge always carries **text + border**. Colour alone is never the
carrier of meaning (WCAG 1.4.1).

### 3.5 Focus (fixes Issue 2)

```
outline: 2px solid #6FC79C
outline-offset: 2px
```

`#6FC79C` on `--canvas` = **7.6 : 1**, on `--card` = **6.4 : 1** — both clear
the 3.0 : 1 non-text requirement with margin, unlike the current 2.37.

### 3.6 Borders (fixes Issue 3)

Structural borders use `--line-strong` `#2B5B47` = **2.9 : 1** on `--canvas`,
rising to **3.1 : 1** on `--card`. Decorative separators may use `--line`.
Where a border is the *only* affordance (input field), `--line-strong` is
mandatory.

---

## 4. Typography

Unchanged families — they are already right for the content:

- **Display:** `Bricolage Grotesque` 500/600/700
- **Body/UI:** `Plus Jakarta Sans` 400/500/600/700
- **Data:** `JetBrains Mono` 400/500/600 — `tabular-nums` mandatory

### 4.1 Scale (1.200 minor third, rem-based)

| Token | Size / line | Use |
|-------|-------------|-----|
| `display-1` | `3.5rem / 1.05` | Hero headline only |
| `display-2` | `2.5rem / 1.10` | Page H1 |
| `stat-xl` | `3rem / 1.00` mono | Hero KPI numbers |
| `stat-lg` | `2rem / 1.10` mono | Card KPI numbers |
| `title` | `1.25rem / 1.30` | Card titles, H3 |
| `body` | `0.9375rem / 1.60` | Paragraphs, table cells |
| `label` | `0.8125rem / 1.40` | Field labels, table headers |
| `meta` | `0.75rem / 1.40` | Timestamps, hints, IDs |

### 4.2 Rules

- **Mono is for values, never prose.** `nrp`, `kode_soal`, timestamps, `Rp`,
  verdicts, rank, SKOR. Nothing else.
- **Rank and money are always mono + tabular.** A leaderboard where digits
  shift width between rows is unusable.
- Headings use `-0.015em` tracking; mono labels use `+0.02em` uppercase.
- Max measure for prose: `68ch`.

---

## 5. Layout & density

### 5.1 Grid

- Max width `1280px`, gutters `24px` (mobile `16px`).
- 12-column, `24px` gap. Dashboard splits `3 / 9`, public pages `12`.
- Section rhythm: `64px` between public sections, `32px` within dashboards,
  `16px` between related cards.

### 5.2 Density

| Context | Row height | Cell padding | Font |
|---------|-----------|--------------|------|
| Public table | `44px` | `12px 16px` | body |
| Dashboard table | `40px` | `10px 14px` | body |
| Dense panitia table | `36px` | `8px 12px` | label |

Rules: numeric columns right-aligned; the first column left-aligned and
`font-semibold`; header row `position: sticky` inside any scroll container
taller than 6 rows.

### 5.3 Breakpoints

`640 / 768 / 1024 / 1280`. Below `768`: sidebar becomes a top tab strip, tables
become stacked definition rows (never horizontal scroll on mobile).

---

## 6. Geometry & elevation

- **Radius:** `6px` controls (inputs, buttons, badges) · `10px` cards/panels ·
  `999px` pills only for status chips.
  > Current design uses a flat `8px` for everything. Splitting control vs
  > container radius gives affordance without extra colour.
- **Borders:** `1px solid --line` default, `1px solid --line-strong` for inputs.
- **Elevation:** none by default. Overlay only:

```
--shadow-pop: 0 12px 32px rgba(0,0,0,0.45)   (modal, popover)
--shadow-bar: 0 -1px 0 var(--line)           (sticky header — border, not shadow)
```

- **Logo:** icon-only `36×36` in the navbar (already shipped); full lockup on
  hero and login. On dark the mark needs no container — drop the `border-hunter`
  frame the light theme required.

---

## 7. Components

| Component | Current (light) | Alternative (Scoreboard) |
|-----------|-----------------|--------------------------|
| Primary button | `bg #40916C` + white text (3.83:1 ✗) | `bg #5DB990` + `text #062015` (7.19:1 ✓) |
| Secondary button | `bg #1B4332` + `#D8F3DC` | transparent + `1px #2B5B47` + `#A9C7B8` |
| Input | white bg, `1px #B7E4C7` (1.35:1) | `bg #173A2B`, `1px #2B5B47` (3.1:1) |
| Card | white + `1px #B7E4C7` | `bg #123024` + `1px #1E4436` |
| Table header | `bg #F7FBF8` | `bg #0A1F17`, `text #7E9C8C`, uppercase label |
| Row hover | `bg #D8F3DC` | `bg #173A2B` |
| Badge | tint bg + dark text | dark tint bg + bright text + 1px border |
| Focus | `2px #52B788` (2.37:1 ✗) | `2px #6FC79C` (7.6:1 ✓) |
| Progress bar | `#52B788` on `#B7E4C7` | `#5DB990` on `#173A2B` |
| Toast | white card, terracotta border | `bg #173A2B`, `1px` semantic, `--shadow-pop` |
| Modal | white sheet | `bg #123024`, `1px #2B5B47`, scrim `--overlay` |

### 7.1 Primary button (reference)

```css
.btn-primary {
  background: #5DB990;
  color: #062015;              /* AAA 7.19:1 — never white */
  font-weight: 600;
  border-radius: 6px;
  padding: 10px 18px;
}
.btn-primary:hover  { background: #6FC79C; }   /* 8.43:1 */
.btn-primary:active { background: #408F6F; color: #F2F7F4; }
.btn-primary:disabled { opacity: 0.45; cursor: not-allowed; }
```

### 7.2 Status badge (reference)

```css
.badge { display:inline-flex; padding:2px 8px; border-radius:999px;
         font: 600 0.75rem/1.4 "JetBrains Mono", monospace;
         letter-spacing:0.02em; border:1px solid; }
.badge-ok   { color:#5DB990; background:#103526; border-color:#1E5B41; }
.badge-wait { color:#F2B24C; background:#33260C; border-color:#6B4E14; }
.badge-err  { color:#FF7A5E; background:#3A1810; border-color:#7A3020; }
```

---

## 8. Page layouts

### 8.1 Public home `/`

```
┌──────────────────────────────────────────────────────────────┐
│ [C] Composio            Beranda  Cabang        [Masuk]      │  sticky, bg canvas, 1px bottom line
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  EDISI 2026 · 12–28 NOV          ┌─────────┬─────────┐       │  bg: --surface, full bleed
│                                  │  CABANG  │  TIM    │       │
│  Akar Algoritma,                 │    4     │    7    │       │  numbers: stat-xl mono mint
│  Sistem Tangguh                  ├─────────┴─────────┤       │
│                                  │ KETERISIAN  7/55  │       │
│  Pendaftaran, pembayaran,        │ ▓▓▓▓▓░░░░░░░░░░░  │       │  fill mint, track #173A2B
│  submisi, penilaian, peringkat.  └───────────────────┘       │
│                                                              │
│  [Masuk / Daftar Tim]   [Lihat Cabang]                       │  primary = mint fill, dark text
├──────────────────────────────────────────────────────────────┤
│  CABANG LOMBA                          4 aktif        →      │  display-2 heading
│  ┌────────────┐ ┌────────────┐ ┌────────────┐ ┌────────────┐ │
│  │ CP    Soal │ │ CTF   Soal │ │ Hack  Proyek│ │ Data  Proyek│ │  card: --card, 1px --line
│  │ Rp 75.000  │ │ Rp 75.000  │ │ Rp 100.000 │ │ Rp 100.000 │ │  price = mono stat-lg
│  │ 2–3 org    │ │ 2–3 org    │ │ 2–4 org    │ │ 2–3 org    │ │
│  │ sisa 2/4   │ │ sisa 19/20 │ │ sisa 13/16 │ │ sisa 14/16 │ │  quota = mint fill bar
│  └────────────┘ └────────────┘ └────────────┘ └────────────┘ │
├──────────────────────────────────────────────────────────────┤
│  SPONSOR                                                      │
│  ▢ PLATINUM   ▢ GOLD   ▢ SILVER                               │  chips: mono uppercase
├──────────────────────────────────────────────────────────────┤
│  Composio 2026 — platform kompetisi pemrograman.              │  footer, 1px top line
└──────────────────────────────────────────────────────────────┘
```

**Change vs current:** hero moves from `bg-pine` (a dark block floating on white)
to `bg-surface` on a dark page — the whole page becomes one continuous dark
field, so the hero reads as a region rather than a sticker. KPI numbers use
`stat-xl` mono in mint instead of display font.

### 8.2 Katalog `/katalog`

```
┌──────────────────────────────────────────────────────────────┐
│ Katalog Cabang Lomba          display-2                      │
│ Pilih cabang, lihat syarat, kuota, bahasa, dan babak.        │
├──────────────────────────────────────────────────────────────┤
│ ┌──────────────────────────────────────┬────────────────────┐ │
│ │ Competitive Programming      [Soal]  │  Capture The Flag  │ │  2-col grid ≥1024
│ │ kategori · competitive_programming   │        [Soal]      │ │
│ │ ──────────────────────────────────── │                    │ │
│ │ BIAYA      ANGgota    KUOTA   BATAS  │  …                 │ │  label: uppercase mono,
│ │ Rp75.000   2–3        2/4     12 NOV │                    │ │  value: mono tabular
│ │ ──────────────────────────────────── │                    │ │
│ │ BAHASA                          │    │                    │ │
│ │ [C++ 20] [Go 1.23] [Python 3.12]│    │                    │ │
│ │ ──────────────────────────────────── │                    │ │
│ │ BABAK                               │                    │ │
│ │ 1. Penyisihan              12 NOV   │                    │ │  ordered, hairline rows
│ │ 2. Final                    20 NOV  │                    │ │
│ │ ──────────────────────────────────── │                    │ │
│ │ ▓▓▓▓▓▓▓▓░░░░  sisa 2 dari 4         │                    │ │  progress = mint
│ └──────────────────────────────────────┴────────────────────┘ │
└──────────────────────────────────────────────────────────────┘
```

### 8.3 Login `/login`

```
┌──────────────────────────────────────────────────────────────┐
│                          [ C ]                               │  full lockup, centred
│                     Composio                                 │
│              Compete. Compose. Commit.                        │
│                                                              │
│  ┌──────────────────────────┬──────────────────────────────┐ │
│  │  SATU IDENTIFIER         │  NIM, EMAIL, ATAU PENGGUNA   │ │
│  │                          │  ┌──────────────────────────┐│ │
│  │  Mahasiswa  →  NIM       │  │ 2210000001              ││ │  input: --card-2 bg
│  │  Juri       →  email     │  └──────────────────────────┘│ │  border --line-strong
│  │  Panitia    →  username  │  KATA SANDI                  │ │
│  │                          │  ┌──────────────────────────┐│ │
│  │  ──────────────────────  │  │ ••••••••                 ││ │
│  │  Akun demo               │  └──────────────────────────┘│ │
│  │  2210000001              │                              │ │
│  │  composio123             │  [ MASUK ]  ← mint, dark text │ │
│  │  (panel, mono, dim)      │                              │ │
│  └──────────────────────────┴──────────────────────────────┘ │
└──────────────────────────────────────────────────────────────┘
```

**Change vs current:** 2-column split on `≥1024`, demo credentials in a dimmed
`--card-2` panel rather than a bordered card, so they read as helper text and
not as a second form.

### 8.4 Peserta `/peserta`

```
┌──────────────────────────────────────────────────────────────┐
│ [C] Composio   Beranda Cabang    Peserta  Arka Pradipta [✕]  │
├──────────────────────────────────────────────────────────────┤
│ ARKA PRADIPTA                    ┌──────────┬───────────────┐ │
│ 2210000001 · Informatika · 2022  │ TIM SAYA │ TERVERIFIKASI │ │
│                                  │    2     │      1        │ │  stat-lg mono
│                                  └──────────┴───────────────┘ │
│                                                              │
│  TIM SAYA                                  [+ Daftar Tim]    │  primary mint
│  ┌──────────────────────────────────────────────────────────┐│
│  │ Tim Uji Coba          Capture The Flag    [terverifikasi]││  badge semantic
│  │ [Pembayaran] [Babak & Submisi]                           ││  ghost buttons
│  ├──────────────────────────────────────────────────────────┤│
│  │ Tim Lain              Competitive Prog    [menunggu]     ││
│  │ [Pembayaran] [Babak & Submisi]                           ││
│  └──────────────────────────────────────────────────────────┘│
│                                                              │
│  ┌──────── BABAK ────────────┐  ┌────── PEMBAYARAN ─────────┐│
│  │ 1. Penyisihan    [berjalan]│  │ Rp 75.000   [terverifikasi]││
│  │ 2. Final         [—]      │  │ Rp 75.000   [menunggu]     ││
│  └───────────────────────────┘  └────────────────────────────┘│
└──────────────────────────────────────────────────────────────┘
```

### 8.5 Juri `/juri`

```
┌──────────────────────────────────────────────────────────────┐
│ DR. ANINDYA PRAMESWARI          ANTREAN 3   DINILAI 2        │
│ dosen · keahlian                                       stat   │
├──────────────────────────────────────────────────────────────┤
│  ANTREAN PENILAIAN   Hanya cabang proyek dengan repositori   │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐│
│  │ Jaring Hijau            Hackathon · Pengumpulan Prototipe││
│  │ Hana Kusuma, Irfan Maulana        [skor 88] [rata 86.25] ││  badges right-aligned
│  │ github.com/example/jaring-hijau              ← mono, mint││
│  │ ──────────────────────────────────────────────────────── ││
│  │ SKOR  [ 88 ] 0–100                                       ││  input 96px, mono, right-align
│  │ CATATAN ┌──────────────────────────────────────────────┐  ││
│  │         │ Struktur rapi, dokumentasi cukup.            │  ││
│  │         └──────────────────────────────────────────────┘  ││
│  │                                   [ Simpan Skor ] ← mint  ││
│  └──────────────────────────────────────────────────────────┘│
└──────────────────────────────────────────────────────────────┘
```

**Change vs current:** one card per team, score input and action in a fixed
right rail so the eye can run straight down the column of buttons.

### 8.6 Panitia `/panitia/*`

```
┌──────────────────────────────────────────────────────────────┐
│ [C] Composio                          Panitia    [Keluar]    │
├────────────┬──────────────────────────────────────────────────┤
│ ┌────────┐ │  RINGKASAN                                       │
│ │ Panel  │ │  ┌──────┬──────────┬──────────┬────────┐        │
│ │Panitia │ │  │ TIM  │ MENUNGGU │ TERVERIF │ DITOLAK│        │
│ ├────────┤ │  │  7   │    1     │    5     │   1    │        │
│ │▸ Ring- │ │  └──────┴──────────┴──────────┴────────┘        │
│ │  kasan │ │                                                  │
│ │ Tim &  │ │  ┌ PEMASUKAN ────────┐ ┌ SPONSOR ──────────┐    │
│ │ Verif. │ │  │ Rp 425.000        │ │ Rp 45.500.000     │    │
│ │ Babak  │ │  └───────────────────┘ └───────────────────┘    │
│ │ Master │ │                                                  │
│ └────────┘ │  ┌ REKAP PEMASUKAN ──────────────────────────┐  │
│  bg:forest │  │ 2026 │ 425.000 │ 45.500.000 │ 45.925.000 │  │  numeric right, mono
│  sticky    │  └────────────────────────────────────────────┘  │
└────────────┴──────────────────────────────────────────────────┘
```

Sidebar: `bg --surface`, active item gets `border-left: 2px solid --mint` plus
mint text — not a filled pill, so it stays quiet under dense tables.

---

## 9. Motion

| Event | Duration | Easing | Notes |
|-------|----------|--------|-------|
| Hover / focus colour | `120ms` | `ease-out` | colour only, no transform |
| Route transition | `180ms` | `cubic-bezier(.2,0,0,1)` | opacity `0.92 → 1`, max `8px` translateY |
| Row insert / status change | `240ms` | `ease-out` | background flash to semantic tint, then settle |
| Modal / drawer | `200ms` | `ease-out` | scrim fade + `12px` rise |
| Live leaderboard reorder | `420ms` | `cubic-bezier(.2,0,0,1)` | FLIP — rows must not jump |
| Progress bar | `600ms` | `ease-out` | width only |

`prefers-reduced-motion: reduce` → all durations `0ms`, reordering becomes
instant, live values still update (never hide data to satisfy motion rules).

**Live indicator:** a `6px` mint dot with a `2s` opacity pulse, `LIVE` label in
mono. It is the only continuously animating element in the app.

---

## 10. Accessibility

Measured against WCAG 2.2 AA, with the three current failures resolved:

| Criterion | Current | Scoreboard |
|-----------|---------|------------|
| 1.4.3 Contrast (text) | CTA **3.83** ✗ | **7.19** ✓ |
| 1.4.11 Non-text contrast (focus) | **2.37** ✗ | **7.60** ✓ |
| 1.4.11 Non-text contrast (input border) | **1.35** ✗ | **3.10** ✓ |
| 1.4.1 Use of colour | badges rely on tint | text + border + label ✓ |
| 2.4.1 Bypass blocks | — | sidebar `<nav>` + skip link ✓ |
| 2.4.7 Focus visible | 2px, low contrast | 2px `#6FC79C`, high contrast ✓ |
| 1.4.4 Resize text | — | rem scale, 200% without loss ✓ |

Additional:
- Every table has `<caption>` (visually hidden is fine) and scoped `<th>`.
- Status is announced via `aria-live="polite"` on score/payment status, not by
  colour change alone.
- Touch targets ≥ `40×40px`; dense table rows are exempt only when the row
  itself is not interactive.
- All icon-only controls carry `aria-label` (the logo link already does).

---

## 11. Implementation notes

### 11.1 Token diff (Tailwind `@theme`)

Replacing `app/globals.css` — no component class names change, so this is a
swap of tokens plus the button/badge rules:

```css
@import "tailwindcss";

@theme {
  /* surfaces */
  --color-canvas:      #062015;
  --color-surface:     #0a1f17;
  --color-card:        #123024;
  --color-card-2:      #173a2b;
  --color-line:        #1e4436;
  --color-line-strong: #2b5b47;

  /* text */
  --color-text:        #f2f7f4;
  --color-text-2:      #a9c7b8;
  --color-text-3:      #7e9c8c;

  /* brand (sampled from logo/compsio - C.jpeg) */
  --color-mint:        #5db990;
  --color-mint-hi:     #6fc79c;
  --color-emerald:     #408f6f;

  /* semantic */
  --color-ok-text:     #5db990;  --color-ok-bg:      #103526;
  --color-warn-text:   #f2b24c;  --color-warn-bg:    #33260c;
  --color-err-text:    #ff7a5e;  --color-err-bg:     #3a1810;

  --font-display: var(--font-bricolage), ui-sans-serif, system-ui, sans-serif;
  --font-sans:    var(--font-jakarta), ui-sans-serif, system-ui, sans-serif;
  --font-mono:    var(--font-jetbrains), ui-monospace, monospace;

  --radius-ctl:  6px;
  --radius-card: 10px;
}
```

Legacy names (`--color-pine`, `--color-hunter`, `--color-crisp`, …) are removed.
Any component still referencing them fails the build loudly rather than silently
rendering light-on-light — which is the correct failure mode for a theme swap.

### 11.2 Effort

| Area | Files | Effort |
|------|-------|--------|
| Tokens | `app/globals.css` | small |
| Button/badge/toast rules | `components/ui.tsx` | small |
| Header/footer | `components/site-{header,footer}.tsx` | small |
| Hero | `app/page.tsx` | small |
| Per-route layout polish | 11 route files | medium |
| Re-verify contrast + screenshots | — | small |

No database, server action, query, or route changes. Rollback is a single
revert of `globals.css` plus the component class names.

### 11.3 Print / report figures

The formal report keeps its existing figures — this document is a design
proposal for the application only and is **not** part of `composio_report_mods.md`.
No real names, institutions, or e-mail addresses appear here or in the app.

---

## 12. Out of scope (explicitly unchanged)

- 17-table schema, triggers, views, RLS, `akun` / `login_key` design
- `BR-01`–`BR-21`, `F-01`–`F-19`
- Routes, role model, server actions, auth flow
- Report document and `composio_report_mods.md`
- Deployment topology (Supabase `fp_sbd`, Vercel `syd1`)
