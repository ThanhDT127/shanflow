# Tasks: import-all-agent-history

Chỉ bắt đầu sau khi `proposal.md` được duyệt.

## 0. Chuẩn bị
- [x] 0.1 `npm install` (cần mạng, cài ~600 MB node_modules + Electron), chạy `npm run typecheck` lấy mốc. Ghi chú: postinstall rebuild `node-pty` lỗi vì máy chưa có Visual Studio Build Tools; typecheck và vitest không bị ảnh hưởng
- [x] 0.2 Tạo nhánh `feat/import-all-agent-history`
- [x] 0.3 Thêm `vitest.config.ts` (alias `@shared`, `@main`) và `test/unit/`

## 1. Tái hiện "session bị trắng" (RCA trước khi sửa)
- [x] 1.1 Chạy `npm run dev` với profile app riêng (`--user-data-dir`) và lịch sử thật. Sau khi thêm dự án ở trạng thái mới cài, sidebar trống, trong khi store có đủ 3 dự án và 50 session. Mở session cũ thì nội dung hiện đủ, không trống.
- [x] 1.2 Nguyên nhân: cờ `firstRun` (`store/slices/workspace.ts:147`) ẩn danh sách dự án (`components/Sidebar.tsx:109`). Cờ chỉ được tắt khi bắt đầu session mới (`store/slices/session-lifecycle.ts:114`).
- [x] 1.3 Test đỏ `test/unit/history-sync/synced-event.test.ts`, sửa handler `projects.synced` để tắt `firstRun`, test xanh. Còn mở: thêm folder bằng tay ở trạng thái mới cài (`listed()` trong `workspace.ts`) vẫn giữ cờ `firstRun`. Đây là code gốc của tác giả, chờ bạn quyết có sửa không.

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
- [ ] 6.2 E2E E1-E5 (hoặc kiểm tra tay có ảnh). Đã kiểm tay có ảnh: E1 (hộp thoại khi mới cài, thêm 3 dự án, sidebar hiện, mở session có nội dung) và mục Cài đặt. Chưa kiểm: mở lại app ở chế độ tự động, xóa dự án rồi quét lại, chế độ tắt.
- [x] 6.3 `npm run typecheck`, `npx vitest run`, báo exit code và phần chưa kiểm được
- [x] 6.4 Dọn code chết, không để TODO

## 7. Bàn giao
- [ ] 7.1 Commit lên nhánh local; hỏi bạn trước khi push hay mở PR tới `thebigseadev/shanflow`. Đã commit local, chưa push.
- [ ] 7.2 Ghi Lesson nếu RCA ở bước 1 qua >= 2 vòng
