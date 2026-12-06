# 04 · Kỹ Năng Kỹ Thuật Đã Dùng / Engineering Skills Matrix — KURO OMAKASE v5.0

> Hồ sơ năng lực Solution Architect & Senior/Master Full-Stack Engineer được chứng minh trực tiếp bằng mã nguồn thực tế, bài toán tối ưu, kiến trúc chịu tải và quy trình kiểm chứng đa tầng trong dự án `kuro-omakase`.

---

## 1. Kiến Trúc Hệ Thống & Xử Lý Đồng Thời / Solution Architecture & Concurrency

| Năng Lực Kỹ Thuật (Engineering Skill) | Áp Dụng Thực Tế Trong `kuro-omakase` | Mức Độ |
| :--- | :--- | :--- |
| **Tối Ưu Tổ Hợp Không Gian Chỗ Ngồi (Lexicographic Optimization)** | Thiết kế thuật toán `AntiOrphanSeatAllocator` tối thiểu hóa số ghế mồ côi, tối đa hóa tầm nhìn Bếp trưởng và tiếp xúc biên nhằm bảo vệ doanh thu nhà hàng trên quầy chữ L 14 ghế (`ADR-001`). | Master |
| **Kiểm Soát Tranh Chấp Tuyến Tính & Idempotency Protocol** | Áp dụng `SemaphoreSlim(1, 1)` + khóa `Idempotency-Key` băm SHA-256 phân biệt `201 Created`, `200 OK` replay (`X-Idempotency-Replayed: true`) và `409 Conflict` (`RFC 9457 ProblemDetails`), thiết kế sẵn lộ trình nâng cấp sang PostgreSQL `SERIALIZABLE` (`FOR UPDATE`) + Redis 7. | Master |
| **Kiến Trúc Đồng Nhất Hai Động Cơ (Dual-Engine Parity & Golden Vectors)** | Xây dựng `apiClient.ts` tự động chọn giữa Live `.NET 10` API và Deterministic Twin trên static host; khóa chéo bất biến toán học giữa TypeScript và C# thông qua `tests/golden_vectors.json`. | Master |
| **Ghi Chép Quyết Định Kiến Trúc & Hợp Đồng API (ADR & OpenAPI 3.1)** | Chuẩn hóa `docs/ADR-001`, `docs/ADR-002` và đặc tả hợp đồng `docs/openapi.yaml` (7 REST endpoints rõ ràng mã lỗi & schema). | Senior+ |

---

## 2. Đồ Họa 3D Thời Gian Thực, Toán Học & GLSL / Real-Time 3D Graphics & Shaders

| Năng Lực Kỹ Thuật (Engineering Skill) | Áp Dụng Thực Tế Trong `kuro-omakase` | Mức Độ |
| :--- | :--- | :--- |
| **Dựng Hình Thủ Tục & Chuẩn Hóa UV (Procedural Modeling)** | Tạo hình quầy Kiso Hinoki chữ L vát cạnh với tri-planar UV normalization, dao `Yanagiba`, bộ gốm Bizen/Tetsubin/Tokkuri/Ochoko bằng `ExtrudeGeometry` & `LatheGeometry`, biến dạng đỉnh lát cá `neta` trong `ginzaSanctuary3d.ts`. | Master |
| **Lập Trình Shader GLSL & IBL PMREM** | Viết shader tùy biến `ShojiBacklitWashiGLSL` (nhiễu thớ giấy dâu + bóng trúc lay động), `PendantLightConeGLSL` (Fresnel volumetric cone), `BinchotanEmberGlowGLSL` (vết nứt than trắng theo nhiệt), tích hợp `AtelierSoftboxPMREM` IBL. | Master |
| **Rigging Nhân Vật Phân Cấp & Đạo Diễn Trạng Thái (Living World Rig)** | Thiết kế cây xương phân cấp vai-khuỷu-bàn tay-đầu-mắt-lông mày cho `Itamae Kenji`, `Lady Aoi` (`S04`) và `Mr. Haruto` (`S08`); đồng bộ trọng số mượt theo hàm giảm chấn độc lập FPS `1 - exp(-k * dt)` từ `omakaseActivityDirector.ts`. | Master |
| **Raycasting, Hình Học Camera & Chống Xuyên Vật Thể** | Bắt sự kiện chọn 14 ghế và đĩa món ăn trong không gian 3D, tính tọa độ `Seat POV` động theo từng ghế và tự động ẩn nhân vật ngồi tại `S04`/`S08` khi camera vào đúng tầm mắt ghế đó. | Senior+ |

---

## 3. Kỹ Thuật Hiệu Năng Frontend & Anti-Lag WebGL / Performance Engineering

| Năng Lực Kỹ Thuật (Engineering Skill) | Áp Dụng Thực Tế Trong `kuro-omakase` | Mức Độ |
| :--- | :--- | :--- |
| **Điều Phối Tài Nguyên Đa Tầng GPU (`StudioStageRuntime`)** | Tự động phân loại phần cứng (`balanced-swiftshader` / GPU tích hợp / GPU rời `high-gpu`), thiết lập `0 PointLight`, `shadowMap.autoUpdate = false`, gom lô `18+ InstancedMesh` và hạ DPR thích ứng mượt mà. | Master |
| **Tối Ưu Bộ Nhớ Không Cấp Phát & Đồng Bộ WebGL2** | Dùng `StageScratchPool` cấp phát tĩnh ngoài `rAF`, chặn dồn lệnh GPU bằng `WebGL2 fenceSync`, nhường GPU `220ms` khi cuộn trang, dừng WebGL `0% GPU` qua bus `tvt:pause-bg-webgl` và giải phóng sạch tài nguyên bằng `DisposableRegistry`. | Master |
| **React 19 Concurrent Rendering & Vite Bundle Budgeting** | Kết hợp `startTransition`, `useDeferredValue`, `React.memo`, `React.lazy`, `IntersectionObserver` (`DeferredStudioBand`), CSS `content-visibility: auto` và `vite.config.ts` `manualChunks` giữ entry bundle cực gọn. | Senior+ |

---

## 4. Mô Hình Hóa Miền Nghiệp Vụ & Mô Phỏng Định Lượng / Domain Modeling & DSP

| Năng Lực Kỹ Thuật (Engineering Skill) | Áp Dụng Thực Tế Trong `kuro-omakase` | Mức Độ |
| :--- | :--- | :--- |
| **Mô Hình Hóa Sinh Hóa & Hóa Học Vị Giác** | Lập trình đường cong sinh học `Jukusei` (hàm tích lũy Umami IMP vs độ săn chắc kết cấu theo ngày ủ `Day 1–14`) và động cơ chấm điểm ghép cặp 4 trục `Kikisake-shi` (`Fat`, `Umami`, `Brine`, `Smoke`) kèm nhiệt độ phục vụ Sake/Trà (`5°C–50°C`). | Master |
| **Đảm Bảo An Toàn Tổ Hợp Dị Ứng (`2^4 = 16` Trạng Thái)** | Xây dựng luật thay thế ưu tiên ràng buộc kép (`shellfish_raw_fish`) kết hợp lớp hiệu chỉnh gia vị (`gluten`, `alcohol_free`), chứng minh toán học `0` dị ứng tồn dư và khóa `0.0% ABV` cho mọi tổ hợp. | Master |
| **Sổ Cái Tài Chính Đa Tiền Tệ & Tổng Hợp Âm Thanh Web Audio** | Tính toán tách bạch thực đơn, đồ uống, phụ thu, phí Tatami, `5%` phí phục vụ, `10%` VAT, `30%` cọc theo 4 ngoại tệ (`JPY/USD/VND/SGD`); tổng hợp âm thanh nổ than Binchotan thuần Web Audio (`BiquadFilter` bandpass + highshelf) không cần file âm thanh ngoài. | Senior+ |

---

## 5. Bảo Mật, UI/UX, Đa Ngôn Ngữ & Kiểm Chứng / Security, UX & QA Rigor

| Năng Lực Kỹ Thuật (Engineering Skill) | Áp Dụng Thực Tế Trong `kuro-omakase` | Mức Độ |
| :--- | :--- | :--- |
| **OWASP Strict CSP & Trình Đọc Markdown Thuần JSX (Zero-XSS)** | Cấu hình Strict CSP đồng bộ tại `index.html` và `nginx.conf` (`object-src 'none'`, `script-src 'self'`), xây dựng bộ phân tích Markdown sang thuần React JSX (`ProjectDocsDrawer.tsx`) với 0 `dangerouslySetInnerHTML`, 0 `innerHTML`, 0 `eval`. | Master |
| **Hệ Thống Thiết Kế Hai Chủ Đề, A11y & In Ấn A4** | Thiết kế bảng màu ngữ nghĩa Sumi Dark (`#0D0C0B`) & Washi Light (`#F6F1E7`) đạt độ tương phản HUD `>= 10:1`, hỗ trợ song ngữ `EN/VI`, hệ thống phím tắt bàn phím (`1-6`, `Space`, `R`, `L`, `?`, `Esc`) và bản in `@media print` khổ A4 cách ly hoàn toàn. | Senior+ |
| **Kiểm Thử Tự Động Toàn Diện & DevOps Đa Container** | Duy trì bộ kiểm thử Frontend Vitest (`135+` unit & property tests), Backend `.NET 10` xUnit (`TreatWarningsAsErrors=true`, kiểm thử race đồng thời 10 luồng `Task.WhenAll`), `docker-compose.yml` 4 dịch vụ và kiểm định hình ảnh Playwright headless SwiftShader (`1440x900` + `390x844`, `0px` overflow, `0` lỗi console). | Master |

---

## 6. Bảng Truy Vết Năng Lực Tới Mã Nguồn / Competency-to-Code Traceability

| Nhóm Kỹ Năng | Tệp Mã Nguồn Chứng Minh Trực Tiếp |
| :--- | :--- |
| **Anti-Orphan & Concurrency** | `backend/src/KuroOmakase.Domain/Services/AntiOrphanSeatAllocator.cs`, `HinokiReservationStore.cs`, `src/engines/hinoki3dEngine.ts`, `src/engines/apiClient.ts` |
| **Living World 3D & GLSL** | `src/engines/ginzaSanctuary3d.ts`, `src/engines/livingOmakaseActors.ts`, `src/engines/omakaseActivityDirector.ts`, `src/graphics/glslShaderLibrary.ts`, `src/graphics/proceduralPmrem.ts` |
| **60 FPS Anti-Lag Runtime** | `src/graphics/studioStageRuntime.ts`, `src/graphics/proceduralPbrFoundry.ts`, `vite.config.ts`, `src/App.tsx` |
| **Kaiseki, Jukusei & Sommelier** | `src/engines/pairingAllergenEngine.ts`, `src/engines/provenanceSommelierEngine.ts`, `src/engines/omakaseWorkbenchEngine.ts`, `src/engines/pricing.ts`, `src/engines/binchotanAudio.ts` |
| **UI/UX, Docs Reader & Print** | `src/components/HeroSection.tsx`, `Navbar.tsx`, `ProjectDocsDrawer.tsx`, `SeatHoldAndDossierStudio.tsx`, `PrintableCalligraphyDossier.tsx`, `src/index.css` |
| **Testing, Parity & Infra** | `tests/golden_vectors.json`, `src/engines/__tests__/*.test.ts`, `src/components/__tests__/projectDocs.test.ts`, `backend/tests/KuroOmakase.Api.Tests/*.cs`, `nginx.conf`, `docker-compose.yml` |
