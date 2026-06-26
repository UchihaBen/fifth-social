# Chạy MXH — PostgreSQL trên máy bạn

FE + BE chạy **cùng một lệnh** `npm run dev`. DB là **PostgreSQL local**.

```
Trình duyệt → Next.js :3001 (FE + API) → PostgreSQL :5435
```

---

## Bước 1 — Cài PostgreSQL

### Cách A: Docker (khuyến nghị)

Cần [Docker Desktop](https://www.docker.com/products/docker-desktop/).

```powershell
cd c:\test\social-clone
docker compose up -d
```

Kiểm tra:

```powershell
docker ps
```

Thấy container `fifth-postgres` → OK.

### Cách B: Cài PostgreSQL trên Windows

1. Tải [PostgreSQL](https://www.postgresql.org/download/windows/)
2. Cài đặt, nhớ **mật khẩu user `postgres`**
3. Mở **pgAdmin** hoặc `psql` → tạo database:

```sql
CREATE USER fifth WITH PASSWORD 'fifth123';
CREATE DATABASE fifth_social OWNER fifth;
GRANT ALL PRIVILEGES ON DATABASE fifth_social TO fifth;
```

---

## Bước 2 — File `.env`

Đã có sẵn `c:\test\social-clone\.env`:

```env
DATABASE_URL="postgresql://fifth:fifth123@localhost:5435/fifth_social?schema=public"
JWT_SECRET="dev-jwt-secret-fifth-social"
NEXT_PUBLIC_API_BASE_URL="/api"
```

`NEXT_PUBLIC_API_BASE_URL="/api"` → FE gọi API **cùng origin** Next.js (không dùng backend ngoài).

Nếu PostgreSQL dùng user/password khác → sửa `DATABASE_URL`.

---

## Bước 3 — Cài package

```powershell
cd c:\test\social-clone
npm install
```

---

## Bước 4 — Tạo bảng + dữ liệu mẫu

```powershell
npm run db:setup
```

- `db:push` — tạo bảng trong PostgreSQL  
- `db:seed` — 4 user demo + bài viết mẫu  

(Xem DB bằng `npm run db:studio` → http://localhost:5555)

---

## Bước 5 — Chạy app

```powershell
npm run dev
```

Mở **http://localhost:3001**

---

## Bước 6 — Đăng nhập demo

| Email | Mật khẩu |
|-------|----------|
| `minh@fifth.local` | `123456` |
| `lan@fifth.local` | `123456` |
| `tuan@fifth.local` | `123456` |
| `ha@fifth.local` | `123456` |

Hoặc **Sign up** tài khoản mới (lưu trong PostgreSQL máy bạn).

---

## Tóm tắt vai trò

| Thành phần | Là gì | Lệnh |
|------------|-------|------|
| **PostgreSQL** | Database | `docker compose up -d` |
| **BE (API)** | Next.js `/api/*` | (chạy cùng FE) |
| **FE** | Giao diện MXH | `npm run dev` |

**Không cần** chạy server BE riêng — API nằm trong `social-clone/src/app/api/`.

---

## Lỗi thường gặp

### `Can't reach database server`

- PostgreSQL chưa chạy → `docker compose up -d`
- Sai `DATABASE_URL` trong `.env`

### Cổng 5432/5433 đã bị chiếm (máy đã cài PostgreSQL)

Project dùng Docker cổng **5435** (xem `docker-compose.yml`). Nếu đổi port → sửa cả `DATABASE_URL`.

### Cổng 3001 bận

```powershell
netstat -ano | findstr :3001
taskkill /PID <PID> /F
```

---

## Ngôn ngữ

| Locale | URL | Ghi chú |
|--------|-----|---------|
| **Tiếng Việt** (mặc định) | `/vi/...` | http://localhost:3001/vi/login |
| English | `/en/...` | |
| العربية | `/ar/...` | RTL |

Đổi ngôn ngữ: sidebar **Cài đặt → Ngôn ngữ**.

---

## Task sau (chưa làm)

- Chat nhắn tin kiểu Messenger
- Tạo nhóm chat, thêm nhiều bạn
- Agent @Fifth

