# BetterSPICE Việt hóa

**Vẽ mạch · Mô phỏng · Thiết kế cùng Qoder**

Giao diện Anh–Việt cho BetterSPICE, với không gian làm việc Studio và trợ lý AI hỗ trợ chỉnh sửa sơ đồ.

## Tải phần mềm

### [TẢI BẢN MỚI — STUDIO 1.3.0 CHO WINDOWS X64](https://github.com/hdann/BetterSPICE-Viet-Hoa/releases/download/v1.3.0-studio.1/BetterSPICE-1.3.0-Windows-x64-Studio-Qoder-Setup.exe)

### [TẢI BẢN CŨ — VIỆT HÓA 1.0.0 CHO WINDOWS X64](https://github.com/hdann/BetterSPICE-Viet-Hoa/releases/download/v1.0.0-vi.1/BetterSPICE-Viet-Hoa-1.0.0-Windows-x64-Setup.exe)

| Phiên bản | Nội dung | Chi tiết |
| --- | --- | --- |
| **1.3.0 Studio — mới nhất, bản xem trước** | Giao diện mới, Sáng/Tối, Qoder, chọn model và đề xuất sửa mạch | [Trang phát hành và checksum](https://github.com/hdann/BetterSPICE-Viet-Hoa/releases/tag/v1.3.0-studio.1) |
| **1.0.0 — bản cũ** | Bản Việt hóa trước Studio | [Trang phát hành](https://github.com/hdann/BetterSPICE-Viet-Hoa/releases/tag/v1.0.0-vi.1) |

[Xem tất cả phiên bản](https://github.com/hdann/BetterSPICE-Viet-Hoa/releases).

Hai nút trên tải **bộ cài `.exe`**, không phải thư mục mã nguồn. Bản 1.3.0 là bản xem trước để dùng thử và nhận phản hồi. Chưa cung cấp bộ cài Studio riêng cho macOS, Linux hoặc Windows ARM.

## Cài đặt hoặc nâng cấp

1. Tải bộ cài phiên bản bạn chọn ở trên.
2. Nếu BetterSPICE đang mở, lưu mạch rồi đóng ứng dụng.
3. Chạy bộ cài. Khi nâng cấp, chọn cùng thư mục đã cài; không cần gỡ bản cũ thủ công.
4. Mở **BetterSPICE Việt hóa** từ Desktop hoặc Start menu.
5. Nếu đang ở tiếng Anh, chọn **View → Language → Tiếng Việt**.

Giữ một bản cài chính để tránh mở nhầm. Mạch là các tệp riêng của bạn; nên sao lưu trước khi đổi phiên bản. Khi quay lại 1.0.0, một số tính năng mới có thể không được hỗ trợ, nên làm việc trên bản sao của mạch.

Bộ cài chưa ký số. Chỉ tải từ trang phát hành của repo này và đối chiếu SHA-256 khi cần xác minh nguồn.

### Kiểm tra tệp tải xuống

Bản mới có [SHA256SUMS.txt](https://github.com/hdann/BetterSPICE-Viet-Hoa/releases/download/v1.3.0-studio.1/SHA256SUMS.txt) đi kèm. Trong PowerShell:

```powershell
Get-FileHash .\BetterSPICE-1.3.0-Windows-x64-Studio-Qoder-Setup.exe -Algorithm SHA256
```

| Bộ cài | SHA-256 |
| --- | --- |
| Studio 1.3.0 | `ddd051304af3d96572296a2c3d58fb258d0b06df6ceb254ac04cb67a3d87be64` |
| Việt hóa 1.0.0 | `55c8d7dce5a727f845aa22dffc2955c1d7b90db699d197381be81c21c71dce39` |

## Có gì trong Studio 1.3.0?

- **Không gian làm việc mới:** nền trung tính, màu nhấn xanh dương, thư viện bên trái, vùng sơ đồ ở giữa và bảng Qoder riêng.
- **Sáng/Tối:** nút mặt trăng/mặt trời cạnh Qoder; lựa chọn được nhớ sau khi mở lại.
- **Chat Qoder:** kết nối tài khoản, chọn model, gửi bằng Enter, xuống dòng bằng Shift+Enter, hiện tin nhắn ngay và báo trạng thái xử lý.
- **Thao tác lên sơ đồ:** AI đề xuất thêm linh kiện, nối dây, đặt nhãn, đổi giá trị, di chuyển, xoay, lật, xóa phần tử được chỉ định và thêm đầu đo. Bạn duyệt rồi bấm Áp dụng.
- **Hướng dẫn agent cập nhật riêng:** cải thiện cách chọn cấu hình mặc định, rà soát chân, cực tính và kết nối mà không cần cài lại ứng dụng.
- **Công cụ điện tử của BetterSPICE:** sơ đồ tương tác, mô phỏng trực tiếp, phân tích bằng ngspice, thư viện linh kiện và mạch ví dụ.

## Bắt đầu với Qoder

### Kết nối tài khoản

1. Bấm **Qoder** trên thanh công cụ.
2. Mở trang tài khoản Qoder; tại **Account → Integrations**, tạo Personal Access Token phù hợp.
3. Dán token vào trường kết nối trong BetterSPICE rồi lưu.
4. Chọn **Tự động** hoặc model khả dụng ở hàng dưới ô nhập, cạnh nút gửi.

Runtime đi cùng bộ cài Windows mới, không cần tự cài Qoder CLI. Token lưu trong Windows Credential Manager; không gửi token vào đoạn chat. Quyền truy cập model, hạn mức và chi phí dịch vụ phụ thuộc tài khoản Qoder. Đây là kết nối bằng token, không phải nút đăng nhập Google trực tiếp trong BetterSPICE.

### Tạo mạch mới

Mở sơ đồ trống rồi nhập, ví dụ:

> Tạo mạch đa hài hai LED, nguồn 5 V, nháy khoảng 1 Hz. Chọn linh kiện phù hợp và nêu các giả định.

Qoder chuẩn bị đề xuất. Kiểm tra nội dung, bấm **Áp dụng vào sơ đồ**, rồi kiểm tra dây nối và chạy mô phỏng. Nếu không chỉ định linh kiện, Qoder ưu tiên mẫu phù hợp hoặc chọn giá trị hợp lý và giải thích giả định.

### Sửa mạch đang có

Bật **Gửi kèm tóm tắt sơ đồ** trước khi hỏi:

> Đổi R1 thành 2,2 kΩ và thêm đầu đo tại OUT.

Qoder cần dữ liệu thực tế về ID và tọa độ của mạch. Tóm tắt có giới hạn nên có thể cần bạn cung cấp thêm thông tin. Nếu mạch đổi trong lúc chờ, gửi lại yêu cầu để tránh áp dụng đề xuất cũ.

### Những việc Qoder chưa tự làm

Panel hiện chưa tự tìm sơ đồ trên web, đọc nội dung từ một URL, gửi ảnh cho AI hoặc nhận kết quả ERC/SPICE để tự sửa theo vòng lặp. Bạn có thể cung cấp mô tả kết nối và giá trị bằng văn bản. Một đề xuất hợp lệ không bảo đảm mạch đã hoạt động; cần kiểm tra và mô phỏng.

## Cập nhật ứng dụng và file agent

- **Ứng dụng:** tải bộ cài mới từ [Releases của bản Việt hóa](https://github.com/hdann/BetterSPICE-Viet-Hoa/releases). Nút **Kiểm tra cập nhật** đã có trong giao diện nhưng hiện dùng nguồn cập nhật BetterSPICE gốc; chưa tự phân phối riêng các bản Studio của repo này.
- **File agent:** tải từ [hdann/qoder-agent](https://github.com/hdann/qoder-agent/blob/main/qoder-agent.md) khi gửi yêu cầu chat, kiểm tra tối đa mỗi 60 giây. GitHub có thể mất thêm thời gian làm mới cache. Không cần đăng xuất hoặc cài lại để nhận hướng dẫn mới.

## Tài liệu và mã nguồn

| Nội dung | Liên kết |
| --- | --- |
| Hướng dẫn Studio và Qoder | [Kết nối, chọn model và sửa mạch](https://github.com/hdann/BetterSPICE-Viet-Hoa/blob/viet-hoa/docs/STUDIO-QODER.md) |
| Bắt đầu với BetterSPICE | [Getting Started](https://github.com/hdann/BetterSPICE-Viet-Hoa/blob/viet-hoa/docs/GETTING_STARTED.md) |
| Quy tắc giao diện | [Hệ thống thiết kế Studio](https://github.com/hdann/BetterSPICE-Viet-Hoa/blob/viet-hoa/docs/MACOS-DESIGN-SYSTEM.md) |
| Mã nguồn bản Việt hóa hiện tại | [Nhánh viet-hoa](https://github.com/hdann/BetterSPICE-Viet-Hoa/tree/viet-hoa) |
| Hướng dẫn agent và bài kiểm tra mạch mẫu | [Repo qoder-agent](https://github.com/hdann/qoder-agent) |
| Báo lỗi | [Mở issue](https://github.com/hdann/BetterSPICE-Viet-Hoa/issues) |

Khi báo lỗi, ghi phiên bản, các bước tái hiện và thông báo lỗi; có thể gửi mạch mẫu đã loại bỏ dữ liệu riêng. Không gửi token hay mật khẩu.

## Tác giả và giấy phép

Dựa trên **[BetterSPICE của Arwid Vasilev](https://github.com/arwidcool/BetterSPICE)**. Repo này bổ sung bản Việt hóa, giao diện Studio và tích hợp Qoder.

BetterSPICE dùng **AGPL-3.0 kèm Commons Clause**; xem [LICENSE](https://github.com/hdann/BetterSPICE-Viet-Hoa/blob/viet-hoa/LICENSE). Qoder SDK/runtime áp dụng [điều khoản riêng của Qoder](https://qoder.com/product-service); Node.js và các dependency giữ giấy phép tương ứng đi kèm.
