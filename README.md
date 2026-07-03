# 79 Ý Tưởng Khởi Nghiệp

Landing page tĩnh bằng HTML, CSS và JavaScript thuần cho tài liệu PDF “79 Ý Tưởng Khởi Nghiệp” của thương hiệu “BIẾT GÌ CŨNG SHARE”.

## Cách chạy local

Mở terminal tại thư mục dự án rồi chạy một trong các lệnh sau:

```bash
python -m http.server 8000
```

Hoặc:

```bash
npx serve .
```

Sau đó mở `http://localhost:8000`.

## Kiểm tra form khi chưa có Apps Script URL

File `config.js` đang để:

```js
window.APP_CONFIG = {
  googleAppsScriptUrl: "",
  ownerEmail: "bietgicungshare@gmail.com"
};
```

Khi URL còn trống, form sẽ không gửi tới URL giả. Website vẫn hiển thị phương án Gmail dự phòng, nút sao chép email và nút mở Gmail với nội dung `ok`.

Trong console sẽ có thông báo dành cho người triển khai: `Google Apps Script URL chưa được cấu hình.`

## Thêm Apps Script URL

1. Làm theo hướng dẫn trong `SETUP_GOOGLE_SHEETS.md`.
2. Sau khi deploy Google Apps Script thành Web App, copy URL kết thúc bằng `/exec`.
3. Dán URL thật vào `googleAppsScriptUrl` trong `config.js`.
4. Deploy lại landing page.
5. Gửi một email test và kiểm tra sheet `Leads`.

Không đặt API key, credential hoặc Google Sheets API trực tiếp trong frontend.

## Thay ảnh bìa

Nếu có ảnh bìa thật, đặt file tại:

```text
assets/cover.webp
```

Website sẽ tự ưu tiên ảnh này. Nếu file chưa tồn tại, website hiển thị mockup bìa bằng HTML/CSS.

## Deploy lên Cloudflare Pages

1. Tạo repository chứa toàn bộ thư mục này.
2. Vào Cloudflare Pages và chọn repository.
3. Build command: để trống.
4. Build output directory: `/` hoặc để mặc định theo giao diện Cloudflare.
5. Deploy.
6. Sau khi có domain thật, có thể cập nhật `sitemap.xml` bằng URL tuyệt đối.

## Deploy lên GitHub Pages

1. Đưa các file lên repository GitHub.
2. Vào Settings → Pages.
3. Source: Deploy from a branch.
4. Branch: chọn branch chứa `index.html`.
5. Folder: `/root`.
6. Save và chờ GitHub Pages xuất bản.

## Kiểm tra mobile

Mở DevTools của trình duyệt và kiểm tra các viewport:

- 360px
- 390px
- 768px
- 1024px
- 1440px

Cần kiểm tra: không có horizontal scroll, CTA full width trên mobile, form dễ nhập, menu đóng được bằng Escape, modal không tràn màn hình.

## Kiểm tra Google Sheets

Sau khi cấu hình Web App URL:

1. Mở landing page.
2. Gửi email test hợp lệ.
3. Kiểm tra sheet `Leads` có dòng mới.
4. Kiểm tra các cột UTM nếu mở URL có tham số như `?utm_source=test&utm_campaign=landing-test`.
5. Gửi lại cùng email trong vòng 24 giờ để xác nhận không tạo dòng trùng.

## Xuất Google Sheets sang Excel

Trong Google Sheets, chọn File → Download → Microsoft Excel `.xlsx`.
