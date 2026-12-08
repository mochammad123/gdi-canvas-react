export const LAYOUT_SPEC_TEXT = `# Print layout spec (LabelTemplate)

All positions and sizes are in **millimeters (mm)** unless noted (fontSize is **px**).
Coordinates: origin top-left.

## Document
- \`name\`, \`width_mm\`, \`height_mm\`
- Optional: \`paper_size\`, \`orientation\`, \`auto_height\`, \`auto_cut\`, \`paper_padding_mm\`, \`pagination\`, \`sample_data\`

## Layout profiles (choose one)

| Profile | Preset | Typical size | auto_height | pagination / printRegion |
|---------|--------|--------------|-------------|---------------------------|
| **label** | Label 80×30 | 80×30 mm | false | **Do not use** |
| **struk** | Struk 80×Auto | 80 mm wide | **true** | **Do not use** |
| **a4** | A4 portrait/landscape | 210×297 or 297×210 | false | **Required** for multi-page forms |

Custom \`width_mm\`/\`height_mm\` without \`paper_size\`: validator picks nearest profile.

### Label checklist
- Match fixed preset; ~2 mm margins; barcode with explicit \`width\`/\`height\` mm
- Font 9–12 px typical; single page; split label / colon / value into separate text elements with \`width\`/\`height\`

### Struk checklist
- \`auto_height: true\`, width 80 mm; vertical stack; \`auto_cut\` for roll if needed
- Band + \`dataKey\` for item lines; no A4 pagination

### A4 checklist
- \`paper_size: "A4"\`, \`orientation\`, canonical dimensions
- \`pagination: { enabled: true, tableElementId, repeatTableHeader }\` — \`tableElementId\` may be a **table** or **band** (flow)
- \`printRegion\` on elements: \`pageHeader\` / \`flow\` / \`lastPageOnly\` / \`pageFooter\` / \`firstPageOnly\` — see **go-gdi-printer/README_API_CONTRACT.md** for engine semantics
- Master-detail pattern: **one band** + **one nested table** per band; column widths Σ ≈ content width (~190 mm portrait, ~277 mm landscape with 10 mm margins)

## Element types
| type | notes |
|------|--------|
| text | \`text\`, \`fontSize\` (px), \`bold\`, \`align\`, optional \`width\`/\`height\` area |
| barcode | \`text\` payload, \`width\`/\`height\` mm, \`dot_width\` |
| line | \`width\` mm, \`dashed\` |
| image | \`src\` (path, URL, base64, or \`{{token}}\`) |
| table | \`columns[]\` with \`key\`, \`title\`, \`width\` mm; optional \`dataKey\` |
| band | repeating area: \`dataKey\`, \`height\`, children use \`bandId\` |
| shape | \`shape\` rect or circle |

## Merge tokens
Use \`{{field}}\` in text/src. Page tokens: \`{{page}}\`, \`{{page_count}}\`, etc.
Align \`sample_data\` with tokens: root keys for page-level fields; keys inside \`sample_data[dataKey][]\` for band rows; nested \`sample_data[bandKey][].nestedKey[]\` for tables inside bands.

## Workflow (agent)
1. User opens Print Layout Designer once (sync \`layout-library.json\`).
2. \`get_layout_spec\` or resource \`layout://spec\`
3. \`list_reference_templates\` → if a polished \`layoutId\` matches, \`read_template\`
4. Else \`get_layout_recipe\` (catalog or \`recipeId\`) for bootstrap JSON
5. Edit elements (mm, unique ids) → \`validate_layout\` until \`ok: true\`; fix errors, heed profile warnings
6. \`push_canvas_draft\` → designer polls \`/agent/canvas-draft.json\`
7. User polish + Preview GDI; golden layouts stay in library via \`read_template(layoutId)\`
`;
