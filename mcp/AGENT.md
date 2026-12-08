# Agent workflow — print layout

## Channel (wajib)

1. Di Print Layout Designer: status bar → **MCP channel** → salin UUID.
2. Di `.cursor/mcp.json`, tambahkan header **`X-Channel`** (sama persis) pada server `print-layout-designer`.
3. Tanpa header yang valid, `push_canvas_draft`, `list_reference_templates`, dan `read_template` menolak dengan pesan jelas.

## Alur utama

1. Buka designer sekali agar `knitto_saved_layouts` tersinkron ke `public/agent/channels/{channelId}/layout-library.json`.
2. `get_layout_spec` atau resource `layout://spec` — baca **profil** (label / struk / A4).
3. `list_reference_templates` → jika ada layout user yang sudah dipoles, `read_template(layoutId)` (sumber emas).
4. Jika tidak ada referensi: `get_layout_recipe` (katalog atau `recipeId` seperti `label_80x30`, `form_a4_landscape_band`).
5. Sesuaikan `elements` (mm, id unik); pecah label/titik dua/nilai; beri `width`/`height` pada teks.
6. `validate_layout` sampai `ok: true` — perbaiki `errors`; perhatikan `warnings` dan field `profile`.
7. **`push_canvas_draft`** — designer mem-poll file channel yang sama dan menambah layout baru di **localStorage**. Layout yang sedang diedit **tidak ditimpa**.
8. User polish di canvas + **Preview GDI**; layout terbaik tetap di library untuk `read_template` berikutnya.

## Profil kertas

| Permintaan user      | Recipe / preset                                   | Jangan                  |
| -------------------- | ------------------------------------------------- | ----------------------- |
| Label kecil 80×30    | `label_80x30`                                     | pagination, printRegion |
| Struk roll 80 mm     | `struk_80_auto`                                   | pagination A4           |
| Formulir / faktur A4 | `a4_portrait_table` atau `form_a4_landscape_band` | pola label kecil        |

Detail pagination & `printRegion`: `go-gdi-printer/README_API_CONTRACT.md`.

**Gambar:** ukur proporsi kasar dari lampiran chat, jangan ekspektasi pixel-perfect tanpa review user.

**Infra:** MCP mount `gdi-canvas-react` **read-write**; designer Docker mount `public/agent` ke nginx agar `/agent/channels/…` terbaru.

**Tidak ada:** `write_template`, preview print tray otomatis dari MCP, upload Synology. Export produksi lewat **Export JSON** di UI designer.
