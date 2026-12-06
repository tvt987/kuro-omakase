# 01 · Tổng Quan Dự Án / Project Overview — KURO OMAKASE v5.0

> **Ginza-Kyoto 3D Hinoki Counter Sanctuary, Master Kikisake-shi Workbench & .NET 10 Anti-Orphan Reservation Platform**
> **Repository**: `kuro-omakase` | **Frontend**: React 19 + TypeScript 5.7 + Three.js 0.187 + Vite 6 + Tailwind CSS v4 | **Backend**: `.NET 10` Minimal API + PostgreSQL 16 + Redis 7

---

## 1. Tóm Tắt Điều Hành / Executive Summary

### Tiếng Việt
**Kuro Omakase v5.0** là một nền tảng phần mềm full-stack đẳng cấp kiến trúc giải pháp (Solution Architecture) mô phỏng trọn vẹn trải nghiệm vận hành và đặt chỗ của một nhà hàng Omakase phong cách Ginza-Kyoto cao cấp chỉ có **14 chỗ ngồi quanh quầy gỗ bách Kiso Hinoki nguyên khối hình chữ L** (`S01`–`S10` chính diện Bếp trưởng + `S11`–`S14` cánh chữ L / phòng Tatami riêng tư).

Khác với các website giới thiệu nhà hàng tĩnh thông thường, hệ thống kết hợp **không gian 3D thời gian thực 60 FPS ("Living World")** với **6 phân khu nghiệp vụ chuyên sâu (Workbench Studios)** và **động cơ backend `.NET 10` đồng nhất toán học (Dual-Engine Parity)**:
- Thực khách có thể quan sát trực tiếp **Bếp trưởng Itamae Kenji** thao tác cắt lát cá ngừ đại bụng Otoro bằng dao Yanagiba, áp than trắng Kishu Binchotan và đón tiếp hai vị khách VIP (**Lady Aoi** tại ghế `S04` và **Mr. Haruto** tại ghế `S08`) ngay trên quầy gỗ Hinoki 3D.
- Mọi thao tác chọn ghế, kiểm tra tầm nhìn lưỡi dao (`68%`–`100%`), đo độ yên tĩnh âm học (`34.0`–`39.2 dB`), điều chỉnh ngày ủ khô sinh học `Jukusei` (`Day 1`–`Day 14`), phối rượu Sake/Burgundy/Trà đạo, giải quyết tổ hợp dị ứng 18 món và khóa giữ chỗ 72 giờ (`HTTP 409 Conflict Guard`) đều hoạt động tức thì với độ chính xác kế toán 4 loại tiền tệ (`JPY`, `USD`, `VND`, `SGD`).

### English
**Kuro Omakase v5.0** is a production-grade full-stack culinary sanctuary and reservation engineering platform built around an ultra-intimate **14-seat single-slab L-shaped Kiso Hinoki counter** (`S01`–`S10` main counter span + `S11`–`S14` sommelier return wing / private Tatami sanctuary).

Rather than serving a static marketing page, Kuro Omakase unites a **persistent 60 FPS Living World 3D Ginza counter** with **6 synchronized operational workbench studios** and a **mathematically identical `.NET 10` Minimal API**:
- Guests experience live procedural Edomae theater led by **Itamae Kenji** alongside two articulated VIP diners (**Lady Aoi** at stool `S04` and **Mr. Haruto** at stool `S08`), transitioning smoothly across Welcome Tea, Otoro Slice, Binchotan Aburi, and Sake Toast.
- Every seat raycast, blade-sightline reading (`68%`–`100%`), acoustic reading (`34.0`–`39.2 dB`), `Jukusei` wet-aging curve (`Day 1`–`Day 14`), chemical Sake/Tea pairing score, 18-course compound allergen substitution, and atomic **72-hour seat hold with HTTP 409 conflict protection** runs with verified cross-language parity across TypeScript and `.NET 10`.

---

## 2. Bài Toán Nghiệp Vụ Thực Tế / Real-World Domain Problems Solved

| # | Bài Toán Thực Tế (Hospitality & Ops Pain Point) | Giải Pháp Kiến Trúc Trong Kuro Omakase |
| :--- | :--- | :--- |
| **1** | **Thất thoát công suất do ghế mồ côi (Single-Seat Orphan Gaps)**: Hơn 85% lượt đặt bàn Omakase là nhóm 2, 4 hoặc 6 khách với hóa đơn trung bình `7.8M–9.6M VND` (`$312–$384 USD`)/khách. Chỉ 1 ghế trống bị kẹt đơn lẻ làm mất `7.1%` năng lực phục vụ mỗi ca và gây lãng phí hơn `$1,500 USD/tuần` nguyên liệu cá đấu giá Toyosu. | Bộ cấp phát ghế liền kề chống mồ côi **Anti-Orphan Contiguous Allocator** (`AntiOrphanSeatAllocator.cs` + `hinoki3dEngine.ts`) từ chối các lựa chọn tạo lỗ trống 1 ghế bằng **`HTTP 409 Conflict`** kèm gợi ý cụm ghế tối ưu tầm nhìn không tạo ghế mồ côi. |
| **2** | **Tranh chấp đặt trùng ca cao điểm (Race Conditions & Double-Booking)**: Hai thực khách cùng giữ cụm ghế cuối cùng (`S13–S14`) hoặc retry mạng nhiều lần dễ gây đặt trùng ghế hoặc trừ cọc hai lần. | Cổng khóa tuần tự hóa tuyến tính **`SemaphoreSlim(1, 1)`** kết hợp giao thức **`Idempotency-Key` SHA-256** trả về `201 Created`, `200 OK` (`X-Idempotency-Replayed: true`), hoặc `409 Conflict` khi xung đột payload. |
| **3** | **Rủi ro dị ứng kép trên thực đơn 18 món (Compound Allergen Liability)**: Luật thay món đơn lẻ thất bại khi khách vừa dị ứng hải sản vỏ cứng (`shellfish`) vừa không ăn cá sống thai kỳ (`raw_fish`) hoặc kiêng cồn tuyệt đối (`alcohol_free`). | Bộ giải tổ hợp dị ứng xác định cho toàn bộ `2^4 = 16` tập con ràng buộc (`pairingAllergenEngine.ts` + `MenuCustomizationEngine.cs`), đảm bảo **0 chất gây dị ứng tồn dư**, giữ **>= 95.0% độ cân bằng hương vị** và tự động khóa **0.0% ABV** về hành trình Trà Đơn Vườn Kyoto. |
| **4** | **Độ bất định về vị trí ngồi & ghép cặp đồ uống (Pre-Visit Uncertainty)**: Khách VIP khó hình dung góc nhìn thực tế từ từng ghế tới thớt Bếp trưởng, độ chín sinh học cá ủ khô `Jukusei`, hay nhiệt độ phục vụ Sake (`Yukibie 5°C` đến `Atsukan 50°C`). | Sân khấu 3D **Seat POV** động theo từng ghế `S01`–`S14`, thanh trượt sinh hóa **Jukusei (`Day 1`–`Day 14`)** cập nhật trực tiếp vân mỡ & lượng `IMP (mg/100g)`, và **Radar 4 trục Kikisake-shi** tính điểm tương thích hóa học `0–100`. |

---

## 3. 6 Phân Khu Nghiệp Vụ Cốt Lõi / Six Synchronized Workbench Modules

1. **Module 01 — Persistent 3D Ginza Hinoki Sanctuary (`HeroSection.tsx` + `HinokiCounter3DStage.tsx`)**:
   - Không gian 3D kiến trúc phòng Omakase khép kín (phiến gỗ Kiso Hinoki chữ L vát cạnh, vách giấy Shoji xuyên sáng, bếp than trắng Kishu Binchotan, hầm rượu Sake & hốc Tokonoma treo bức thư pháp `一期一会`), **không bao giờ unmount** khi mở drawer hay chuyển phân khu.
   - Tích hợp **Living World Director** (4 nhịp trình diễn sống động của Bếp trưởng và thực khách VIP), 6 góc máy quay, 3 tâm trạng ánh sáng (`Ginza 18:00`, `Candlelight Night`, `Washi Light`), thanh trượt ủ khô `Jukusei` và nút khò than Binchotan tạo tia lửa trực tiếp.
2. **Module 02 — 2D/3D Counter Floorplan & Sightline/Acoustic Studio (`FloorplanSection.tsx`)**:
   - Đồng bộ hai chiều giữa sơ đồ 2D 14 ngày / 2 ca tối (`18:00` & `20:45`) và các ghế 3D `S01`–`S14`, kèm tự động chọn ghế chống mồ côi, quy tắc phòng Tatami riêng (miễn phí phụ thu `2,500,000 VND` với thực đơn `Kuro`), và nút nhảy tức thì lên góc nhìn 3D Seat POV.
3. **Module 03 — 4-Season Kaiseki & Compound Allergen Builder (`SeasonalKaisekiBuilder.tsx`)**:
   - Cho phép cấu hình 4 thực đơn theo mùa (`Autumn Matsutake` 16 món / `4.8M VND`, `Winter Hon-Maguro Shun` 18 món / `5.4M VND`, `Spring Sakura-Dai` 14 món / `3.8M VND`, `Executive Bespoke Grand Table` 20 món / `7.5M VND`), 4 món bổ sung thượng hạng (`Bafun Uni`, `Oma Kama-Toro`, `Perigord Black Truffle`, `A5 Miyazaki Chateaubriand`), đồ thị hương vị 4 trục (`Umami`, `Fat`, `Acid`, `Aroma`) và bộ lọc dị ứng 4 thẻ (`SHF`, `RAW`, `GLU`, `ZPF`).
4. **Module 04 — Master Kikisake-shi Sake & Burgundy Pairing Studio (`KikisakeSommelierStudio.tsx`)**:
   - Biểu đồ Radar SVG 4 trục so sánh vector hương vị món ăn với chai rượu/trà tối ưu, chuyển đổi `Artisanal Sake` vs `Rare Japanese Tea (0.0% ABV)`, chỉ số `Nihonshu-do (SMV)`, tỷ lệ mài gạo `Seimaibuai %`, đường cong sinh học `Jukusei` cho 6 loại hải sản Toyosu, và đồng bộ nhiệt độ rượu lên sân khấu 3D (`sake-cellar`).
5. **Module 05 — 3-Menu / 3-Pairing Side-by-Side Comparator (`OmakaseComparatorDrawer.tsx`)**:
   - So sánh song song tối đa 3 thực đơn mùa và toàn bộ 3 gói ghép cặp (`Junmai Daiginjo Grand Cru`, `Vintage Burgundy Hybrid`, `Kyoto Single-Estate Tea Flight`) theo thời gian thực, hỗ trợ cả chế độ dải nội tuyến và ngăn kéo trượt bên hông.
6. **Module 06 — Multi-Currency 72h Private Counter Hold & A4 Calligraphy Dossier (`SeatHoldAndDossierStudio.tsx` + `PrintableCalligraphyDossier.tsx`)**:
   - Khóa giữ chỗ 72 giờ chính xác (`72 * 60 * 60 * 1000 ms`) kèm bộ đếm ngược `HH:MM:SS`, nút giả lập tranh chấp **HTTP 409 Conflict**, chuyển đổi tức thì 4 tiền tệ (`JPY`, `USD`, `VND`, `SGD`), xuất hồ sơ JSON/Markdown và in thực đơn thư pháp khổ A4 có mã QR check-in SVG.

---

## 4. Dàn Nhân Vật Living World 3D / Living World 3D Cast

| Nhân Vật / Thực Thể (`livingOmakaseActors.ts`) | Vị Trí Trên Quầy 3D | Thiết Kế & Chuyển Động Có Khớp (Articulated Rig) |
| :--- | :--- | :--- |
| **Itamae Kenji** (`ItamaeKenji`) | Sau quầy Hinoki (`x=0.06, z=-0.84`) | Áo bếp trưởng trắng vạt chéo, khăn buộc đầu cotton `hachimaki`, đầu/mắt/lông mày 3D biểu cảm, hai tay có khớp vai-khuỷu cầm **dao Yanagiba thép gương** (pha `Otoro Slice`) hoặc **kẹp than Hibashi gắp than trắng Kishu rực lửa** (pha `Binchotan Aburi`). |
| **Lady Aoi** (`VipGuestLadyAoi`) | Ghế `S04` (`x=-1.30, z=1.18`) | Kimono lụa tối màu thắt đai vàng champagne `Obi` + nút `Otaiko`, búi tóc Kyoto cài trâm vàng-son `Kanzashi`, tay phải nâng chén sứ `ochoko` viền vàng chúc rượu, tay trái cầm đũa gỗ mun sơn mài. Tự động ẩn khi camera vào đúng `Seat POV S04`. |
| **Mr. Haruto** (`VipGuestMrHaruto`) | Ghế `S08` (`x=+1.30, z=1.18`) | Áo blazer than Ginza kèm áo len cổ lọ màu ngà và khăn túi vàng, nâng chén `ochoko` bằng tay trái hướng vào tâm quầy khi chúc rượu `Sake Toast`, cầm đũa sẵn sàng trong pha `Otoro Slice`. Tự động ẩn khi camera vào đúng `Seat POV S08`. |
| **Đạo Cụ Ẩm Thực & Khí Quyển** | Quầy gỗ Kiso Hinoki (`y=0.928..0.938`) | Khối cá ngừ `Otoro Saku` trên thớt gỗ `Manaita`, khay đá phiến `Black Slate Geta` với lá tre `sasa` và 3 miếng nigiri Otoro (miếng thứ 3 trượt mượt vào vị trí), ấm gang `Nambu Tekki Tetsubin` với 9 cụm khói hơi nước bay xoáy, quầng sáng khò than `Aburi` và 10 hạt tia lửa (hoàn toàn không dùng `PointLight`). |

---

## 5. Giá Trị Kinh Doanh & Hiệu Quả Kỹ Thuật / Business & Engineering ROI

- **Tối đa hóa doanh thu trên từng ghế (RevPASH Protection)**: Chặn triệt để lỗ trống 1 ghế mồ côi giúp bảo toàn công suất 14 ghế/ca và giảm lãng phí hải sản lạnh Toyosu (`0.4°C–1.8°C`).
- **Tính sẵn sàng 100% ở cả chế độ Live & Static Demo**: `apiClient.ts` tự động vận hành ở chế độ **Deterministic Twin** (0 lỗi fetch, 0 cảnh báo console) trên GitHub Pages và chuyển mượt sang **Live `.NET 10` API** khi triển khai qua Docker Compose / Nginx reverse proxy (`?api=live`).
- **Tài chính minh bạch đa tiền tệ**: Công thức nhất quán trên cả Frontend và Backend (`5%` phí phục vụ, `10%` VAT trên tổng sau phí phục vụ, `30%` đặt cọc giữ chỗ; tỷ giá quy đổi chuẩn `1 USD = 25,000 VND`, `1 JPY = 165 VND`, `1 SGD = 18,750 VND`) được kiểm chứng chéo qua `tests/golden_vectors.json`.
- **Chi phí vận hành GPU tối ưu & Trải nghiệm 60 FPS**: Kiến trúc **0 PointLight**, gom lô `InstancedMesh`, đổ bóng theo yêu cầu và tự động tạm dừng WebGL (`tvt:pause-bg-webgl`) giúp máy tính cấu hình phổ thông, laptop GPU tích hợp và trình duyệt headless SwiftShader đều vận hành mượt mà không giật lag.
