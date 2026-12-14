# Kemono Neon Room

Hình nền tương tác với Cin, Shiro và Rei. Bảy bài nhạc đi kèm có lời đồng bộ và các cảnh được đặt theo từng đoạn nhạc.

## Dùng trong Wallpaper Engine

1. Chép thư mục dự án vào `wallpaper_engine/projects/myprojects/kemono-neon-room`. Giữ `index.html`, `project.json`, `preview.jpg` và thư mục `assets` cạnh nhau.
2. Chọn **Kemono Neon Room** trong Wallpaper Engine.
3. Bấm Cin để mở trình phát, Shiro để chỉnh chuyển động hoặc Rei để chỉnh đồ họa. Bấm đúp để vào cảnh riêng. Nhấn **Esc** để về phòng chính.

## Nhạc và lời hát

- **MV** bật hoặc tắt chuyển cảnh theo bài. Bấm một đoạn màu để tua đến cảnh đó.
- Trong cảnh Cin, chọn **Theo bài** hoặc đổi thời tiết. Kéo cánh hoặc nhấn giữ gấu bông để tương tác.
- Trong **Sửa lời**, nạp LRC hoặc YAML rồi chọn **Áp dụng lời**. Lời trong ngoặc là giọng bè. Nếu chỉ có mốc theo dòng, thời điểm từng từ được ước lượng.
- Chọn từ và hiệu ứng rồi bấm **Gán hiệu ứng**. Sao chép LRC để giữ các thay đổi.
- **H** ẩn hoặc hiện thanh điều khiển. Khi trình duyệt thiếu WebGL, bản Canvas hiển thị riêng cảnh Cin với trình phát thu gọn được.

## Chạy trên máy

Dùng Node.js 24. Chạy `npm install` rồi `npm run dev`. Mở địa chỉ Vite hiển thị và thêm `?scene=cin&track=riddance&t=55` để xem đoạn trước drop.

Chạy `npm test` để kiểm thử, `npm run lint` để kiểm tra TypeScript và `npm run build` để tạo bản web trong `dist/`.
