# Chữ Hán mỗi ngày

Mỗi ngày một bộ thủ và 3–4 từ chứa bộ đó (48 ngày, 157 từ, đến HSK 3). Học → Tập viết → Kiểm tra.

Sau mỗi 5 bộ thủ (ngày 5, 10, … 45 và ngày 48) có thêm bước **Ôn tập**: viết lại 5 bộ thủ (theo dạng giản thể, ví dụ 门 thay vì 門) và mọi từ của khối 5 ngày đó. Ở những ngày này, ngày sau chỉ mở khi đã xong cả Kiểm tra và Ôn tập. Dạng chữ được hỏi lấy từ `writeAs` trong `content-overrides.json`.

## Chạy trên máy

```bash
npm install
npm run dev
```

Mở http://localhost:5173. Lệnh `dev` chạy với `--host`, nên điện thoại cùng mạng Wi-Fi mở được địa chỉ `http://<IP máy tính>:5173` mà Vite in ra.

## Sửa nội dung

- `data/source/du-lieu-chu-han.xlsx`: bảng tính (sheet "Bộ thủ" và "Từ vựng").
- `data/source/content-overrides.json`: nội dung viết tay (cấu tạo bộ thủ, cấu tạo từ, câu ví dụ, danh sách từ của từng ngày). Luôn được ưu tiên hơn bảng tính.
- `data/source/needs-review.md`: những âm Hán Việt và nguồn gốc chữ cần đối chiếu lại.

Sau khi sửa:

```bash
npm run lessons
```

Lệnh này tạo lại `src/data/lessons.json` và `src/data/strokes.json` (dữ liệu nét chỉ cho những chữ app dùng).

Mỗi ngày ứng với một dòng trong sheet "Bộ thủ", theo thứ tự. Danh sách từ của ngày nằm trong `content-overrides.json` → `radicals.<bộ thủ>.words`. Một từ có trong sheet "Từ vựng" sẽ lấy Hán Việt, nghĩa và pinyin từ đó (trừ khi override ghi khác). Pinyin của từ nhiều chữ phải tách theo âm tiết: `"mā ma"`.

## Kiểm tra

```bash
npm run check
```

- `check:strokes`: mọi chữ trong `lessons.json` có dữ liệu nét trong `hanzi-writer-data` không. Hiện chỉ thiếu ⻊ (biến thể của 足), app hiện chữ tĩnh cho nó.
- `check:lang`: tìm chữ tiếng Anh trong giao diện (JSX, aria-label, `src/strings.ts`, `index.html`, manifest) và trong nội dung tiếng Việt của bài học.

## Cài lên điện thoại

Service worker chỉ chạy trên HTTPS (hoặc localhost), nên cần đưa bản build lên một host tĩnh:

```bash
npm run build
```

Thư mục `dist/` là toàn bộ app. Đưa lên Netlify (kéo thả `dist/` vào app.netlify.com/drop), Vercel, Cloudflare Pages hoặc GitHub Pages đều được.

- **iPhone (Safari):** mở địa chỉ → nút Chia sẻ → "Thêm vào MH chính".
- **Android (Chrome):** mở địa chỉ → menu ⋮ → "Cài đặt ứng dụng" (hoặc "Thêm vào màn hình chính").

Mở app một lần khi có mạng; sau đó dùng được khi không có mạng. Tiến độ lưu trong `localStorage` của trình duyệt trên máy đó.

## Lịch ôn

- 0–1 lỗi: đúng, lần ôn tiếp sau 1 → 3 → 7 → 14 → 30 ngày.
- 2–3 lỗi: vẫn tính đúng, nhưng giữ khoảng ôn hiện tại.
- 4+ lỗi hoặc bấm "Không nhớ": sai, ôn lại sau 1 ngày.
- Làm đúng một từ trước hạn ôn không đẩy khoảng ôn lên.

Bài kiểm tra của mỗi ngày gồm từ của ngày đó cộng với các từ đã đến hạn ôn.
