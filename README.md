<div align="center">

<img src="public/screenshots/01_hero_large_graph.png" alt="NeuroGraph — 3D Knowledge Graph Visualizer" width="100%"/>

# NeuroGraph

### 3D Knowledge Graph Visualizer · Powered by WebGL & NLP

[![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript)](https://typescriptlang.org)
[![Three.js](https://img.shields.io/badge/Three.js-WebGL-black?logo=three.js)](https://threejs.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-emerald.svg)](LICENSE)

**NeuroGraph** là một ứng dụng web trực quan hóa đồ thị tri thức (Knowledge Graph) 3D tương tác, sử dụng WebGL và Force-Directed simulation. Hỗ trợ cả **dữ liệu có cấu trúc** (CSV/JSON/TXT triplets) lẫn **văn bản thô** — tự động xây dựng đồ thị tri thức bằng NLP pipeline với trực quan hóa real-time trên không gian 3D.

[🚀 Demo](#demo) · [📖 Hướng dẫn](#hướng-dẫn-sử-dụng) · [⚙️ Cài đặt](#cài-đặt) · [🧠 NLP Engine](#nlp-engine)

</div>

---

## ✨ Tính năng nổi bật

### 🌐 3D Interactive Graph
- Trực quan hóa đồ thị tri thức trong không gian 3D với physics simulation (Force-Directed)
- Xoay, zoom, pan tự do bằng chuột
- Particles di chuyển trên các cạnh biểu diễn luồng quan hệ
- Node size tỷ lệ thuận với tầm quan trọng (TF-IDF weight)
- Click node → xem chi tiết: ID, type, connections, relation types

### 🧠 Auto-Build từ Văn bản thô (NLP Pipeline)
- **Auto-detect**: tự nhận biết ZIP chứa raw text hay structured graph data
- Khi là raw text → tự động chạy NLP pipeline xây dựng Knowledge Graph
- **Real-time 3D**: nodes và edges xuất hiện dần trên canvas trong khi hệ thống đang phân tích
- **Terminal log**: xem từng entity được phát hiện theo thời gian thực

### 📦 Đa định dạng Input

| Định dạng | Mô tả |
|-----------|-------|
| `CSV` | `source, target, relation` — edge list có cấu trúc |
| `JSON` | `{ nodes: [], links: [] }` hoặc RDF triplet list |
| `TXT/TSV` | `head \t relation \t tail` — triplet text |
| `TXT/MD/HTML` | **Raw text** → NLP auto-build mode |

### 🔍 Search & Explore
- Tìm kiếm node theo label, lọc theo entity type
- Click node để highlight và xem connections

### 🎨 Premium Dark UI
- Dark theme với glassmorphism effects
- Framer Motion animations & micro-interactions
- `Outfit` typography từ Google Fonts
- Sidebar slide-in/out mượt mà
- Kinetic marquee footer

---

## 📸 Screenshots

### Demo Dataset — AI/ML Knowledge Graph (28 nodes · 24 edges)

<img src="public/screenshots/06_demo_graph_clean.png" alt="Demo Graph — AI/ML Knowledge Graph" width="100%"/>

*Graph demo mặc định với đồ thị tri thức về Machine Learning, Neural Networks, NLP*

---

### Upload Panel — Drag & Drop Dataset

<img src="public/screenshots/03_demo_graph_upload.png" alt="Upload Panel" width="100%"/>

*Sidebar upload hỗ trợ kéo thả ZIP file. Auto-detect format: structured graph hay raw text.*

---

### Search Panel — Tìm kiếm trong 2,221 Nodes

<img src="public/screenshots/02_search_panel.png" alt="Search Panel với 2221 nodes" width="100%"/>

*Search panel hiển thị toàn bộ entities với filter theo type: Person, Concept, Acronym, Location, Organization, Technical*

---

### Galaxy View — 2,221 Nodes · 1,649 Edges

<img src="public/screenshots/04_built_graph_2221_nodes.png" alt="Large Knowledge Graph" width="100%"/>

*Sau khi NLP pipeline xử lý corpus văn bản — đồ thị phát triển thành galaxy với hàng nghìn entities*

---

### Node Info Panel — Chi tiết Entity

<img src="public/screenshots/01_hero_large_graph.png" alt="Node Info Panel" width="100%"/>

*Click bất kỳ node nào để xem: tên, loại entity, weight, danh sách connections và relation types*

---

### Settings Panel

<img src="public/screenshots/05_settings_panel.png" alt="Settings Panel" width="100%"/>

*Controls: Node Size Scale, Link Opacity, Particle Speed và hướng dẫn điều hướng 3D*

---

## 🧠 NLP Engine

Khi bạn upload một ZIP chứa văn bản thô (`.txt`, `.md`, `.html`...), NeuroGraph tự động:

```
📂 ZIP Upload
     │
     ├─ Detect: Structured data? (CSV source/target, JSON nodes/links)
     │       └─ YES → Parse trực tiếp
     │
     └─ NO: Raw text → NLP Build Mode
             │
             ├─ 1. TF-IDF: Tính tần suất thuật ngữ (lọc noise)
             │
             ├─ 2. Entity Extraction per sentence:
             │       ├─ Multi-word capitalized phrases → Named Entities
             │       ├─ ACRONYMS (BERT, GPT, NLP, CNN...)
             │       ├─ Quoted terms ("knowledge graph")
             │       └─ Regex patterns theo entity type
             │
             ├─ 3. Relation Extraction:
             │       ├─ Verb patterns: "X uses Y", "X is-a Y"...
             │       └─ Co-occurrence trong cùng câu
             │
             ├─ 4. Prune: Xóa isolated nodes (degree = 0)
             │
             └─ 5. Community Clustering → màu sắc theo cluster
```

### Entity Types được nhận diện

| Type | Màu | Pattern phát hiện |
|------|-----|-------------------|
| `Person` | 🔵 Xanh dương | `"Firstname Lastname"` pattern |
| `Organization` | 🟢 Xanh lá | Suffix: University, Corp, Lab, Institute... |
| `Location` | 🟡 Vàng | City, Country, Region, Mountain... |
| `Acronym` | 🔵 Cyan | `ALL_CAPS` 2–8 ký tự |
| `Technical` | 🟣 Tím | camelCase, version numbers |
| `Concept` | 🩷 Hồng | Các khái niệm chung |

### Relation Types

| Relation | Pattern phát hiện |
|----------|------------------|
| `is-a` | "X is/are/was Y" |
| `contains` | "X contains/includes/comprises Y" |
| `uses` | "X uses/utilizes/employs Y" |
| `part-of` | "X part of/subset of Y" |
| `created-by` | "X created by/developed by Y" |
| `has` | "X has/have Y" |
| `co-occurs` | Xuất hiện cùng câu (default) |

---

## ⚙️ Cài đặt

### Yêu cầu
- Node.js 18+
- npm / yarn / pnpm

### Clone & Run

```bash
# Clone repository
git clone https://github.com/yourusername/neurograph.git
cd neurograph

# Cài dependencies
npm install

# Chạy development server
npm run dev
```

Mở trình duyệt: **http://localhost:3000**

### Build Production

```bash
npm run build
npm start
```

---

## 📁 Cấu trúc dự án

```
src/
├── app/
│   ├── layout.tsx              # Root layout, Google Fonts, metadata
│   ├── page.tsx                # Entry point → AppShell
│   └── globals.css             # Design system, CSS variables
│
├── components/
│   ├── AppShell.tsx            # Main layout: routing, state, streaming
│   ├── Graph3D.tsx             # WebGL 3D graph (3d-force-graph UMD)
│   ├── Navbar.tsx              # Top navigation bar
│   ├── UploadPanel.tsx         # Drag & drop upload panel
│   ├── SearchPanel.tsx         # Node search & filter
│   ├── NodeInfoPanel.tsx       # Node detail sidebar
│   └── BuildProgressPanel.tsx  # Real-time NLP build terminal
│
└── lib/
    ├── types.ts                # TypeScript interfaces & BuildProgress type
    ├── parser.ts               # ZIP parser: CSV/JSON/TXT/raw text extractor
    └── nlp.ts                  # NLP engine: entity & relation extraction

public/
├── 3d-force-graph.min.js       # UMD bundle (bypasses Turbopack ESM issues)
└── screenshots/                # Product screenshots
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript 5 |
| 3D Engine | [3d-force-graph](https://github.com/vasturiano/3d-force-graph) + Three.js |
| Animation | Framer Motion |
| Icons | Phosphor Icons |
| Styling | Tailwind CSS v4 + Vanilla CSS |
| ZIP parsing | JSZip |
| CSV parsing | PapaParse |
| NLP | Custom client-side engine (no backend required) |

---

## 🎮 Hướng dẫn sử dụng

### Điều hướng 3D Graph

| Thao tác | Hành động |
|----------|-----------|
| Kéo chuột trái | Xoay graph |
| Chuột phải + kéo | Pan (di chuyển ngang) |
| Scroll / Middle-click | Zoom in/out |
| Click node | Xem thông tin chi tiết |

### Upload Dataset có cấu trúc

1. Click icon **☁ Upload** trên navbar
2. Kéo thả file `.zip` vào dropzone, hoặc click để chọn file
3. ZIP có thể chứa:
   - `edges.csv` với cột `source, target, relation`
   - `graph.json` với `{ nodes: [], links: [] }`
   - `triplets.txt` với format `head \t relation \t tail`

### Auto-build từ Raw Text

1. Upload ZIP chứa các file `.txt`, `.md`, `.html`
2. Hệ thống tự detect và chuyển sang NLP Build Mode
3. Quan sát real-time:
   - **Canvas 3D**: nodes xuất hiện dần khi entities được phát hiện
   - **Build Panel**: entity log streaming + progress bar
4. Khi hoàn thành: explore graph, click nodes để xem connections

### Tạo file test ZIP

```bash
# macOS / Linux
zip my_corpus.zip article1.txt article2.txt notes.md

# Windows PowerShell
Compress-Archive -Path .\docs\*.txt -DestinationPath my_corpus.zip
```

> **Tip**: Text tiếng Anh với nhiều danh từ riêng, tên tổ chức, thuật ngữ kỹ thuật sẽ cho kết quả tốt nhất.

---

## 📊 Performance

| Kích thước corpus | Entities | Relations | Thời gian build |
|-------------------|----------|-----------|-----------------|
| 2 files · ~2 KB | ~50 | ~80 | < 1s |
| 5 files · ~10 KB | ~200 | ~400 | ~2s |
| 10 files · ~50 KB | ~800 | ~1,200 | ~5s |
| 20+ files · ~200 KB | ~2,000+ | ~1,500+ | ~15s |

> Graph rendering giới hạn ở **2,000 nodes / 5,000 edges** để đảm bảo WebGL performance ổn định.

---

## 🔧 Các vấn đề kỹ thuật đã giải quyết

### 1. Turbopack ESM/UMD Conflict
`3d-force-graph` publish dạng UMD nhưng Turbopack wrap nó thành CommonJS module, phá vỡ `window.ForceGraph3D`. **Giải pháp**: load file `.min.js` từ `/public` bằng `<script>` tag với eval-sandbox fallback để bypass module wrapping.

### 2. React Maximum Update Depth
NLP emit progress 100+ lần/giây gây React render loop. **Giải pháp**: dùng `requestAnimationFrame` throttle + `Promise.resolve().then()` (micro-task queue) để tách `setState` khỏi render cycle.

### 3. SSR với WebGL
Three.js và 3d-force-graph yêu cầu `window` object không có trong SSR. **Giải pháp**: `next/dynamic` với `{ ssr: false }` cho `Graph3D` component.

### 4. Graph Position Preservation
Khi thêm nodes mới trong lúc build, các nodes cũ không bị jump position. **Giải pháp**: `3d-force-graph` tự preserve positions theo node ID khi gọi `.graphData()` incremental.

---

## 🗺️ Roadmap

- [ ] **Backend NLP**: Tích hợp FastAPI + spaCy/transformers cho accuracy cao hơn
- [ ] **Graph Persistence**: Lưu graph vào `localStorage` / `IndexedDB`
- [ ] **Export**: Xuất graph ra JSON / CSV / PNG / SVG
- [ ] **Semantic Search**: Tìm kiếm bằng vector embedding
- [ ] **Graph Analytics**: PageRank, betweenness centrality, clustering coefficient
- [ ] **Multi-language NLP**: Hỗ trợ tiếng Việt và các ngôn ngữ khác
- [ ] **Collaborative Mode**: Real-time multi-user annotation

---

## 📄 License

MIT © 2026 NeuroGraph

---

<div align="center">

Built with ❤️ · Next.js · Three.js · Framer Motion · TypeScript

*"Knowledge is a network, not a list."*

</div>
