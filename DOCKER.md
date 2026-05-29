# Docker Deployment — NeuroGraph

## Yêu cầu

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (Windows/Mac) hoặc Docker Engine (Linux)
- Docker Compose v2+

---

## Cách chạy nhanh

```bash
# 1. Build image và chạy container
docker compose up --build

# App sẽ chạy tại: http://localhost:3000
```

---

## Các lệnh thường dùng

```bash
# Build image (lần đầu hoặc khi thay đổi code)
docker compose build

# Chạy ở background (detached)
docker compose up -d

# Xem logs
docker compose logs -f neurograph

# Dừng container
docker compose down

# Dừng và xóa volumes
docker compose down -v
```

---

## Build thủ công (không dùng Compose)

```bash
# Build image
docker build -t neurograph:latest .

# Chạy container
docker run -p 3000:3000 --name neurograph neurograph:latest

# Chạy ở background
docker run -d -p 3000:3000 --name neurograph --restart unless-stopped neurograph:latest
```

---

## Cấu trúc Dockerfile (4 stages)

```
Stage 1: deps        — npm ci (all deps)
Stage 2: builder     — npm run build → .next/
Stage 3: prod-deps   — npm ci --omit=dev (production only)
Stage 4: runner      — final image (Alpine + prod-deps + .next)
```

> **Kích thước ước tính image:** ~400–600 MB (bao gồm Node.js Alpine + production deps)

---

## Health Check

Container tự kiểm tra health mỗi 30 giây:

```bash
# Xem trạng thái health
docker inspect neurograph --format='{{.State.Health.Status}}'
```

---

## Lưu ý

- **Dev server** (`npm run dev`) vẫn dùng cho development local
- Docker image chạy **production build** (`npm run build && npm start`)
- Tất cả NLP xử lý phía **client-side** — không cần backend service hay database
- Nếu Docker Desktop chưa chạy, mở Docker Desktop trước khi chạy lệnh `docker`
