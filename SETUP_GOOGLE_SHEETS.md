# Kết Nối Google Sheets

Hướng dẫn này dành cho người không biết code. Website dùng Google Apps Script Web App làm endpoint để lưu email vào Google Sheets. URL thật chỉ có sau khi bạn tự deploy Apps Script, không thể tự bịa trước.

Nếu chưa có URL, website vẫn dùng được phương án Gmail dự phòng.

## Các bước thực hiện

1. Mở Google Sheets tại `https://sheets.google.com`.
2. Tạo bảng mới và đặt tên: `Leads - 79 Ý Tưởng Khởi Nghiệp`.
3. Trong bảng vừa tạo, chọn Extensions → Apps Script.
4. Xóa toàn bộ code mặc định trong Apps Script.
5. Mở file `apps-script/Code.gs` trong dự án này.
6. Dán toàn bộ nội dung của `apps-script/Code.gs` vào Apps Script.
7. Bấm Save.
8. Chọn Deploy → New deployment.
9. Chọn loại deployment là Web app.
10. Ở mục Execute as, chọn `Me`.
11. Ở mục Who has access, chọn `Anyone`.
12. Bấm Deploy.
13. Google có thể yêu cầu cấp quyền. Chọn tài khoản của bạn, cho phép Apps Script ghi vào Google Sheets và gửi email thông báo.
14. Copy Web App URL được tạo sau khi deploy. URL dùng cho website thường kết thúc bằng `/exec`.
15. Mở file `config.js`.
16. Dán URL thật vừa copy vào chuỗi rỗng sau `googleAppsScriptUrl:` trong `config.js`.
17. Lưu `config.js`.
18. Deploy lại landing page.
19. Mở landing page và gửi một email test.
20. Quay lại Google Sheets và kiểm tra sheet `Leads`. Nếu sheet chưa tồn tại, script sẽ tự tạo.
21. Kiểm tra email thông báo gửi tới `bietgicungshare@gmail.com` và bản sao gửi tới `tuandattforwork@gmail.com`.

## Lưu ý quan trọng

- Không dùng URL trong giao diện Apps Script khi chưa deploy Web App.
- Không dùng URL kết thúc bằng `/dev` cho website công khai.
- Không đặt API key hoặc credential bí mật vào `config.js`.
- Nếu form chưa gửi được, người mua vẫn có thể dùng nút mở Gmail và gửi nội dung `ok`.
- Nếu cùng một email gửi nhiều lần trong vòng 24 giờ, Google Sheets không tạo dòng trùng nhưng website vẫn báo thành công.
- Apps Script có giới hạn gửi email qua `MailApp`. Nếu vượt giới hạn, dữ liệu vẫn được lưu vào Google Sheets.
