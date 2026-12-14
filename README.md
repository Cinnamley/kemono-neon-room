# Kemono Neon Room

Hình nền tương tác với Cin, Shiro và Rei. Tám bài nhạc đi kèm có lời đồng bộ và các cảnh được đặt theo từng đoạn nhạc.

## Dùng trong Wallpaper Engine

1. Chép thư mục dự án vào `wallpaper_engine/projects/myprojects/kemono-neon-room`. Giữ `index.html`, `project.json`, `preview.jpg` cùng `styles.css`, `js/` và `assets/` cạnh nhau.
2. Chọn **Kemono Neon Room** trong Wallpaper Engine.
3. Bấm Cin để mở trình phát, Shiro để chỉnh chuyển động hoặc Rei để chỉnh đồ họa. Bấm đúp để vào cảnh riêng. Nhấn **Esc** để về phòng chính.

## v14 · Living Wallpaper

- Di chuột để hiện lại thanh điều khiển sau khoảng 5 giây không thao tác. Bảng chỉnh sửa đang mở sẽ giữ nguyên.
- Bật **Tiết kiệm GPU** ở bảng chuyển động của Shiro hoặc trong thuộc tính Wallpaper Engine để giảm độ phân giải và giới hạn ở 30 FPS, xuống 20 FPS khi không phát nhạc và không tương tác.
- WebGL thông thường giới hạn ở 60 FPS, xuống 30 FPS khi nghỉ. Canvas giới hạn ở 30 FPS. Wallpaper Engine có thể đặt mức thấp hơn và gửi tín hiệu tạm dừng khi ứng dụng khác chạy toàn màn hình.
- Ánh sáng trên kính theo bass, gió theo âm trung và phản sáng theo âm cao. Bật hạt và hậu kỳ để thấy nét chữ tan dần ở cuối câu.

## Nhạc và lời hát

- **MV** bật hoặc tắt chuyển cảnh theo bài. Bấm một đoạn màu để tua đến cảnh đó.
- Trong cảnh Cin, chọn **Theo bài** hoặc đổi thời tiết. Kéo cánh hoặc nhấn giữ gấu bông để tương tác.
- Trong **Sửa lời**, nạp LRC hoặc YAML rồi chọn **Áp dụng lời**. Lời trong ngoặc là giọng bè. Nếu chỉ có mốc theo dòng, thời điểm từng từ được ước lượng.
- Chọn từ và hiệu ứng rồi bấm **Gán hiệu ứng**. Sao chép LRC để giữ các thay đổi.
- **H** ẩn hoặc hiện thanh điều khiển. Khi trình duyệt thiếu WebGL, bản Canvas hiển thị riêng cảnh Cin với trình phát thu gọn được.

## Chạy trên máy

Dùng Node.js 24. Chạy `npm install` rồi `npm run dev`. Mở địa chỉ Vite hiển thị và thêm `?scene=cin&track=riddance&t=55` để xem đoạn trước drop.

Chạy `npm test` để kiểm thử, `npm run lint` để kiểm tra TypeScript và `npm run build` để tạo bản web trong `dist/`.

## v15 · Lively Wallpaper

Kéo ZIP bản build vào Lively để nhập cả LivelyInfo.json và LivelyProperties.json.
Nếu tự build, chạy npm run build rồi nén nội dung bên trong dist, để index.html ở gốc ZIP.
Mở Customize để chỉnh tiết kiệm GPU, độ nhạy nhạc, parallax, ánh sáng và lời hát.

Lively gửi phổ âm thanh và thông tin bài từ Windows. Tên bài và nghệ sĩ có thể được gửi tới LRCLIB để tìm lời như trong Wallpaper Engine. Thời gian lời nhạc ngoài chỉ ước tính từ lúc nhận tên bài, có thể lệch khi tua, tạm dừng hoặc mở giữa bài. Dùng trình phát tích hợp để đồng bộ theo thời gian thực của bài.
