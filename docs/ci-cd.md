# CI

Workflow: `.github/workflows/ci.yml`

```
PR เข้า main / push main / กด Run workflow เอง
  └─ changes ──┬─ backend   (npm ci → lint? → typecheck → test? → build)
               └─ frontend  (npm ci → lint → typecheck → test? → build)
```

- รันเฉพาะฝั่งที่มีไฟล์เปลี่ยน (`dorny/paths-filter`)
- `lint` / `test` ฝั่ง backend จะรันอัตโนมัติเมื่อเพิ่ม script ใน `package.json`
- `build` ใน CI แค่เช็คว่า build ผ่าน — **ไม่มีการสร้าง Docker image, publish หรือ deploy**

## ตั้งค่าที่แนะนำ

- **Settings › Branches** → ตั้ง branch protection ให้ `main` ต้องผ่าน check `backend` และ `frontend`

## Publish / Deploy

ยังไม่เปิดใช้ — เอาออกไปก่อนจนกว่าจะเลือกปลายทาง deploy
(เวอร์ชันที่มี job `publish` ไป GHCR และ `deploy` แบบ placeholder อยู่ใน commit `834c5b5`)
`frontend/Dockerfile` และ `backend/Dockerfile` ยังอยู่ใน repo สำหรับ build เองในเครื่อง
