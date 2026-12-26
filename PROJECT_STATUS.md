# Tornado Survival — trạng thái dự án

Bản chơi thử 2D (endless driver) dựng bằng Vite, TypeScript và Phaser 3.90.
Khung hình logic 360×640, co giãn `Phaser.Scale.FIT`, đồ họa pixel (`pixelArt: true`, `antialias: false`), vật lý Arcade, object pool cho vật cản.

## Chạy local

```bash
npm install
npm run dev
```

Dev server: http://localhost:5173 (Vite mở `host: true`, cổng 5173).
Kiểm tra kiểu: `npx tsc --noEmit`. Build: `npm run build`.

Điều khiển: chạm/giữ và kéo ngang (chuột trên máy tính) để lái. Xe bám theo ngón tay, có rung nhẹ khi chạy. Đâm vật cản thì bị đẩy lùi/nảy và màn hình rung.

## Cấu trúc thư mục

```
index.html                 # trang game, viewport khóa zoom (hợp điện thoại)
vite.config.ts             # host + port 5173
PROJECT_STATUS.md
src/
  main.ts                  # tạo Phaser.Game
  style.css                # full viewport, touch-action: none, canvas pixelated
  game/
    config.ts              # GAME 360×640, ROAD, TUNING, gameConfig
    textures.ts            # vẽ texture pixel: car, rock, wreck
    pool/ObjectPool.ts     # pool cố định, không new object lúc chơi
    objects/PlayerCar.ts   # xe, lái mượt, stun, rung, nghiêng
    systems/RoadScroller.ts    # nền đường + vạch/cọc tái sử dụng
    systems/ObstacleManager.ts # sinh đá / xe hỏng từ pool, tắt body khi nghỉ
    scenes/MainScene.ts    # input, va chạm, rung camera, quãng đường
```

Ảnh/icon mẫu của Vite (`src/assets`, `public/favicon.svg`) không được game dùng.

## Đã xong

- Dự án Vite + TypeScript, dependency `phaser` ^3.90.0.
- Màn hình dọc 360×640, `Scale.FIT` + `CENTER_BOTH`, nền ngoài canvas xanh đậm.
- `pixelArt`, `antialias: false`, `roundPixels`, filter NEAREST trên texture tự vẽ.
- Arcade Physics, trọng lực 0. Xe và vật cản có khối lượng, bounce, drag.
- Object pool 12 vật cản. Body `enable = false` khi nằm trong pool (không mô phỏng, đỡ tốn CPU/nóng máy). Vạch đường và cọc lề được cuốn vòng, không tạo/xóa mỗi frame.
- Đường chạy vô tận trôi từ trên xuống. Xe neo gần đáy màn hình, rung theo sine, nghiêng khi lái.
- Lái bằng pointer (touch và chuột), lerp vận tốc để bám ngón tay.
- Đá và xe hỏng ngẫu nhiên, trôi cùng tốc độ đường, nảy khi chạm xe. Va chạm: xung lực ngang + đẩy lùi, tint ngắn, camera shake ~140ms. Tường tĩnh hai mép đường.
- HUD quãng đường (mét ước lượng) và dòng “Chạm và kéo để lái”.

## Việc tiếp theo

- Sprite/tile thật thay hình chữ nhật (xe, đá, xe hỏng, mặt đường).
- Luật thua: mạng, nổ, màn game over, nút chơi lại. Hiện va chạm chỉ hất xe, không kết thúc lượt.
- Tăng tốc theo quãng đường, nhiều loại vật cản, khoảng cách spawn khó dần.
- Điểm, đồng xu, hoặc làn an toàn.
- Hiệu ứng hạt (bụi, nổ) cũng qua object pool.
- Âm thanh máy, va chạm, nhạc nền — bật sau tương tác người chơi (autoplay mobile).
- Cơ chế tornado đúng tên game (gió hút, né bão) — chưa có trong bản này.
- Tối ưu Android: thử `Capacitor` hoặc PWA, đo FPS trên máy thật, cân nhắc khóa 60fps và giảm shake nếu bị mỏi.
- `npm run build` rồi kiểm tra bản production.

## Ghi chú cho công cụ AI khác

- Giữ import nội bộ có đuôi `.ts` (`allowImportingTsExtensions` + `noEmit`).
- `verbatimModuleSyntax` và `erasableSyntaxOnly` đang bật: không dùng `enum`, không dùng parameter property (`constructor(private x)`).
- Phaser types là `export = Phaser`. Import đang dùng `import Phaser from 'phaser'` và `tsc` sạch với TypeScript ~7.1.
- Tốc độ đường và pool nằm ở `src/game/config.ts` (`TUNING`). Đừng hard-code thêm ở scene nếu có thể.
- Va chạm xử lý trong `MainScene.onCrash` (cooldown 300ms để khỏi cộng xung lực mỗi frame). Đừng tắt collider Arcade nếu muốn giữ lực đẩy vật lý.
- Xe không được ghi đè vận tốc khi đang stun (`PlayerCar.stun`) — khoảng stun là lúc knockback diễn ra.
