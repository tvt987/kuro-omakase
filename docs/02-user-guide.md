# 02 · Hướng Dẫn Sử Dụng / Interactive User Guide — KURO OMAKASE v5.0

> Hướng dẫn tương tác từng bước từ sân khấu 3D Living World **Itamae Kenji Live Counter** đến toàn bộ 6 phân khu nghiệp vụ: góc ngồi 10 ghế Hinoki POV, thực đơn Kaiseki 18 món, Radar Sake Kikisake-shi và khóa giữ chỗ 72 giờ (`HTTP 409 Guard`).

---

## 1. Thanh Điều Hướng Trên Cùng / Top Masthead Controls (`Navbar.tsx`)

Thanh điều hướng dính cố định ở mép trên (`56px`) cung cấp đầy đủ công cụ toàn cục mà không che khuất sân khấu 3D:

1. **Biểu trưng thương hiệu & Chế độ API (`LIVE API` / `DETERMINISTIC TWIN`)**:
   - Nhấp vào logo `KURO OMAKASE · GINZA HINOKI` để cuộn nhanh về đầu sân khấu 3D (`#top`).
   - Nhấp vào nhãn trạng thái bên cạnh để kiểm tra kết nối backend `.NET 10` (ở bản web tĩnh GitHub Pages, hệ thống vận hành ở chế độ `DETERMINISTIC TWIN` đồng nhất toán học 1:1).
2. **5 Liên kết nhảy phân khu nhanh**: `Counter Plan` (`Quầy 10 Ghế`), `Kaiseki Arc` (`Thực Đơn 18 Món`), `Sake Radar` (`Kikisake-shi Sake`), `Comparator` (`So Sánh 3x3`), `72h Hold` (`Giữ Chỗ 72h`).
3. **Chuyển đổi 4 loại tiền tệ**: Chọn tức thì giữa `JPY`, `USD`, `VND`, `SGD`. Toàn bộ bảng giá thực đơn, phụ thu, phí phục vụ, VAT và tiền cọc 30% cập nhật ngay lập tức.
4. **Song ngữ `EN / VI` & Chủ đề `Sumi / Washi`**:
   - Nhấp `EN` hoặc `VI` (hoặc nhấn phím `L`) để đổi toàn bộ giao diện và thông số ẩm thực giữa Tiếng Anh và Tiếng Việt.
   - Nhấp `Washi` / `Sumi` để chuyển đổi giữa chế độ **Sumi Đêm Than Trì (`#0D0C0B`)** và **Washi Giấy Gạo Ban Ngày (`#F6F1E7`)** — đồng thời tự động đồng bộ ánh sáng trong không gian 3D.
5. **Các ngăn kéo chuyên sâu**:
   - `Compare` (`So Sánh`): Mở ngăn kéo so sánh 3x3 mà **không hủy khung 3D nền**.
   - `Dossier` (`Hồ Sơ A4`): Mở bản in Thực Đơn Thư Pháp khổ A4 có mã QR check-in.
   - `Docs` (`Tài Liệu`): Mở trình đọc tài liệu kỹ thuật 4 tab ngay trong ứng dụng (tự động tạm dừng WebGL nền về 0% GPU trong lúc đọc).

---

## 2. Đạo Diễn Quầy Sống Itamae Kenji / Itamae Kenji Live Counter Choreography

Ở góc trên bên phải của sân khấu 3D là thanh **ITAMAE KENJI · LIVE COUNTER** (`living-course-director-bar`) điều khiển trực tiếp 4 pha biểu diễn Edomae (mỗi pha chuẩn `9.0 giây`, tổng vòng lặp `36 giây`):

| Pha | Nút Chọn (`EN` / `VI`) | Kanji | Chuyển Động Của Itamae Kenji & Hai Vị Khách VIP (`S04` & `S08`) |
| :--- | :--- | :--- | :--- |
| **01/04** | **Welcome Tea** / **Chào Trà Sencha** | `茶` | Bếp trưởng Kenji cúi chào nồng hậu sau phiến gỗ Kiso Hinoki; ấm gang `Tetsubin` tỏa 9 làn khói trà Uji Sencha bay xoáy; Lady Aoi (`S04`) và Mr. Haruto (`S08`) an tọa và nâng nhẹ chén trà ấm. |
| **02/04** | **Otoro Slice** / **Cắt Lát Otoro** | `鮨` | Bếp trưởng Kenji cầm lưỡi dao thép gương **Yanagiba** thực hiện đường cắt một nhịp mượt mà ngang khối cá `Otoro Saku` trên thớt `Manaita` và trượt miếng nigiri Otoro thứ 3 lên khay đá phiến đen `Slate Geta`; hai thực khách nghiêng mình với đũa gỗ mun sơn mài sẵn sàng. |
| **03/04** | **Binchotan Aburi** / **Khò Than Binchotan** | `炙` | Bếp trưởng đổi sang kẹp sắt **Hibashi** gắp viên than trắng **Kishu Binchotan** rực sáng áp sát lát cá, kích hoạt quầng sáng hổ phách ấm, 10 tia lửa nổi và tự động nâng mức khò `searProgress >= 72%` kèm đợt pháo than (`emberBurst`). |
| **04/04** | **Sake Toast** / **Nâng Chén Sake** | `酒` | Bếp trưởng Kenji gật đầu hãnh diện; Lady Aoi (`S04`) và Mr. Haruto (`S08`) xoay người hướng vào tâm quầy và đồng thời nâng cao chén sứ `ochoko` viền vàng lấp lánh ánh vàng ấm. |

**Mẹo điều khiển nhanh**:
- Nhấp trực tiếp vào bất kỳ nút pha nào để **khóa cố định pha đó** (tự động tắt `Auto`) nhằm quan sát chi tiết đường dao Yanagiba, vầng sáng Binchotan hay dáng nâng chén Sake.
- Nhấp lại nút **Auto** (`Tự Động`) màu xanh rêu để tiếp tục chu trình trình diễn tự động 4 pha liên tục.

---

## 3. Điều Khiển Sân Khấu 3D, Góc Máy & 10 Ghế Hinoki POV

### 3.1 Thanh Dock Dưới Đáy Sân Khấu 3D (`hero-bottom-dock`)
- **6 Góc Máy Quay (Camera Presets)**:
  1. `Master Wide` (`Toàn Cảnh`): Bao quát toàn bộ quầy Kiso Hinoki hình chữ L, Bếp trưởng và hai khách VIP.
  2. `Macro Plate` (`Cận Cảnh Đĩa`): Phóng cận cảnh đĩa gốm Bizen thủ công, vân mỡ `sashi` cá ngừ và lớp vỏ khò than (cũng có thể kích hoạt bằng cách nhấp trực tiếp vào đĩa món chính trong cảnh 3D).
  3. `Seat POV` (`Góc Ghế Ngồi`): Đặt tầm mắt thực khách ngay tại ghế đang chọn (`S01`–`S14`). **Lưu ý thông minh**: Khi chọn `Seat POV` cho ghế `S04` hoặc `S08`, nhân vật Lady Aoi / Mr. Haruto tự động ẩn đi để camera không bao giờ bị xuyên qua đầu nhân vật.
  4. `Sake Cellar` (`Hầm Sake`): Hướng máy quay về tủ rượu 24 chai Sake và hốc thư pháp `Tokonoma`.
  5. `Candlelight` (`Đêm Ánh Nến`): Tự động chuyển ánh sáng sang khung giờ ca đêm `20:45` ấm áp, tương phản cao.
  6. `Room Cutaway` (`Mặt Cắt 3D`): Góc nhìn kiến trúc cao toàn phòng thấy rõ cấu trúc chữ L và bố cục 14 ghế.
- **3 Tâm Trạng Ánh Sáng**: `Ginza 18:00`, `Candlelight Night`, `Washi Light`.
- **Chuyển Nhanh 18 Món (`< C11/18 · Otoro >`)**: Bấm `<` hoặc `>` để duyệt qua toàn bộ 18 món trong thực đơn Kaiseki; hình khối đĩa 3D, số ngày ủ tối ưu và nhiệt độ Sake đề xuất sẽ tự động cập nhật theo món đang chọn.
- **Tương tác chuột trực tiếp**: Kéo chuột trái để xoay góc nhìn tự do quanh góc máy hiện tại; di chuột hoặc nhấp thẳng vào các ghế gỗ óc chó trên quầy 3D để chọn ghế (raycasting).

### 3.2 Thanh Kiểm Tra Bên Phải (`hero-inspector-rail`)
- **Ma trận 10 Ghế Quầy Hinoki (`S01`–`S10`)**: Nhấp vào từng ô `S01`–`S10` để đổi ghế tức thì và xem 3 chỉ số đo đạc trực tiếp:
  - **Tầm nhìn lưỡi dao (`Sightline`)**: Đạt đỉnh `100%` tại ghế `S06` (chính diện Bếp trưởng) và `98%` tại `S07`, giảm dần về cánh bếp than `S01` (`74%`) và cánh chữ L `S14` (`68%`).
  - **Âm học quầy (`Acoustics`)**: Đo chính xác độ tĩnh lặng từ `39.2 dB` gần bếp than đến `34.0 dB` tại hốc Shoji riêng tư.
  - **Khoảng cách tới thớt Bếp trưởng (`Chef Dist`)**: Từ `0.82m` (trao tay trực tiếp) đến `3.45m`.
  - Nhấp **Enter Sxx Seat POV** (`Vào Góc Ngồi Thực Tế`) để chuyển ngay camera về đúng tầm mắt ghế đó.
- **Thanh Trượt Ủ Khô Sinh Học `Jukusei Aging` (`Day 1` -> `Day 14`)**: Kéo từ ngày 1 đến ngày 14 để quan sát chỉ số Inosinate Umami (`IMP mg/100g`), giai đoạn chín (`Fresh Rigor` -> `Developing` -> `Peak Umami` -> `Concentrated`) và màu sắc vân mỡ trên lát cá 3D thay đổi trực tiếp.
- **Nút Khò Than Binchotan (`Binchotan Sear`)**: Mỗi lần nhấn tăng mức áp than thêm `+32%` (tối đa `100%`), vẽ lại lớp vỏ caramel hóa trên bề mặt cá và phóng đợt tia lửa than trắng; nhấn nút đặt lại bên cạnh để khôi phục lát cá tươi.
- **Khối Khóa Nhanh 72h**: Hiển thị tổng tiền ước tính (đã gồm thuế & phí), đồng hồ đếm ngược nếu đang có mã giữ chỗ, nút **Lock 72h Seat Hold (409)**, nút **Compare 3x3** và **A4 Calligraphy**. (Có thể thu gọn thanh bên bằng nút `>` để mở rộng tối đa sân khấu 3D.)

---

## 4. Quy Trình Đặt Bàn & Trải Nghiệm 5 Phân Khu Dưới Trang

### Bước 1 — Sơ Đồ Quầy 14 Ghế & Ca Phục Vụ (`#floorplan`)
- Chọn ngày trong 14 ngày tới và chọn 1 trong 2 ca tối: **Ca 1 (`18:00`)** hoặc **Ca 2 (`20:45`)**.
- Điều chỉnh số lượng thực khách (`1–6 khách`), nhấp chọn ghế trên sơ đồ hoặc dùng nút **Tự động gợi ý ghế tối ưu** (đảm bảo liền kề, không tạo ghế mồ côi). Với nhóm từ 4 khách trở lên có thể chọn phòng **Tatami riêng** (`S11`–`S14`).
- Nhấp nút **Xem góc nhìn 3D Seat POV** ngay trên sơ đồ để nhảy ngược lên sân khấu 3D kiểm chứng góc ngồi.

### Bước 2 — Thiết Kế Thực Đơn 4 Mùa & Kiểm Tra Dị Ứng 18 Món (`#kaiseki-builder`)
- Chọn 1 trong 4 thực đơn theo mùa (`Autumn Matsutake`, `Winter Hon-Maguro Shun`, `Spring Sakura-Dai`, `Executive Bespoke Grand Table`) và tùy chọn thêm tối đa 4 món phụ thu cao cấp (`Bafun Uni Half-Box`, `Oma Kama-Toro`, `Perigord Black Truffle`, `A5 Miyazaki Cut`).
- Bật bất kỳ tổ hợp nào trong 4 thẻ dị ứng:
  - `SHF`: Không hải sản vỏ cứng / nhum biển.
  - `RAW`: Không cá sống / chuẩn an toàn thai kỳ (100% chế biến chín kỹ).
  - `GLU`: Không gluten / chỉ dùng nước tương Tamari ủ tuyết tùng 3 năm.
  - `ZPF`: Không cồn **0.0% ABV** (tự động loại bỏ rượu/mirin trong sốt và khóa gói đồ uống sang `Kyoto Single-Estate Tea Flight`).
- Quan sát đồ thị SVG 4 trục (`Umami`, `Fat`, `Acid`, `Aroma`) của 18 món và nhấp **Inspect in 3D** ở bất kỳ món nào để đưa món đó lên đĩa gốm Bizen 3D ở chế độ `Macro Plate`.

### Bước 3 — Phòng Thử Rượu Kikisake-shi & Đường Cong Jukusei (`#sommelier-studio`)
- Chuyển đổi giữa **Artisanal Sake** và **Rare Japanese Tea (0.0% ABV)** để xem đa giác Radar 4 trục đối chiếu món ăn với chai rượu/trà đạt điểm tương thích cao nhất (`0–100`).
- Tinh chỉnh 4 thanh trượt hóa học (`Fat Richness`, `Umami Intensity`, `Brine / Delicacy`, `Smoke / Char`) và chọn 1 trong 6 hải sản Toyosu để xem đường cong `Jukusei` (Umami IMP vs Độ săn chắc).
- Nhấp **Sync Sake Temp to 3D** để đẩy nhiệt độ phục vụ (`5°C–50°C`) lên sân khấu 3D và xoay camera sang `Sake Cellar`.

### Bước 4 — So Sánh 3x3 & Khóa Giữ Chỗ 72 Giờ (`#comparator-band` & `#hold-dossier`)
- Trong **Comparator (`#comparator-band`)**, so sánh song song 3 thực đơn mùa và 3 hành trình đồ uống, sau đó bấm áp dụng trực tiếp.
- Trong **72h Seat Hold & Dossier (`#hold-dossier`)**:
  1. Nhập thông tin khách (`Họ tên`, `Email`, `Số điện thoại`, `Dịp đặc biệt`, `Ghi chú`).
  2. Nhấp **Lock 72h Seat Hold**: Hệ thống sinh `Idempotency-Key` duy nhất, chạy kiểm tra chống ghế mồ côi và trả về **`201 Created`** kèm mã xác nhận (`KURO-MMDD-XXXX`) cùng đồng hồ đếm ngược 72 giờ (`72:00:00`). Nhấn lặp lại với cùng khóa sẽ trả về **`200 OK` (Idempotent Replay)** mà không khóa trùng ghế.
  3. Nhấp **Simulate 409 Conflict**: Mô phỏng một thực khách tranh chấp đặt vào ghế đang bị khóa hoặc tạo lỗ trống 1 ghế mồ côi (`S02–S03` bỏ trống `S01`), nhận phản hồi **`HTTP 409 Conflict`** kèm danh sách ghế thay thế hợp lệ (`suggestedSeats`).
  4. Nhấp **Export JSON**, **Export Markdown**, hoặc **Open A4 Calligraphy Dossier** để xem/in bản thực đơn thư pháp có mã QR check-in.

---

## 5. Bảng Phím Tắt Nhanh / Studio Keyboard Shortcuts

| Phím Tắt | Chức Năng (VI) | Function (EN) |
| :--- | :--- | :--- |
| `1` – `6` | Cuộn nhanh tới 6 phân khu Workbench (`#top` đến `#hold-dossier`) | Jump across all 6 Workbench Studios |
| `Space` | Tạm dừng / Tiếp tục chuyển động sân khấu 3D | Play / Pause 3D Counter animation |
| `R` | Đặt lại góc máy quay 3D về `Master Wide` | Reset 3D Camera & Orbit |
| `L` | Đổi nhanh ngôn ngữ `EN / VI` | Toggle English / Vietnamese |
| `?` | Mở / Đóng bảng chú giải phím tắt ở góc dưới phải | Toggle Shortcut Legend |
| `Esc` | Đóng bảng phím tắt, ngăn kéo tài liệu hoặc hộp thoại đang mở | Close active modal / drawer |
