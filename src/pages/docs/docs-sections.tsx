import React from 'react';
import { Callout, CodeBlock, DocsFigure, DocsProse, type DocsSection } from './docs-ui';

const DESIGNER_UI_SCREENSHOT = `${import.meta.env.BASE_URL}docs/designer-antarmuka.png`;

const MCP_CURSOR_JSON = `{
  "mcpServers": {
    "print-layout-designer": {
      "url": "http://localhost:8787/mcp",
      "headers": {
        "Authorization": "Bearer dev-mcp-token-change-me",
        "X-Channel": "paste-uuid-dari-designer-status-bar"
      }
    }
  }
}`;

const PROMPT_LABEL_80X30 = `Buat label kain 80×30 mm di Print Layout Designer:
1. get_layout_spec + get_layout_recipe (recipeId: label_80x30) atau read_template jika ada layout emas di library.
2. Sesuaikan elemen (teks, barcode) — mm, id unik; tanpa pagination/printRegion.
3. validate_layout sampai ok: true (perhatikan profile: label).
4. push_canvas_draft agar layout muncul di browser (poll per channel di /agent/channels/{channelId}/canvas-draft.json).
Saya akan review di canvas lalu minta perbaikan jika perlu.`;

const PROMPT_FORMULIR_A4 = `Rancang formulir pengadaan barang A4 landscape:
1. list_reference_templates → read_template jika ada formulir mirip; else get_layout_recipe recipeId: form_a4_landscape_band.
2. Sesuaikan header, band items[], tabel suppliers nested; pagination.tableElementId = band flow.
3. validate_layout (profile a4); set printRegion pageHeader/flow/lastPageOnly/pageFooter sesuai kebutuhan.
4. push_canvas_draft ke designer.
Pastikan paginasi cocok untuk cetak multi-halaman (lihat README_API_CONTRACT di go-gdi-printer).`;

const PROMPT_STRUK_AUTOHEIGHT = `Buat template struk kasir lebar 80 mm dengan auto-height:
1. get_layout_recipe recipeId: struk_80_auto (atau read_template referensi struk).
2. auto_height + auto_cut; band baris item; tanpa pagination A4.
3. validate_layout (profile struk) lalu push_canvas_draft.
Panjang kertas harus mengikuti isi (tidak fixed height).`;

const PROMPT_ITERASI = `Layout agent sudah ada di canvas Print Layout Designer. Perbaiki tanpa push ulang dulu:
- Tambahkan logo/gambar di kiri header.
- Geser tabel detail 2 mm ke bawah; snap 0,5 mm.
- Setelah saya approve di UI, baru push_canvas_draft versi terbaru atau saya export JSON manual.`;

const PROMPT_FINALISASI = `Layout di canvas sudah disetujui user. Finalisasi untuk backend GDI:
1. Saya export JSON dari menu File di designer (atau anda validate_layout pada template inline).
2. validate_layout sekali lagi sampai ok: true.
3. Beri nama file konsisten saat export; jangan timpa template produksi lain tanpa konfirmasi.
MCP tidak menulis ke folder print service — hanya authoring di canvas.`;

export const DOCS_SECTIONS: DocsSection[] = [
  {
    id: 'pengenalan',
    title: 'Pengenalan',
    body: (
      <DocsProse>
        <p>
          <strong>Knitto Print Layout Designer</strong> adalah editor visual untuk merancang dokumen cetak (struk, formulir, label) dalam satuan
          milimeter. Hasilnya berupa JSON <strong>LabelTemplate</strong> yang kompatibel dengan layanan cetak GDI di backend{' '}
          <code>go-gdi-print-service</code>.
        </p>
        <ul>
          <li>
            Buka designer: <strong>/print-layout-designer</strong> atau <strong>/</strong>
          </li>
          <li>Perubahan disimpan otomatis ke perpustakaan layout di browser (localStorage)</li>
          <li>
            Panduan MCP dan prompt agent ada di halaman ini; detail teknis server ada di folder <code>mcp/</code> repo
          </li>
        </ul>
      </DocsProse>
    ),
  },
  {
    id: 'antarmuka',
    title: 'Antarmuka',
    body: (
      <DocsProse>
        <DocsFigure
          src={DESIGNER_UI_SCREENSHOT}
          alt="Tampilan utama Print Layout Designer: toolbar, kanvas, toolbox, layer, dan panel properti"
          caption="Tampilan desktop: toolbar ganda di atas, toolbox (kiri), kanvas tengah, layer & properti (kanan), status bar di bawah."
        />
        <ul>
          <li>
            <strong>Toolbar atas</strong> — logo KNITTO, undo/redo, nama dokumen, indikator Print Tray, Preview 1:1, Preview GDI (jika Tray online),
            toggle tema
          </li>
          <li>
            <strong>Toolbar bawah</strong> — preset PAPER/SIZE, daftar layout tersimpan (SAVED), Layout baru, menu File, Kosongkan, Export JSON,
            Auto-height, Snap 0,5 mm
          </li>
          <li>
            <strong>Toolbox kiri</strong> — tambah elemen (drag ke kanvas)
          </li>
          <li>
            <strong>Panel layer</strong> — urutan tumpukan, visibilitas (layar lebar)
          </li>
          <li>
            <strong>Panel properti kanan</strong> — ukuran, posisi, gaya, dan opsi dokumen untuk pilihan aktif
          </li>
          <li>
            <strong>Status bar</strong> — zoom (scroll wheel di kanvas), info dokumen, notifikasi layout agent dari MCP
          </li>
        </ul>
      </DocsProse>
    ),
  },
  {
    id: 'kanvas-elemen',
    title: 'Kanvas & elemen',
    body: (
      <DocsProse>
        <p>
          Semua koordinat dan ukuran memakai <strong>milimeter (mm)</strong>.
        </p>
        <ul>
          <li>
            <strong>Teks</strong> — font, alignment, token <code>{'{{field}}'}</code>
          </li>
          <li>
            <strong>Barcode</strong> — tipe dan nilai (statis atau token)
          </li>
          <li>
            <strong>Garis</strong> — panjang dan ketebalan
          </li>
          <li>
            <strong>Gambar</strong> — URL atau data embed
          </li>
          <li>
            <strong>Shape</strong> — persegi, lingkaran, dll.
          </li>
          <li>
            <strong>Tabel</strong> — kolom/barisi dinamis
          </li>
          <li>
            <strong>Band</strong> — blok data berulang (mis. item struk)
          </li>
        </ul>
        <p>Seret elemen dari toolbox ke kanvas; pilih dan geser di kanvas. Multi-select dengan Shift atau area selection.</p>
      </DocsProse>
    ),
  },
  {
    id: 'dokumen',
    title: 'Dokumen',
    body: (
      <DocsProse>
        <ul>
          <li>
            <strong>Preset PAPER</strong> — ukuran umum (label, A4, struk); atau edit SIZE manual (lebar × tinggi mm)
          </li>
          <li>
            <strong>Auto-height + auto-cut</strong> — tinggi kertas mengikuti elemen terbawah; cocok struk panjang variabel
          </li>
          <li>
            <strong>Padding kertas</strong> — margin isi di panel properti dokumen
          </li>
          <li>
            <strong>Paginasi</strong> — header/footer halaman, halaman pertama/terakhir
          </li>
          <li>
            <strong>Print region</strong> — area cetak per zona (panel properti dokumen)
          </li>
        </ul>
      </DocsProse>
    ),
  },
  {
    id: 'mengedit',
    title: 'Mengedit',
    body: (
      <DocsProse>
        <ul>
          <li>Undo / redo (Ctrl+Z / Ctrl+Y)</li>
          <li>
            Snap grid <strong>0,5 mm</strong> saat geser atau resize
          </li>
          <li>Kunci elemen agar tidak terpilih/digeser tidak sengaja</li>
          <li>Panel layer untuk urutan z-index</li>
          <li>Klik kanan — context menu (salin, hapus, align, dll.)</li>
        </ul>
      </DocsProse>
    ),
  },
  {
    id: 'layout-tersimpan',
    title: 'Layout tersimpan (SAVED)',
    body: (
      <DocsProse>
        <p>
          Perpustakaan <code>knitto_saved_layouts</code> menyimpan banyak dokumen. Satu layout <strong>aktif</strong> ditampilkan di kanvas.
        </p>
        <ul>
          <li>
            <strong>Layout baru</strong> — buat entri kosong; layout yang sedang diedit tetap tersimpan di daftar
          </li>
          <li>Buka / hapus layout dari dropdown SAVED</li>
          <li>Impor JSON ke daftar (tanpa mengganti file export tunggal)</li>
          <li>
            <strong>Kosongkan</strong> — hanya mengosongkan elemen layout <em>aktif</em>, bukan menghapus entri dari daftar
          </li>
        </ul>
        <Callout variant="info" title="MCP push_canvas_draft">
          Saat agent memanggil <code>push_canvas_draft</code>, layout yang sedang Anda edit <strong>tidak ditimpa</strong>: disimpan ke daftar, lalu
          draft agent dibuka sebagai layout baru. Status bar menampilkan &quot;Layout agent diterapkan&quot; bila poll berhasil (~2 detik).
        </Callout>
      </DocsProse>
    ),
  },
  {
    id: 'file',
    title: 'File',
    body: (
      <DocsProse>
        <ul>
          <li>
            <strong>Buka JSON</strong> (menu File) — mengganti isi <strong>layout aktif</strong>
          </li>
          <li>
            <strong>Export JSON</strong> — dialog nama file; unduh template untuk backend atau version control
          </li>
        </ul>
      </DocsProse>
    ),
  },
  {
    id: 'data-preview',
    title: 'Data & preview',
    body: (
      <DocsProse>
        <ul>
          <li>
            Token merge <code>{'{{nama_field}}'}</code> di teks/barcode — diisi saat cetak dari data JSON
          </li>
          <li>
            <strong>Preview 1:1</strong> — pratinjau ukuran nyata multi-halaman dengan data dummy
          </li>
          <li>Data dummy dihasilkan otomatis untuk field umum; sesuaikan di panel data jika ada</li>
        </ul>
      </DocsProse>
    ),
  },
  {
    id: 'print-tray',
    title: 'Print Tray',
    body: (
      <DocsProse>
        <p>
          Indikator <strong>Tray :8367</strong> (hijau = online) berarti aplikasi desktop <strong>GO Knitto Print Tray</strong> berjalan di PC yang
          sama.
        </p>
        <ul>
          <li>
            <strong>Preview GDI</strong> — render via Tray, pilih printer, <strong>Cetak tes</strong> di footer modal
          </li>
          <li>
            Payload: <code>template_json</code> inline + data dummy; tidak perlu upload Synology untuk uji lokal
          </li>
          <li>Jika Tray offline, install/jalankan Tray lalu klik indikator untuk refresh</li>
        </ul>
        <Callout variant="warning" title="Hanya localhost">
          Print Tray tidak bisa dipanggil dari browser di mesin lain; designer dan Tray harus satu PC (atau mock API untuk dev).
        </Callout>
      </DocsProse>
    ),
  },
  {
    id: 'mcp',
    title: 'Menghubungkan MCP',
    body: (
      <DocsProse>
        <p>MCP Streamable HTTP memungkinkan Cursor (atau agent lain) membaca spesifikasi, memvalidasi, dan mendorong draft ke kanvas.</p>

        <h3>Docker</h3>
        <CodeBlock language="bash" code={`cd gdi-canvas-react\ndocker compose -f docker-compose.mcp.yml up --build -d`} />

        <h3>Dev lokal</h3>
        <CodeBlock language="bash" code={`cd gdi-canvas-react/mcp\nMCP_HTTP_TOKEN=dev-mcp-token-change-me pnpm start`} />

        <h3>Channel MCP (wajib)</h3>
        <p>
          Di designer, klik <strong>MCP channel</strong> di status bar → salin UUID ke header <code>X-Channel</code>. Tanpa header yang sama,{' '}
          <code>push_canvas_draft</code> / <code>list_reference_templates</code> gagal.
        </p>

        <h3>Cursor — .cursor/mcp.json (root repo)</h3>
        <p>
          Token Bearer harus sama dengan <code>MCP_HTTP_TOKEN</code> di <code>.env</code> (Docker) atau env saat <code>pnpm start</code>.
        </p>
        <CodeBlock language="json" code={MCP_CURSOR_JSON} />

        <h3>Smoke test</h3>
        <CodeBlock
          language="bash"
          code={`curl -s -o /dev/null -w "%{http_code}" \\\n  -H "Authorization: Bearer dev-mcp-token-change-me" \\\n  http://localhost:8787/mcp`}
        />
        <p>
          Bearer salah → HTTP <strong>401</strong>.
        </p>

        <h3>Tools MCP</h3>
        <table>
          <thead>
            <tr>
              <th>Tool</th>
              <th>Fungsi</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <code>get_layout_spec</code>
              </td>
              <td>Ringkasan skema, profil kertas (label/struk/A4), & elemen</td>
            </tr>
            <tr>
              <td>
                <code>get_layout_recipe</code>
              </td>
              <td>Katalog recipe bootstrap atau JSON acuan per recipeId</td>
            </tr>
            <tr>
              <td>
                <code>list_reference_templates</code>
              </td>
              <td>Daftar layout tersimpan per channel (mirror layout-library.json)</td>
            </tr>
            <tr>
              <td>
                <code>read_template</code>
              </td>
              <td>Baca template by layoutId</td>
            </tr>
            <tr>
              <td>
                <code>validate_layout</code>
              </td>
              <td>Validasi JSON; perbaiki sampai ok: true</td>
            </tr>
            <tr>
              <td>
                <code>push_canvas_draft</code>
              </td>
              <td>Tulis canvas-draft per channel → designer poll</td>
            </tr>
          </tbody>
        </table>

        <h3>Profil layout</h3>
        <ul>
          <li>
            <strong>Label</strong> — fixed kecil (80×30 mm); teks + barcode; tanpa pagination
          </li>
          <li>
            <strong>Struk</strong> — lebar 80 mm, <code>auto_height</code>; stack vertikal / band item
          </li>
          <li>
            <strong>A4</strong> — portrait/landscape; <code>pagination</code> + <code>printRegion</code> untuk formulir multi-halaman
          </li>
        </ul>

        <h3>Alur agent</h3>
        <ol>
          <li>
            Set <code>X-Channel</code> di mcp.json; buka designer sekali agar library tersinkron per channel
          </li>
          <li>
            <code>get_layout_spec</code> atau resource layout://spec
          </li>
          <li>
            <code>list_reference_templates</code> → <code>read_template(layoutId)</code> jika ada layout emas
          </li>
          <li>
            Jika tidak: <code>get_layout_recipe</code> (mis. <code>label_80x30</code>, <code>form_a4_landscape_band</code>)
          </li>
          <li>
            <code>validate_layout</code> → sesuaikan elements; perhatikan <code>profile</code> dan warnings
          </li>
          <li>
            <code>push_canvas_draft</code> — authoring di browser; user Preview GDI
          </li>
        </ol>

        <Callout variant="info" title="Docker designer">
          Mount <code>public/agent</code> agar nginx menyajikan <code>/agent/channels/…</code> terbaru; designer di :3000 (atau Vite :5173) harus bisa
          fetch path tersebut.
        </Callout>
      </DocsProse>
    ),
  },
  {
    id: 'contoh-prompt',
    title: 'Contoh prompt Cursor',
    body: (
      <DocsProse>
        <p>
          Salin blok di bawah ke chat Cursor setelah MCP terhubung. Tombol <strong>Salin</strong> menyalin seluruh teks prompt.
        </p>

        <h3>Label kain 80×30 mm</h3>
        <CodeBlock code={PROMPT_LABEL_80X30} />

        <h3>Formulir A4 landscape</h3>
        <CodeBlock code={PROMPT_FORMULIR_A4} />

        <h3>Struk auto-height 80 mm</h3>
        <CodeBlock code={PROMPT_STRUK_AUTOHEIGHT} />

        <h3>Iterasi setelah draft pertama</h3>
        <CodeBlock code={PROMPT_ITERASI} />

        <h3>Finalisasi ke folder produksi</h3>
        <CodeBlock code={PROMPT_FINALISASI} />
      </DocsProse>
    ),
  },
];
