# BetterSPICE Studio và Qoder

Giao diện Studio 1.3.0 dùng nền trắng ngà/xám trung tính, một màu nhấn xanh dương, thanh công cụ gọn và bảng chat riêng. Lựa chọn chủ đề được ghi nhớ. Có thể đổi trong **Hiển thị → Chủ đề**.

Nút mặt trăng/mặt trời cạnh **Qoder** chuyển nhanh giữa giao diện sáng và tối, bao gồm bảng chat, sơ đồ, đồ thị và thanh tiêu đề Windows. Chế độ đã chọn được lưu cho lần mở sau.

## Kết nối Qoder

1. Mở **Qoder** trên thanh công cụ.
2. Chọn **Mở tài khoản Qoder**, đăng nhập trên trang chính thức.
3. Tại **Account → Integrations**, tạo Personal Access Token phù hợp với tài khoản.
4. Dán token vào trường token trong BetterSPICE và lưu. Không gửi token vào cuộc trò chuyện.

Token được lưu trong Windows Credential Manager. Dòng “đã lưu tài khoản” chỉ xác nhận đã lưu trên máy; quyền dịch vụ được xác minh khi nhận được phản hồi Qoder thành công. Hạn mức và thời hạn token do Qoder quyết định. Token hết hạn cần được thay trong ứng dụng.

Đây là kết nối Qoder bằng SDK chính thức, không phải đăng nhập Google trực tiếp do BetterSPICE cung cấp. Runtime đi cùng bản cập nhật Windows đầy đủ; người dùng không cần cài CLI riêng.

## Dùng với sơ đồ mạch

Nhấn **Enter** để gửi; **Shift+Enter** để xuống dòng. Tin nhắn hiện ngay trong hội thoại, bên dưới là trạng thái làm việc và thời gian chờ. Khi có lỗi, nội dung được đưa lại vào ô nhập để chỉnh sửa hoặc gửi lại.

Trong bảng chat, chọn model ở hàng cuối ô nhập, cạnh gợi ý phím **Enter** và nút gửi. Danh sách được lấy từ SDK bằng tài khoản Qoder đã lưu; model bị vô hiệu hóa không thể chọn. **Tự động** dùng mặc định Qoder. Lựa chọn được ghi nhớ trên máy. Dùng nút tải lại để cập nhật danh sách; nếu model đã lưu không còn khả dụng, hãy chọn model khác hoặc Tự động. BetterSPICE không tự chuyển model đã chọn sang model khác khi gặp lỗi.

- Hỏi cách chọn linh kiện, đọc đồ thị hoặc yêu cầu đề xuất mạch.
- Chọn gửi kèm tóm tắt sơ đồ nếu muốn AI sửa mạch đang mở. Tùy chọn này cho phép gửi dữ liệu mạch tới Qoder.
- Kiểm tra đề xuất rồi chọn **Áp dụng vào sơ đồ**. Nếu mạch đã thay đổi trong lúc AI trả lời, cần tạo đề xuất mới.
- Đề xuất AI cần được kiểm tra kết nối và mô phỏng. Một câu trả lời thành công không đồng nghĩa mạch đã đúng điện học.
- **Cuộc trò chuyện mới** xóa lịch sử chat hiện tại trong bảng; không xóa mạch. **Ngắt kết nối** xóa token đã lưu trên máy.

## Phạm vi bản tích hợp

### Tạo mạch khi chưa chọn linh kiện

1. Mở sơ đồ trống và nhập yêu cầu về chức năng, ví dụ **“Tạo mạch đa hài hai LED, nguồn 5 V, nháy khoảng 1 Hz”**.
2. Qoder ưu tiên mẫu phù hợp trong hướng dẫn; nếu tự thiết kế, phải nêu cấu hình và các giả định. Không cần chỉ định từng linh kiện cho một yêu cầu thông dụng.
3. Kiểm tra chức năng, nguồn, giá trị và giới hạn mà Qoder nêu. Bấm **Áp dụng vào sơ đồ** để thực hiện thay đổi.
4. Rà soát nguồn/mass, cực tính, chân linh kiện và dây nối; chạy mô phỏng phù hợp bằng các công cụ của BetterSPICE. Với đa hài, cần quan sát dòng hai LED có các xung lặp lại lệch pha qua nhiều chu kỳ.

Tần số hay điện áp tính bằng công thức là dự đoán lý thuyết, chưa phải kết quả mô phỏng. Hãy chỉ rõ tải, công suất hoặc giới hạn quan trọng; AI cần hỏi lại khi thiếu thông tin quyết định thiết kế.

### Yêu cầu thao tác trên mạch đang mở

Ví dụ: **“Đổi R1 thành 2,2 kΩ”**, **“Thêm đầu đo điện áp tại OUT”**, **“Di chuyển R1 sang phải 4 ô”**. Bật **Gửi kèm tóm tắt sơ đồ** trước khi gửi. Tóm tắt có giới hạn số phần tử nên AI có thể cần hỏi thêm khi không thấy đủ dữ liệu.

Các thao tác được hỗ trợ: thêm linh kiện, nối dây, đặt nhãn nút, đổi thông số, di chuyển, xoay, lật, xóa phần tử được chỉ định và thêm đầu đo. AI chuẩn bị một nhóm thao tác; bạn bấm **Áp dụng vào sơ đồ** để thực thi. Nếu đã thay đổi mạch trong khi chờ, hãy gửi lại yêu cầu với tóm tắt mới. Không dựa vào lời “đã sửa” trong đoạn chat để xác nhận sơ đồ đã thay đổi.

### Tham khảo sơ đồ trên mạng

Panel hiện chưa có trình duyệt, công cụ tìm kiếm hay luồng gửi ảnh cho Qoder. Dán một URL không khiến AI đọc được trang đó. Bạn có thể cung cấp mô tả kết nối, giá trị và thông tin chân bằng văn bản; chỉ ghi nguồn đã thực sự cung cấp. Khả năng tự tìm datasheet/sơ đồ và tự chạy vòng kiểm tra mô phỏng vẫn cần được bổ sung trong phần mềm.

### Cập nhật file agent

Nguồn chính: [`hdann/qoder-agent/qoder-agent.md`](https://github.com/hdann/qoder-agent/blob/main/qoder-agent.md). Ứng dụng kiểm tra khi gửi yêu cầu chat, tối đa một lần mỗi 60 giây, lưu bản hợp lệ để dùng khi mất mạng. GitHub có thể có độ trễ bộ nhớ đệm. Không cần đăng xuất hoặc cài lại để nhận hướng dẫn mới.

Trên Windows, bản lưu nằm tại `%LOCALAPPDATA%\app.betterspice.desktop\qoder\qoder-agent.cache.md`. Không sửa bản cache để cập nhật lâu dài vì nó sẽ được tải lại từ nguồn. File agent là hướng dẫn hành vi, không phải huấn luyện trọng số mô hình.

### Kiểm tra phiên bản phần mềm

Bấm **Kiểm tra cập nhật** trên thanh trên cùng hoặc qua menu **Trợ giúp**. Hộp thoại kiểm tra nguồn phát hành đã cấu hình, hiển thị bản mới khi có gói phù hợp rồi hướng dẫn tải/cài và khởi động lại. Chỉ bản đã phát hành lên nguồn đó mới được phát hiện; sửa source hoặc file agent không tự tạo một bản phát hành. Lưu mạch trước khi cập nhật ứng dụng. Không cần gỡ bản cũ thủ công khi dùng bộ cài cập nhật tại chỗ tương thích.

### Dành cho người dựng bản Windows

Cần Node.js Windows x64 chính thức phiên bản 24 trở lên, Rust và các công cụ build của dự án. Chạy `npm --prefix ui ci`, rồi `scripts/prepare-qoder-runtime.ps1` để chuẩn bị runtime trước khi chạy Tauri build. Nếu `node.exe` trong PATH khác Node chính thức, truyền `-NodePath` trỏ tới bản Node đã được kiểm chứng. Script kiểm tra checksum Node và worker Windows x64. Các dependency/runtime cài từ nhà cung cấp không nằm trong Git; giữ giấy phép đi kèm và kiểm tra điều khoản phân phối trước khi phát hành bộ cài chứa SDK.

Qoder đưa ra văn bản hoặc các thao tác sơ đồ được BetterSPICE hỗ trợ. Bản này không cấp quyền chạy lệnh hệ thống, tự sửa file hay duyệt web qua công cụ của SDK. Các thao tác lên mạch đi qua phần kiểm tra và xác nhận của BetterSPICE.

Bộ SDK và runtime Qoder giữ giấy phép riêng của nhà cung cấp. Bộ đóng gói cục bộ không được xem là giấy phép phân phối lại công khai.
