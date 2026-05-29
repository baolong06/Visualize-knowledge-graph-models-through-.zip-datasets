# NeuroGraph — 3D Knowledge Graph Visualizer

![NeuroGraph Hero](public/screenshots/01_hero_large_graph.png)

[![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript)](https://typescriptlang.org)
[![Three.js](https://img.shields.io/badge/Three.js-WebGL-black?logo=three.js)](https://threejs.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

**NeuroGraph** là ứng dụng web trực quan hóa **Đồ thị Tri thức 3D** tương tác, sử dụng WebGL + Force-Directed simulation. Hỗ trợ dữ liệu có cấu trúc (CSV/JSON/TXT) lẫn **văn bản thô** — tự động xây dựng Knowledge Graph bằng NLP pipeline với trực quan hóa **real-time** trên không gian 3D.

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
- **Real-time 3D**: nodes xuất hiện dần trên canvas trong khi hệ thống phân tích
- **Terminal log**: xem từng entity được phát hiện theo thời gian thực

### 📦 Đa định dạng Input

| Định dạng | Mô tả |
|-----------|-------|
| `CSV` | `source, target, relation` — edge list có cấu trúc |
| `JSON` | `{ nodes: [], links: [] }` hoặc RDF triplet list |
| `TXT/TSV` | `head \t relation \t tail` — triplet text |
| `DAT` | Tab/space-separated triplets — FB15k, WN18RR, Freebase... |
| `TXT/MD/HTML` | **Raw text** → NLP auto-build mode |

---

## 📸 Screenshots

### Demo Dataset — AI/ML Knowledge Graph

![Demo Graph](public/screenshots/06_demo_graph_clean.png)

*Graph demo mặc định — đồ thị tri thức về Machine Learning, Neural Networks, NLP*

---

### Upload Panel — Drag & Drop Dataset

![Upload Panel](public/screenshots/03_demo_graph_upload.png)

*Sidebar upload hỗ trợ kéo thả ZIP file. Auto-detect format: structured graph hay raw text.*

---

### Search Panel — Tìm kiếm trong 2,221 Nodes

![Search Panel](public/screenshots/02_search_panel.png)

*Search panel với filter theo entity type: Person, Concept, Acronym, Location, Organization, Technical*

---

### Galaxy View — 2,221 Nodes · 1,649 Edges

![Large Knowledge Graph](public/screenshots/04_built_graph_2221_nodes.png)

*Sau khi NLP pipeline xử lý corpus văn bản — đồ thị phát triển thành galaxy với hàng nghìn entities*

---

### Node Info Panel — Chi tiết Entity

![Node Info Panel](public/screenshots/01_hero_large_graph.png)

*Click bất kỳ node nào để xem: tên, loại entity, weight, danh sách connections và relation types*

---

### Settings Panel

![Settings Panel](public/screenshots/05_settings_panel.png)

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
             ├─ 2. Entity Extraction per sentence
             │       ├─ Multi-word capitalized phrases
             │       ├─ ACRONYMS (BERT, GPT, NLP, CNN...)
             │       ├─ Quoted terms
             │       └─ Regex patterns theo entity type
             ├─ 3. Relation Extraction
             │       ├─ Verb patterns: "X uses Y", "X is-a Y"...
             │       └─ Co-occurrence trong cùng câu
             ├─ 4. Prune: Xóa isolated nodes
             └─ 5. Community Clustering → màu sắc theo cluster
```

### Entity Types

| Type | Màu | Pattern |
|------|-----|---------|
| `Person` | 🔵 Xanh dương | `"Firstname Lastname"` |
| `Organization` | 🟢 Xanh lá | University, Corp, Lab... |
| `Location` | 🟡 Vàng | City, Country, Region... |
| `Acronym` | 🔵 Cyan | `ALL_CAPS` 2–8 ký tự |
| `Technical` | 🟣 Tím | camelCase, version numbers |
| `Concept` | 🩷 Hồng | Các khái niệm chung |

### Relation Types

| Relation | Pattern |
|----------|---------|
| `is-a` | "X is/are/was Y" |
| `contains` | "X contains/includes Y" |
| `uses` | "X uses/utilizes Y" |
| `part-of` | "X part of/subset of Y" |
| `created-by` | "X created by/developed by Y" |
| `co-occurs` | Xuất hiện cùng câu (default) |

---

## ⚙️ Cài đặt

### Yêu cầu
- Node.js 18+
- npm / yarn / pnpm

### Clone & Run

```bash
git clone https://github.com/baolong06/Visualize-knowledge-graph-models-through-.zip-datasets.git
cd Visualize-knowledge-graph-models-through-.zip-datasets

npm install
npm run dev
```

Mở: **http://localhost:3000**

### Build Production

```bash
npm run build
npm start
```

---

## 🐳 Docker

```bash
# Chạy với Docker Compose
docker compose up --build

# Hoặc build thủ công
docker build -t neurograph:latest .
docker run -p 3000:3000 neurograph:latest
```

Xem chi tiết tại [DOCKER.md](DOCKER.md)

---

## 📁 Cấu trúc dự án

```
src/
├── app/
│   ├── layout.tsx              # Root layout, Google Fonts
│   ├── page.tsx                # Entry point
│   └── globals.css             # Design system, CSS variables
│
├── components/
│   ├── AppShell.tsx            # Main layout + state management
│   ├── Graph3D.tsx             # WebGL 3D graph (3d-force-graph)
│   ├── Navbar.tsx              # Top navigation
│   ├── UploadPanel.tsx         # Drag & drop upload
│   ├── SearchPanel.tsx         # Node search & filter
│   ├── NodeInfoPanel.tsx       # Node detail sidebar
│   └── BuildProgressPanel.tsx  # Real-time NLP build terminal
│
└── lib/
    ├── types.ts                # TypeScript interfaces
    ├── parser.ts               # ZIP parser (CSV/JSON/TXT/raw text)
    └── nlp.ts                  # NLP engine: entity & relation extraction

public/
├── 3d-force-graph.min.js       # WebGL graph library (UMD bundle)
├── test_ai_corpus.zip          # Sample dataset for testing
└── screenshots/                # Product screenshots
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript 5 |
| 3D Engine | 3d-force-graph + Three.js |
| Animation | Framer Motion |
| Icons | Phosphor Icons |
| Styling | Tailwind CSS v4 |
| ZIP parsing | JSZip |
| CSV parsing | PapaParse |
| NLP | Custom client-side engine |

---

## 🎮 Hướng dẫn sử dụng

### Điều hướng 3D

| Thao tác | Hành động |
|----------|-----------|
| Kéo chuột trái | Xoay graph |
| Chuột phải + kéo | Pan |
| Scroll | Zoom in/out |
| Click node | Xem chi tiết |

### Upload Dataset

1. Click icon **☁ Upload** trên navbar
2. Kéo thả `.zip` vào dropzone
3. Hệ thống tự detect: structured → parse ngay; raw text → NLP build mode

---

## 📊 Performance

| Corpus size | Entities | Relations | Build time |
|-------------|----------|-----------|------------|
| 2 files · 2 KB | ~50 | ~80 | < 1s |
| 5 files · 10 KB | ~200 | ~400 | ~2s |
| 10 files · 50 KB | ~800 | ~1,200 | ~5s |
| 20+ files · 200 KB | ~2,000+ | ~1,500+ | ~15s |

---

## 🗺️ Roadmap

- [ ] Backend NLP với FastAPI + spaCy/transformers
- [ ] Graph Persistence (localStorage / IndexedDB)
- [ ] Export: JSON / CSV / PNG / SVG
- [ ] Semantic Search bằng vector embedding
- [ ] Graph Analytics: PageRank, betweenness centrality
- [ ] Multi-language NLP (tiếng Việt)

---

## 📄 License

MIT © 2026 NeuroGraph

---

*"Knowledge is a network, not a list."*
