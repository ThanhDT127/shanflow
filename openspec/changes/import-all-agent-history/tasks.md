# Tasks: import-all-agent-history

Chỉ bắt đầu sau khi `proposal.md` được duyệt.

## 0. Chuẩn bị
- [x] 0.1 `npm install` (cần mạng, cài ~600 MB node_modules + Electron), chạy `npm run typecheck` lấy mốc. Ghi chú: postinstall rebuild `node-pty` lỗi vì máy chưa có Visual Studio Build Tools; typecheck và vitest không bị ảnh hưởng
- [x] 0.2 Tạo nhánh `feat/import-all-agent-history`
- [x] 0.3 Thêm `vitest.config.ts` (alias `@shared`, `@main`) và `test/unit/`

## 1. Tái hiện "session bị trắng" (RCA trước khi sửa)
- [ ] 1.1 (chưa làm: cần chạy app, bị chặn bởi lỗi build `node-pty`) Chạy `npm run dev` với dữ liệu thật của bạn, Add folder `D:\Works`, ghi nhận: dự án rỗng hay session mở ra trống
- [ ] 1.2 Đọc log `electron-log`, chỉ ra `file:line` nguyên nhân
- [ ] 1.3 Nếu là lỗi riêng: viết test đỏ, sửa, test xanh. Nếu là do dự án chưa được thêm: tính năng này giải quyết

## 2. Main: quét (TDD)
- [x] 2.1 Test U1-U6 đỏ -> viết `history/claude-cwd.ts` -> xanh
- [x] 2.2 Test C1-C10 đỏ -> viết `history/history-catalog.ts` -> xanh

## 3. Main: quyết định + lưu trạng thái
- [x] 3.1 Thêm `historySync` vào settings store + migration mặc định `unset`
- [x] 3.2 Test S1-S10 đỏ -> viết `session/history-sync.ts` -> xanh
- [x] 3.3 `ProjectAdmin.removeProject` ghi `dismissedPaths`; `unknownFolder` gọi `noticeFolder`
- [x] 3.4 Kích hoạt: renderer gọi `checkHistorySync` khi có engine sẵn sàng (thay cho hook `onEngineAvailable` ở main, vì hook đó chỉ bắn cho engine ngoài như Codex)

## 4. Contract + IPC
- [x] 4.1 Kiểu trong `shared/protocol/history-sync.ts`, event mới
- [x] 4.2 `ipc/handlers/history-sync.ts` + Zod, preload expose

## 5. Renderer
- [x] 5.1 `HistorySyncDialog.tsx` + store slice
- [x] 5.2 Mục trong Settings
- [x] 5.3 Chuỗi `en` + `vi`

## 6. Kiểm chứng
- [x] 6.1 Test tích hợp I1-I3
- [ ] 6.2 E2E E1-E5 (hoặc kiểm tra tay có ảnh). Chưa làm: app chưa chạy được trên máy này (thiếu VS Build Tools cho `node-pty`)
- [x] 6.3 `npm run typecheck`, `npx vitest run`, báo exit code và phần chưa kiểm được
- [x] 6.4 Dọn code chết, không để TODO

## 7. Bàn giao
- [ ] 7.1 Commit lên nhánh local; hỏi bạn trước khi push hay mở PR tới `thebigseadev/shanflow`
- [ ] 7.2 Ghi Lesson nếu RCA ở bước 1 qua >= 2 vòng
