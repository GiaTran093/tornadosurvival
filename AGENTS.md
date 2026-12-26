# Quy tắc dự án — Tornado Survival

Tài liệu này ghi lại các quyết định thiết kế để AI/công cụ khác không làm ngược lại.

## Quyết định đã chốt với user

- **KHÔNG có tài nguyên "phế liệu" (scrap)** — đã bị xóa khỏi game. Vật phẩm nhặt được dùng để lắp/nâng cấp module xe hoặc làm vật phẩm tiêu dùng (xăng, thực phẩm). Đừng thêm lại scrap.
- Phase 1 (chill drive) đã được user yêu cầu **bỏ vật cản, nhiên liệu, máu** — chỉ lái xe thư giãn.
- Phase 2 = **RPG top-down**: khám phá các "điểm dừng chân" (trang trại, siêu thị, trạm xăng, đồn cảnh sát...) trong vùng ngoại ô thành phố hoang tàn hậu biến đổi khí hậu.
- Đi lại: **chủ yếu đi bộ**; chỉ lái xe trên đường rộng. Không cần điều kiện thắng/thua ở phase này.
- Lắp đồ: nhặt item mang về xe → gara so sánh item mới vs đang lắp → thay/nâng cấp. Bảng so sánh bắt buộc.
- Xe hiện tại: **sedan nhỏ 5 chỗ, lưới module 3×2 = 6 ô** (`SEDAN_SPEC`). Xe sau có thể 20–30 ô — code phải nhận `CarSpec` động, không hard-code 6.

## Quy ước code (bắt buộc)

- Import nội bộ luôn có đuôi `.ts` (`allowImportingTsExtensions` + `noEmit`).
- `verbatimModuleSyntax` + `erasableSyntaxOnly`: **cấm `enum` và parameter property** (`constructor(private x)`) — khai báo field rồi gán trong thân constructor.
- `TUNING`/config dùng `as const` → field số trong class phải khai báo kiểu tường minh (`scrap: number = ...`).
- Texture vẽ bằng `generateTexture` là `CanvasTexture`: sửa pixel qua `texture.context` + `destination-out` rồi `texture.refresh()`.
- `window.__game` expose Phaser.Game để debug/automation.
- Object pool cho mọi thứ spawn lặp lại; không `new` object khi đang chơi.
- Comment/đặt tên theo phong cách hiện có (tiếng Việt trong UI text, tiếng Anh trong code).
