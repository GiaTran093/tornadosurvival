# Tornado Survival — trạng thái dự án

Game lái xe sinh tồn 2D (top-down chạy sâu) dựng bằng Vite, TypeScript và Phaser 3.90.
Khung hình logic 360×640, co giãn `Phaser.Scale.FIT`, đồ họa pixel (`pixelArt: true`, `antialias: false`), vật lý Arcade, object pool cho vật cản/đồ nhặt.

## Phase 1 — xe module 6×3, đường cong, bối cảnh tận thế

- Xe **tự động chạy tới** (thế giới cuộn), người chơi chỉ lái **trái/phải** bằng chạm/kéo.
- Đường **hình chữ S** (`RoadScroller.centerAtDepth`), vật cản và đồ nhặt bám theo độ cong; lề đường có nhà đổ nát, cột điện, cây khô, xác xe, thỉnh thoảng có **ngã tư**. Bối cảnh: trái đất sau biến đổi khí hậu — khô cằn, hoang tàn.
- Xe nhìn **top-down kiểu cutaway**: mui/xe để hở, lộ khoang trong. Trên thân xe là **lưới 6×3 = 18 ô module** (`src/game/car/Modules.ts`): động cơ, bánh xe, ghế, giáp, bình xăng, ắc quy. Mỗi ô có HP, cấp 1–3, có thể **hỏng** (mất chức năng), **sửa** và **nâng cấp** bằng phế liệu.
- Va chạm chướng ngại vật → các ô gần điểm va chạm mất HP; hỏng quá → ô "HỎNG" (ô đỏ, chữ X). Module hỏng làm giảm chỉ số tương ứng (động cơ→tốc độ, bánh→lái, giáp→giảm sát thương, xăng→dung tích, ắc quy→hệ số chung, ghế→thu phế liệu).
- **Top bar**: model xe side-view thu nhỏ (`carMini`) — pixel bị xóa thật tại vùng module bị hỏng (`TopCarModel.applyDamage`).
- Tài nguyên: **Nhiên liệu** (cạn → tốc độ giảm 70%, nhặt can đỏ để đổ xăng) và **Phế liệu** (kiếm theo quãng đường + mỗi lần đâm được +3).
- Click vào ô module → panel sửa/nâng cấp ở cuối màn hình.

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
      Modules.ts           # 18 ô module: layout, hp/level, stats, sửa/nâng cấp, scrap/fuel
      CarRig.ts            # sprite cutaway + lưới ô + panel service
    systems/
      RoadScroller.ts      # đường cong + scenery + ngã tư
      ObstacleManager.ts   # đá/xe hỏng theo đường cong
      Pickups.ts           # can nhiên liệu
      TopCarModel.ts       # model xe mini top bar, xóa pixel theo vùng module
    scenes/MainScene.ts    # input, va chạm→damage module, HUD, fuel/scrap
```

## Ghi chú cho công cụ AI khác

- Giữ import nội bộ có đuôi `.ts` (`allowImportingTsExtensions` + `noEmit`).
- `verbatimModuleSyntax` và `erasableSyntaxOnly` đang bật: **không dùng `enum`, không dùng parameter property** (`constructor(private x)`) — khai báo field rồi gán trong thân constructor.
- `TUNING` dùng `as const` → field số trong class phải khai báo kiểu `number` tường minh (vd `scrap: number = TUNING.startScrap`).
- Texture vẽ bằng `generateTexture` là `CanvasTexture`: sửa pixel qua `texture.context` + `globalCompositeOperation='destination-out'` rồi gọi `texture.refresh()`.
- `window.__game` expose Phaser.Game để debug/automation.
