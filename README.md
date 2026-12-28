# Quản lý bãi đỗ xe (prototype)

Prototype tương tác cho phần mềm quản lý một bãi đỗ xe: ghi nhận xe vào, tính phí và thu tiền khi xe ra, sơ đồ bãi, vé tháng, ca trực và đối soát, báo cáo, bảng giá, khu bãi, nhật ký và phân quyền.

Quy tắc nghiệp vụ, giá và số liệu đều là đề xuất hoặc dữ liệu mẫu, chưa được khách hàng xác nhận.

## Chạy thử

Mở `index.html` bằng trình duyệt. Không cần cài đặt gì. Có mạng thì trang tải phông chữ từ Google Fonts, không có mạng thì dùng phông hệ thống.

Tài khoản mẫu, hỏi mật khẩu người phụ trách:

| Tài khoản | Vai trò |
| --- | --- |
| `qlbai`, `admin` | Quản lý bãi, đủ mọi quyền |
| `gscasang`, `gscatoi` | Giám sát ca |
| `nvcong01`, `nvcong02` | Nhân viên cổng |
| `nvcong03` | Nhân viên cổng, đang bị khóa |

## Sửa mã

Sửa trong `src/`, không sửa trực tiếp `index.html`, rồi chạy:

```bash
bash build.sh
```

| File | Nội dung |
| --- | --- |
| `src/head.html` | Khung trang, màu sắc, CSS |
| `src/1-nen-tang.js` | Quyền, bảng giá, tính phí, dữ liệu mẫu, menu, hình vẽ bãi xe |
| `src/2-van-hanh.js` | Tổng quan, xe vào, xe ra và thu phí, xe trong bãi |
| `src/3-quan-ly.js` | Xuất CSV, hết phiên, quên mật khẩu, vé tháng, bảng giá, khu bãi, vai trò |
| `src/4-ca-bao-cao-nguoi-dung.js` | Ca trực, báo cáo, nhật ký, trợ lý, người dùng, đăng nhập |
| `src/tail.html` | Phần đóng trang |

## Giới hạn

- Không có máy chủ hay cơ sở dữ liệu. Tải lại trang là mất dữ liệu và đăng xuất.
- Đăng nhập và phân quyền chạy trong trình duyệt nên không có giá trị bảo mật. Hệ thống thật phải kiểm tra ở máy chủ.
- Camera, máy in, barie, thanh toán và trợ lý AI chỉ là giả lập.
