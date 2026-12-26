# Tornado Survival — trạng thái dự án

Game lái xe sinh tồn 2D (top-down chạy sâu) dựng bằng Vite, TypeScript và Phaser 3.90.
Khung hình logic 360×640, co giãn `Phaser.Scale.FIT`, đồ họa pixel (`pixelArt: true`, `antialias: false`), vật lý Arcade, object pool cho vật cản/đồ nhặt.

## Phase 1 — chill drive, xe sedan 3×2 = 6 module

- **Chill hoàn toàn**: không vật cản, không nhiên liệu, không máu — chỉ lái xe trên đường.
- Xe **tự động chạy** chậm (`scrollSpeed` 120), người chơi chỉ lái **trái/phải**.
- Đường **hình chữ S** (`RoadScroller.centerAtDepth`), lề đường có nhà đổ nát, cột điện, cây khô, xác xe, thỉnh thoảng **ngã tư**. Bối cảnh: trái đất sau biến đổi khí hậu — khô cằn, hoang tàn.
- Xe **sedan nhỏ 5 chỗ** top-down cutaway (`carTop` 22×38, scale 2.6) với **lưới 3×2 = 6 ô module** (`SEDAN_SPEC` trong `src/game/car/Modules.ts`): 4 bánh ở 4 góc, động cơ trước, ghế giữa sau. Mỗi ô có HP, cấp 1–3, có thể hỏng/sửa/nâng cấp (damage system sẵn sàng cho phase sau).
- **Top bar**: model xe side-view mini (`carMini`, scale 1.8) — `TopCarModel.applyDamage(cellIndex)` xóa pixel đúng vùng của từng ô (bánh trước/sau, động cơ, cabin) để thấy chính xác chỗ hư hỏng.
- Tài nguyên duy nhất: **Phế liệu** (kiếm theo quãng đường). Click ô module → panel **NÂNG CẤP** (SỬA chỉ hiện khi có damage).
- Stats module ảnh hưởng lái: engine→tốc độ, wheel→xử lý lái, seat→thưởng phế liệu, battery→hệ số chung (dự phòng).

## Chạy local

```bash
npm install
npm run dev
```

Dev server: http://localhost:5173. Kiểm tra kiểu: `npx tsc --noEmit`. Build: `npm run build`.

## Cấu trúc thư mục

```
index.html                 # trang game, viewport khóa zoom
vite.config.ts             # host + port 5173
src/
  main.ts                  # tạo Phaser.Game (+ window.__game debug handle)
  style.css
  game/
    config.ts              # GAME 360×640, ROAD, TUNING
    textures.ts            # vẽ texture pixel: carTop, carMini, rock, wreck, scenery, canister
    pool/ObjectPool.ts
    objects/PlayerCar.ts   # xe, lái trái/phải, stun, rung, nghiêng, phát hiện hạ cánh
    car/
      Modules.ts           # CarSpec + lưới module động (SEDAN_SPEC 3×2), hp/level, stats, sửa/nâng cấp, scrap
      CarRig.ts            # sprite cutaway + lưới ô + panel service
    systems/
      RoadScroller.ts      # đường cong + scenery + ngã tư
      TopCarModel.ts       # model xe mini top bar, xóa pixel theo từng ô
    scenes/MainScene.ts    # input lái, HUD, scrap trickle
```

## Ghi chú cho công cụ AI khác

- Giữ import nội bộ có đuôi `.ts` (`allowImportingTsExtensions` + `noEmit`).
- `verbatimModuleSyntax` và `erasableSyntaxOnly` đang bật: **không dùng `enum`, không dùng parameter property** (`constructor(private x)`) — khai báo field rồi gán trong thân constructor.
- `TUNING` dùng `as const` → field số trong class phải khai báo kiểu `number` tường minh (vd `scrap: number = TUNING.startScrap`).
- Texture vẽ bằng `generateTexture` là `CanvasTexture`: sửa pixel qua `texture.context` + `globalCompositeOperation='destination-out'` rồi gọi `texture.refresh()`.
- `window.__game` expose Phaser.Game để debug/automation.
