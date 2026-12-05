<div align="center">
	<img src="https://s3.knitto.co.id/web/knitto.png" width="150"/>
	<h1>GDI Canvas React</h1>
	<div>Editor visual untuk layout cetak (struk, formulir, label) dengan ekspor JSON yang kompatibel dengan <strong>go-gdi-print-service</strong>.</div>
</div>

# Tentang

**Knitto Print Layout Designer** adalah aplikasi web untuk merancang dokumen cetak di kanvas (satuan mm), mengisi elemen statis dan dinamis, lalu mengekspor template JSON untuk diproses layanan cetak GDI di backend.

Halaman utama: `/` atau `/label-designer`.

# Fitur

- **Kanvas & elemen** — teks, barcode, garis, gambar, bentuk, tabel dinamis, dan band (data berulang).
- **Dokumen** — preset ukuran kertas, auto-height, padding kertas, paginasi, region cetak (header/footer/halaman pertama/terakhir/flow).
- **Edit** — drag & drop, multi-select, snap grid, undo/redo, layer panel, kunci elemen, align ke area konten kertas.
- **Data** — token merge (`{{field}}`), preview 1:1 multi-halaman, simulasi data contoh.
- **Print Tray (localhost)** — indikator koneksi ke **GO Knitto Print Tray** (port `8367`), **Preview GDI** dengan pilih printer + **Cetak tes** di footer modal — `template_json` inline + data dummy, tanpa upload Synology untuk draft lokal.
- **File** — buka/import JSON, **export JSON** (nama dokumen & nama file), preset template tersimpan di `localStorage`.
- **UI** — toolbox & properti panel (bisa di-minimize), tema terang/gelap/sistem (kertas desain tetap putih), layout responsif.

Format template mengikuti skema yang sama dengan modul `templating` pada repositori `go-gdi-print-service`.

# Tech stack

| Teknologi | Keterangan |
|-----------|------------|
| React 18 + TypeScript | UI |
| Vite 6 | Dev & build |
| Tailwind CSS v4 | Styling + design tokens (`src/styles/tokens.css`) |
| Redux Toolkit | State legacy (testing); desainer memakai state lokal + `localStorage` |
| Vitest + Playwright | Test (browser mode untuk komponen; unit pure di Node) |
| PNPM | Package manager |

**Minimum:** Node.js ≥ 24 · pnpm ≥ 10.34.1 (lihat `.node-version` / `corepack use pnpm@10.34.1`).

### Registry `@knittotextile/react-ui` (opsional)

Masih tercantum di dependensi template. Jika install gagal, ikuti [GitHub npm registry](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-npm-registry) dan set token sesuai kebijakan tim.

# Menjalankan

```sh
corepack enable
corepack use pnpm@10.34.1
pnpm install
cp .env.example .env   # sesuaikan jika perlu
pnpm dev
```

```sh
pnpm build      # production build
pnpm preview    # preview build
pnpm lint       # ESLint
pnpm test       # Vitest
```

Untuk test browser (pre-push / coverage), instal Chromium sekali:

```sh
pnpm exec playwright install chromium
pnpm test:coverage
```

Panduan test lebih detail: [src/test/README.md](./src/test/README.md).

# Environment

Salin `.env.example` → `.env`. Nilai runtime dibaca lewat `window.__ENV__` (`src/lib/variables/env.ts`, plugin `config/generate-env-plugin.ts`).

| Variable | Keterangan |
|----------|------------|
| `VITE_APP_NAME` | Nama aplikasi |
| `VITE_BASE_API_URL` | Base URL API (jika dipakai) |
| `VITE_ENVIRONTMENT` | `DEVELOPMENT` / `PRODUCTION` |
| `VITE_USE_MOCK_API` | `true` menonaktifkan PWA/service worker saat dev & mengaktifkan MSW (request ke Print Tray `127.0.0.1:8367` tetap bypass ke exe asli) |

# Struktur (ringkas)

```
src/
├─ pages/label-designer/   # Print Layout Designer (utama)
│  ├─ components/          # kanvas, toolbar, panel, preview
│  ├─ hooks/               # state desainer, history, clipboard
│  ├─ utils/                 # layout kertas, paginasi, export JSON
│  └─ types/                 # skema template & elemen
├─ styles/                   # main.css, tokens
└─ test/                     # unit & browser tests + MSW mocks
```

# Deploy

Build statis Vite (`dist/`). Untuk Docker, gunakan `Dockerfile` / `docker compose` di root dengan `GITHUB_TOKEN` jika perlu pull package private. Environment production dapat di-inject lewat `config/entrypoint.sh` → `generated-env.js` (sama seperti template Knitto).

---

Dikembangkan oleh **Knitto Textile**.