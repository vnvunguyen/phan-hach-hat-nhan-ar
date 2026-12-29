# Phản ứng phân hạch hạt nhân (AR)

Mô phỏng thực tế ảo tăng cường phản ứng phân hạch uranium-235. Chạy ngay trên trình duyệt, không cần cài ứng dụng.

**Mở chương trình:** https://vnvunguyen.github.io/phan-hach-hat-nhan-ar/

**In thẻ AR:** https://vnvunguyen.github.io/phan-hach-hat-nhan-ar/the-ar.html

![Phân hạch một hạt nhân uranium-235](anh-minh-hoa.jpg)

## Tab 1: Một hạt nhân

Neutron chậm bay tới, hạt nhân bắt neutron, dao động, thắt lại rồi vỡ thành hai mảnh.

- Vẽ đủ 236 nucleon, đúng số proton và neutron của từng mảnh.
- Kéo thanh *Tiến trình* để tua tới, tua lui, hoặc chọn từng bước.
- Bốn cặp mảnh vỡ: Ba-141 + Kr-92, Ba-144 + Kr-89, Xe-140 + Sr-94, Cs-140 + Rb-93.
- Bảng bảo toàn số khối, điện tích và năng lượng tính từ độ hụt khối.

## Tab 2: Dây chuyền

Tới 300 hạt nhân. Từng neutron bay thẳng và chỉ gây phân hạch khi va vào uranium-235. Hệ số nhân neutron k không đặt trước mà đo từ mô phỏng.

| Thí nghiệm | Điều thấy được |
|---|---|
| Khối nhỏ | Neutron thoát ra ngoài nhiều, phản ứng thường tự tắt |
| Khối lớn | Phản ứng bùng nổ cho tới khi cạn nhiên liệu |
| Lò phản ứng | Thanh điều khiển hấp thụ neutron thừa, giữ k quanh 1 |

Học sinh tự đổi số hạt nhân, tỉ lệ uranium-235 và độ sâu thanh điều khiển.

## Xem AR

Bấm **Xem AR** rồi chọn:

1. **Đặt lên mặt bàn** (Android có ARCore, trình duyệt Chrome): quét mặt bàn, chạm để đặt mô hình. Nút này chỉ hiện trên máy hỗ trợ.
2. **Camera và thẻ AR** (cả iPhone): hướng camera vào thẻ đã in. Chưa có thẻ, mô hình hiện giữa khung hình và kéo để xoay.

Thẻ là ArUco số 1, dùng chung với các bài AR khác. Hình camera chỉ xử lí trên máy, không gửi đi đâu.

## Quy ước của mô hình

- Khối lượng nguyên tử lấy từ bảng AME2020. Năng lượng tính được là phần tỏa ra ngay, khoảng 173 đến 185 MeV. Cộng cả phóng xạ của mảnh vỡ thì được khoảng 200 MeV.
- Tốc độ hai mảnh theo bảo toàn động lượng và lực đẩy tĩnh điện. Thời gian được làm chậm rất nhiều.
- Ở tab Dây chuyền, hạt nhân được vẽ rất to và gần nhau, nên số hạt nhân cần để phản ứng tự duy trì không phải khối lượng tới hạn thật. Mỗi phân hạch cho 2 hoặc 3 neutron, trung bình 2,43.
- Mô hình không xét chất làm chậm neutron và coi uranium-238 bắt neutron dễ như uranium-235. Vì vậy tỉ lệ uranium-235 cần dùng cao hơn lò thật (khoảng 3 đến 5%).

## Chạy trên máy tính

Mở `index.html`, hoặc chạy `node serve.js` rồi vào http://localhost:8080 để dùng được camera. Kiểm tra tự động: `node kiem-tra.js`.

Thư viện đi kèm trong `lib/`: [three.js](https://threejs.org) (MIT) và [js-aruco2](https://github.com/damianofalcioni/js-aruco2); giấy phép nằm cùng thư mục.
