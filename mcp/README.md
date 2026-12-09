# Print Layout Designer MCP (Streamable HTTP)

Panduan lengkap untuk pengguna designer (fitur UI, langkah MCP, contoh prompt): buka **`/docs`** di aplikasi GDI Canvas React.
Ringkasan agent: **`mcp/AGENT.md`**.

MCP untuk **authoring** `LabelTemplate` JSON di canvas. Tool utama **`push_canvas_draft`**: menulis `public/agent/channels/{channelId}/canvas-draft.json`; designer mem-poll dan menambah entri ke **knitto_saved_layouts**. Referensi layout agent membaca mirror `layout-library.json` per channel (diisi designer via sync dari localStorage).

**Channel:** header HTTP **`X-Channel`** (UUID dari designer → status bar **MCP channel**). Wajib untuk tool yang membaca/menulis draft & library.

Transport: **Streamable HTTP** `POST`/`GET` `/mcp`, Bearer `MCP_HTTP_TOKEN`.

## Layout profiles & recipes

| Profil            | Recipe ID                | Bootstrap                     |
| ----------------- | ------------------------ | ----------------------------- |
| Label 80×30       | `label_80x30`            | Fixed kecil, no pagination    |
| Struk roll        | `struk_80_auto`          | `auto_height`, band items     |
| A4 portrait       | `a4_portrait_table`      | Single table + pagination     |
| A4 landscape form | `form_a4_landscape_band` | Band + nested suppliers table |

File JSON: `mcp/recipes/*.json`. Setelah user memoles layout di designer, **`read_template(layoutId)`** dari library adalah sumber emas.

`validate_layout` mengembalikan `profile` (`label` | `struk` | `a4` | `custom`) dan **warnings** spesifik profil (overflow label, struk tanpa auto_height, A4 tanpa pagination, dll.).

## Docker

```bash
cd gdi-canvas-react
docker compose -f docker-compose.mcp.yml up --build -d
```

Mount: direktori `gdi-canvas-react` → `/app/repo` (bukan monorepo parent).

## Dev lokal

```bash
cd gdi-canvas-react/mcp
MCP_HTTP_TOKEN=dev-mcp-token-change-me pnpm start
```

## Cursor — `.cursor/mcp.json`

```json
{
  "mcpServers": {
    "print-layout-designer": {
      "url": "http://localhost:8787/mcp",
      "headers": {
        "Authorization": "Bearer dev-mcp-token-change-me",
        "X-Channel": "paste-uuid-dari-designer"
      }
    }
  }
}
```

Token = `MCP_HTTP_TOKEN` di `.env` (compose) atau env shell saat `pnpm start`.

## Layout library sync (designer → MCP)

Designer `POST` ke `http://<mcp-host>:8787/agent/channels/{channelId}/layout-library` dengan Bearer `MCP_LAYOUT_SYNC_TOKEN` (default = `MCP_HTTP_TOKEN`). Set di `.env`:

- `VITE_MCP_SYNC_URL` — base MCP (kosong = Vite menulis langsung ke `public/agent/channels/{channelId}/layout-library.json`)
- `VITE_MCP_SYNC_TOKEN` — sama dengan sync token server
- `MCP_CORS_ORIGINS` — tambahan origin (mis. `http://192.168.x.x:5173`)

Route lama `POST /agent/layout-library` → **410** (gunakan path per channel).

## Tools

| Tool                       | Fungsi                                                           |
| -------------------------- | ---------------------------------------------------------------- |
| `get_layout_spec`          | Skema, profil kertas, workflow                                   |
| `get_layout_recipe`        | Katalog atau JSON bootstrap per `recipeId`                       |
| `list_reference_templates` | Daftar layout tersimpan per channel (**X-Channel**)              |
| `read_template`            | Baca template by `layoutId` (**X-Channel**)                      |
| `push_canvas_draft`        | Terbitkan layout ke canvas designer (**X-Channel**)              |
| `validate_layout`          | Validasi inline `template` atau `layoutId`; `profile` + warnings |

## Smoke

```bash
curl -s -o /dev/null -w "%{http_code}" -H "Authorization: Bearer dev-mcp-token-change-me" http://localhost:8787/mcp
```

```bash
cd gdi-canvas-react/mcp && pnpm test
```
