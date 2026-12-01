# CI/CD

Workflow: `.github/workflows/ci.yml`

```
PR / push main
  └─ changes ──┬─ backend   (npm ci → lint? → typecheck → test? → build)
               └─ frontend  (npm ci → lint → typecheck → test? → build)
push main เท่านั้น
  └─ publish  (docker build + push → ghcr.io/<owner>/glumate-{backend,frontend}:<sha7> และ :latest)
      └─ deploy (placeholder)
```

- รันเฉพาะฝั่งที่มีไฟล์เปลี่ยน (`dorny/paths-filter`) — กด Run workflow เอง (`workflow_dispatch`) จะ publish ทั้งสองฝั่ง
- `lint` / `test` ฝั่ง backend จะรันอัตโนมัติเมื่อเพิ่ม script ใน `package.json`
- Frontend ใช้ `NEXT_PUBLIC_API_URL` ตอน build image → ตั้งใน **Settings › Secrets and variables › Actions › Variables**

## ตั้งค่าครั้งแรก

1. **Settings › Environments** → สร้าง `production` (เปิด Required reviewers ได้ถ้าอยากกดอนุมัติก่อน deploy)
2. **Settings › Branches** → ตั้ง branch protection ให้ `main` ต้องผ่าน check `backend` และ `frontend`
3. หลัง publish ครั้งแรก image ใน GHCR จะเป็น private — ถ้าปลายทางดึงแบบไม่ login ให้เปลี่ยนเป็น public ที่หน้า Packages

## เติม job `deploy` ตามปลายทาง

**VPS (Docker Compose ผ่าน SSH)** — secrets: `SSH_HOST`, `SSH_USER`, `SSH_KEY`
```yaml
    steps:
      - uses: appleboy/ssh-action@v1
        with:
          host: ${{ secrets.SSH_HOST }}
          username: ${{ secrets.SSH_USER }}
          key: ${{ secrets.SSH_KEY }}
          script: cd ~/glumate && docker compose pull && docker compose up -d
```

**Render / Railway (deploy hook)** — secrets: `RENDER_BACKEND_HOOK`, `RENDER_FRONTEND_HOOK`
```yaml
    steps:
      - run: |
          curl -fsS -X POST "${{ secrets.RENDER_BACKEND_HOOK }}"
          curl -fsS -X POST "${{ secrets.RENDER_FRONTEND_HOOK }}"
```

**Google Cloud Run** — ใช้ Workload Identity Federation (`google-github-actions/auth`) แล้ว `google-github-actions/deploy-cloudrun` ชี้ image จาก GHCR (หรือ push ไป Artifact Registry แทน)

**Vercel (frontend) + ที่อื่น (backend)** — ปิด frontend ใน matrix ของ `publish` แล้วเชื่อม repo กับ Vercel ตรงๆ (Vercel จะ build/preview ให้เองทุก PR)
