# Agent runtime files (`public/agent/`)

| Path                                       | Arah           | Keterangan                                                                            |
| ------------------------------------------ | -------------- | ------------------------------------------------------------------------------------- |
| `channels/{channelId}/canvas-draft.json`   | MCP → designer | Ditulis **`push_canvas_draft`**; designer mem-poll per channel.                       |
| `channels/{channelId}/layout-library.json` | designer → MCP | Mirror **knitto_saved_layouts**; dibaca `list_reference_templates` / `read_template`. |

`channelId` = UUID dari Print Layout Designer (status bar → **MCP channel**). Samakan dengan header **`X-Channel`** di `.cursor/mcp.json`.

File runtime — tidak perlu di-commit (lihat `.gitignore`). Path global `canvas-draft.json` / `layout-library.json` sudah tidak dipakai.
