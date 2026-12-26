# Tornado Survival — trạng thái dự án

Game sinh tồn 2D (top-down) dựng bằng Vite, TypeScript và Phaser 3.90.
Khung hình logic 360×640, co giãn `Phaser.Scale.FIT`, đồ họa pixel (`pixelArt: true`, `antialias: false`), vật lý Arcade.

> **Quy tắc bắt buộc đọc `AGENTS.md` trước khi sửa code** — đặc biệt: KHÔNG tái tạo tài nguyên "phế liệu" (scrap), phase 2 dùng vật phẩm nhặt được để lắp module.

## Kiến trúc scene (3 tầng)

```
DriveScene (drive)          Phase 1: lái đường vô tận, gặp POI → KHÁM PHÁ
   └─> PoiScene ×4           Mỗi POI 1 map riêng (tilemap, kiểu Pokemon)
        ├─ outdoor: sân rộng có hàng rào/cổng + nhà vào được
        └─ indoor:  nội thất (quầy, kệ, thảm) qua cửa nhà
MainScene (main)            Overworld 1600×1400: đường + nhà + 4 cổng POI
   └─> PoiScene              Đi bộ vào cổng cũng vào map POI đó
```

- **State chung** (`state.ts`): `inventory`, `carModules` (singleton), `worldState.fuel`, `worldState.returnTo` ('main'|'drive' — POI exit tự quay về nơi đã vào).
- **DriveScene**: xe **tự lái** (steer về tâm đường mỗi frame, không input lái). Click ô module → GaragePanel (nâng cấp/thay bằng item trong túi); rê chuột lên ô → tooltip tên/mô tả/chỉ số. `CarProduction` chạy ở đây nữa → xe tự sản xuất ngay cả khi đang lái.
- **POI exit**: đi vào `< LỐI RA` (góc dưới-trái outdoor) → `scene.start(returnTo)` tự động, KHÔNG có bảng hỏi.
- **Loot**: lại gần crate → panel **LỤC SOÁT THÙNG** cho phép NHẶT / BỎ QUA; vật phẩm là part sẽ hiện **bảng so sánh** với module đang lắp trên xe (`installCompareLines` trong Panels.ts).

## Phase 2 — RPG top-down

- **Overworld** (`WorldMap.ts`): đất khô, đường nhựa, nhà player + xe, 4 cổng POI (gas/supermarket/police/farm), vài cây đổ. Chỉ collider là nhà + world bounds. `physics.world.setBounds(0,0,W,H)` BẮT BUỘC — mặc định arcade bounds = màn hình 360×640 sẽ kẹt player ở góc.
- **POI maps** (`PoiMaps.ts` + `TileKit.ts`): mỗi POI outdoor ~36×26 tiles (576×416) — đất, bê tông, đường, hàng rào 2 cổng (vào giữa / ra trái), nhà chính vào được (scale ×1.5) + nhà đổ nát đặc thêm; indoor ~28–38×20–24 tiles với quầy/kệ/thảm. Tile 16px vẽ runtime, collision theo `SOLID_TILES`. **Khi đổi BUILDING_SCALE phải chỉnh lại tọa độ `doors` trong PoiMaps** (cửa nằm sát mép dưới nhà).
- **Đi bộ** WASD/phím mũi tên/kéo con trỏ. Trong MainScene có thể lái xe trên đường (E / nút VÀO XE; xăng cạn không đi được).
- **Gara**: 6 ô module, chọn ô → linh kiện phù hợp trong túi + so sánh chỉ số → LẮP.
- **Nhiều loại xe** (`CAR_SPECS` trong Modules.ts): Sedan 3×2=6 ô → Bán tải 4×2=8 ô → Xe van 4×3=12 ô. Xe lớn là **item `kind:'vehicle'`** (`car_pickup`, `car_van`) nhặt may mắn ở POI/nhà — ở gara bấm ĐỔI → `setCarModules(new CarModules(spec))` + scene restart (state persist).
- **Module types**: engine/wheel/seat/armor/battery + tiện ích `garden`(vườn), `stove`(bếp), `water`(lọc nước), `solar`(pin mặt trời). Ô tiện ích chỉ có trên xe lớn.
- **Tự lực (CarProduction.ts)**: vườn→`food_can` (mỗi chậu +1/40s, gồm cả chậu treo `hangPlanters` ≤3), bếp→`meal` (tốn 1 `energy_cell`/50s), lọc nước→`water`/60s, pin mặt trời→`energy_cell`/60s. Chạy ở cả DriveScene lẫn MainScene.
- **Phụ kiện treo** (`mount:'hang'`, không cần ô): `planter` chậu cây nhỏ → +1 thực phẩm/vụ, gắn ở gara (mục không-chọn-ô).
- **UI**: GaragePanel/InventoryPanel đã fix căn chỉnh (trước container bị setPosition đè lên tọa độ tuyệt đối → bảng lệch khỏi màn hình).
- **POI maps**: nhà scale ×1.5, props ×1.2, crate ×2.4.
- **Nhân vật** 'player' vẽ lại 28×36 (đầu/tóc/thân/tay/chân/giày rõ). **Hitbox bộ phận** data-driven trong `objects/BodyParts.ts` (`PART_RECTS` theo pixel texture: head/torso/armL/armR/legL/legR + `bodyPartAt()` đổi world point → bộ phận); `Player.partAt(x,y)` expose sẵn cho combat/dis-member sau này. Đổi skin = sửa texture + bảng `PART_RECTS`, không đụng code gameplay.
- **Hitbox từng ô xe**: `CarRig.cellWorldRect(index)` trả về rect world-space (x/y/w/h + angle) của 1 ô module — dùng cho mode lái xe thoát lốc xoáy (damage theo slot) sau này. `cellIndexAt` map world point → ô.
- Item: `fuel_can`/`fuel_bottle` (xăng), `food_can`/`bread`/`jerky`/`meal`/`water`/`energy_cell` (tiêu dùng), `medkit`, parts engine/wheel/armor/battery/seat T1–3, `planter`/`planter_big` (vườn), `stove_mini`/`water_kit`/`solar_panel` (module tiện ích), `car_pickup`/`car_van` (đổi xe).
- HUD: thanh xăng, `TopCarModel` mini top bar, túi đồ (fuel có nút DÙNG đổ xăng).
- Chưa có thắng/thua, chưa có combat.

## Phase 1 — chill drive (DriveScene)

- Xe tự chạy đường cong vô tận, lái trái/phải, lưới 6 ô module chỉ xem. POI marker hiện ~160px trước điểm dừng → bảng KHÁM PHÁ / ĐI TIẾP.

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
  main.ts                  # Phaser.Game + đăng ký scenes + window.__game
  style.css
  game/
    config.ts              # GAME 360×640, WORLD 1600×1400, TUNING
    state.ts               # inventory, carModules, worldState (persist qua scenes)
    textures.ts            # texture pixel vẽ runtime
    car/
      Modules.ts           # CarSpec, lưới module, planters, installPart, stats
      CarRig.ts            # sprite xe + lưới ô + chọn ô
    objects/
      Player.ts            # nhân vật đi bộ + partAt() hitbox bộ phận
      BodyParts.ts         # PART_RECTS + bodyPartAt — data hitbox theo texture
      Car.ts               # DrivableCar lái top-down (tiêu hao xăng)
    world/
      WorldMap.ts          # overworld + LOOT_POOLS + LootSpot
      TileKit.ts           # tileset 16px + buildTileLayer
      PoiMaps.ts           # định nghĩa outdoor+indoor từng POI
    items/Items.ts         # ItemDef + Inventory
    ui/Panels.ts           # InventoryPanel, GaragePanel, showLootPrompt, installCompareLines
    systems/
      RoadScroller.ts      # đường cong Phase 1
      TopCarModel.ts       # model xe mini top bar
      PlayerCar.ts         # xe Phase 1
    scenes/
      DriveScene.ts        # phase 1 + POI prompt
      MainScene.ts         # overworld + garage + garden production
      PoiScene.ts          # scene POI generic theo PoiId (tilemap 2 tầng)
```

## Ghi chú cho công cụ AI khác

- Giữ import nội bộ có đuôi `.ts` (`allowImportingTsExtensions` + `noEmit`).
- `verbatimModuleSyntax` và `erasableSyntaxOnly`: **không dùng `enum`, không parameter property**.
- `TUNING`/`WORLD` dùng `as const` → field số trong class khai báo kiểu `number` tường minh.
- Texture `generateTexture` là `CanvasTexture`: sửa pixel qua `texture.context` + `destination-out` rồi `texture.refresh()`.
- `window.__game` expose Phaser.Game để debug. Lấy scene: `game.scene.getScene('gas')`; status: 5=RUNNING, 7=SLEEPING, 8=SHUTDOWN.
- **Cẩn thận**: `game.scene.start(key)` (SceneManager) KHÔNG sleep scene hiện tại — trong scene code phải dùng `this.scene.start()` (ScenePlugin). Dùng SceneManager.start để test sẽ khiến 2 scene chạy song song.
- POI maps định nghĩa bằng data trong `PoiMaps.ts` — thêm POI mới = thêm entry + đăng ký `new PoiScene(id,id)` trong `main.ts` + POI_SCENES/POI_TEX trong DriveScene.
