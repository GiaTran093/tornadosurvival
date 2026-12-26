# Tornado Survival — trạng thái dự án

Game sinh tồn 2D (top-down) dựng bằng Vite, TypeScript và Phaser 3.90.
Khung hình logic 360×640, co giãn `Phaser.Scale.FIT`, đồ họa pixel (`pixelArt: true`, `antialias: false`), vật lý Arcade, object pool cho vật cản/đồ nhặt.

> **Quy tắc bắt buộc đọc `AGENTS.md` trước khi sửa code** — đặc biệt: KHÔNG tái tạo tài nguyên "phế liệu" (scrap), phase 2 dùng vật phẩm nhặt được để lắp module.

## Cấu trúc scene (2 phase nối tiếp)

- **`DriveScene` (`drive`)** — Phase 1: lái xe đường trường vô tận (`RoadScroller` + `PlayerCar`), module grid chỉ xem. Cứ ~700–1100m lại có **Point of Interest** (biển hiệu trạm xăng/siêu thị/trang trại/đồn cảnh sát hiện trên lề đường); đến nơi hiện bảng chọn **KHÁM PHÁ** → `scene.start('main')` hoặc **ĐI TIẾP** → lái tiếp, POI kế sau khoảng cách ngẫu nhiên.
- **`MainScene` (`main`)** — Phase 2: map khám phá 1600×1300 như mô tả dưới. Chưa có đường quay lại `drive` (tạm thời một chiều theo yêu cầu).

## Phase 2 — RPG top-down khám phá

- **Map thế giới mở** 1600×1400 (`WorldMap.ts`), reskin **hoang tàn khô cằn** theo vibe Phase 1: đất bụi, đường nhựa nối các POI. **Một map duy nhất, không submap/nội thất** (user yêu cầu bỏ map trung gian):
  - POI là khu vực ngoài trời: **trạm xăng** (canopy + cây xăng + xe cháy `wreckCar` + cây đổ), **siêu thị** (shop lớn), **đồn cảnh sát**, **trang trại** (ruộng khô + nhà kho), **nhà player**. Đi bộ vào khu vực → lục thùng crate (to, có cột sáng + nảy nhẹ).
  - Chỉ còn collider là nhà/POI building + world bounds. `physics.world.setBounds(0,0,W,H)` BẮT BUỘC — mặc định arcade bounds = kích thước màn hình 360×640 sẽ kẹt player trong góc map.
- **Đi bộ là chính** (WASD/phím mũi tên hoặc kéo con trỏ). Xe sedan chỉ lái được trên đường (E hoặc nút VÀO XE khi đứng gần; phanh = nhả ga; **xăng cạn thì không đi được**).
- **Lục soát**: thùng `crate` rải khắp các địa điểm → nhặt **xăng, thực phẩm, linh kiện** (engine/wheel/armor/battery/seat các cấp). Thùng respawn sau 45s. Trong nhà có đồ hiếm hơn.
- **Gara**: đứng gần xe → nút GARA (hoặc click ô module) → bảng 6 ô module; chọn ô → danh sách linh kiện phù hợp trong túi **kèm so sánh chỉ số cũ/mới** (tốc độ/lái/giáp) → LẮP để thay/nâng cấp (tự sửa nếu ô đang hỏng).
- **Lưới module giờ có loại `garden` (Chậu rau)**: ô giữa sau của sedan. Item `planter`/`planter_big` lắp vào → cứ 40s mỗi cấp vườn sinh 1 `food_can` vào túi. Item mới khác: `jerky` (thịt khô).
- **Nhiên liệu**: xe tốn xăng khi ga; nhặt can/chai xăng, bấm DÙNG trong túi đồ để đổ vào xe.
- HUD: thanh xăng, model xe mini top bar (`TopCarModel`, sẵn sàng hiển thị damage), túi đồ.
- Chưa có thắng/thua, chưa có combat — theo yêu cầu user.

## Phase 1 — chill drive (đang là DriveScene)

- Chill drive trên đường cong vô tận, xe tự chạy, lái trái/phải, lưới 6 ô module (chỉ xem, không nâng cấp — lắp đồ ở Phase 2).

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
    config.ts              # GAME 360×640, WORLD 1600×1300, TUNING
    textures.ts            # texture pixel: carTop, carMini, player, crate, bldgShop/Police/Gas/Barn, building, scenery
    car/
      Modules.ts           # CarSpec + lưới module động (SEDAN_SPEC 3×2), hp/level, installPart, stats (có override preview)
      CarRig.ts            # sprite xe + lưới ô module + báo chọn ô
    objects/
      Player.ts            # nhân vật đi bộ
      Car.ts               # xe lái top-down (ga/phanh/lái, tiêu hao xăng)
    world/
      WorldMap.ts          # ground texture, đường, POI, collider, cửa teleport vào nhà, điểm loot
    items/
      Items.ts             # định nghĩa item + Inventory (bag)
    ui/
      Panels.ts            # InventoryPanel (túi đồ) + GaragePanel (lắp/so sánh module)
    systems/
      TopCarModel.ts       # model xe mini top bar, xóa pixel theo từng ô
    scenes/
      DriveScene.ts        # phase 1: lái đường dài + POI prompt -> main
      MainScene.ts         # phase 2: map khám phá, foot/drive, loot, garage
```

## Ghi chú cho công cụ AI khác

- Giữ import nội bộ có đuôi `.ts` (`allowImportingTsExtensions` + `noEmit`).
- `verbatimModuleSyntax` và `erasableSyntaxOnly` đang bật: **không dùng `enum`, không dùng parameter property** (`constructor(private x)`) — khai báo field rồi gán trong thân constructor.
- `TUNING`/`WORLD` dùng `as const` → field số trong class phải khai báo kiểu `number` tường minh.
- Texture vẽ bằng `generateTexture` là `CanvasTexture`: sửa pixel qua `texture.context` + `globalCompositeOperation='destination-out'` rồi gọi `texture.refresh()`.
- `window.__game` expose Phaser.Game để debug/automation.
- Map là 1 thế giới phẳng; cửa/teleport/door system đã bị xóa theo yêu cầu user.
