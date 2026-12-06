# 03 · Công Nghệ Bên Trong / Tech Stack & Architecture — KURO OMAKASE v5.0

> Phân tích toàn diện kiến trúc full-stack, phiên bản thư viện thực tế, đường ống đồ họa Three.js 0-PointLight, chiến lược chống lag 60 FPS / SwiftShader, backend `.NET 10` Anti-Orphan và chuẩn bảo mật OWASP Strict CSP.

---

## 1. Danh Mục Phiên Bản Công Nghệ Thực Tế / Verified Tech Stack Matrix

| Tầng (Layer) | Công Nghệ & Phiên Bản Chính Xác | Vai Trò Trong Hệ Thống |
| :--- | :--- | :--- |
| **Frontend Core** | `React 19.0.0`, `React DOM 19.0.0`, `TypeScript 5.7.3` (`strict`, `noUncheckedIndexedAccess`) | Giao diện phản hồi đồng thời (`startTransition`, `useDeferredValue`, `lazy`, `Suspense`) |
| **Build & Styling** | `Vite 6.2.0`, `@vitejs/plugin-react 4.3.4`, `Tailwind CSS 4.0.14` (`@tailwindcss/vite`) | Đóng gói ESM, tách chunk thủ công (`manualChunks`), hệ thống biến CSS Sumi/Washi |
| **3D Graphics Engine** | `Three.js 0.187.0` (`@types/three 0.187.0`), WebGL2, Custom GLSL, PMREM IBL | Không gian 3D phòng Omakase Ginza, Living World actors, PBR thủ tục không cần file `.glb` |
| **Check-In QR & Audio** | `qrcode 1.5.4`, Native Web Audio API (`binchotanAudio.ts`) | Sinh SVG QR check-in offline và tổng hợp tiếng nổ than Binchotan thuần DSP |
| **Frontend Testing** | `Vitest 3.0.9` (runtime `3.2.7`) | Kiểm thử đơn vị, vét cạn 16 tổ hợp dị ứng, đối chiếu `tests/golden_vectors.json` |
| **Backend API** | `.NET 10` (`net10.0`), ASP.NET Core Minimal API, `TreatWarningsAsErrors=true`, `AnalysisLevel=latest` | 7 REST endpoints (`/health`, `/api/v1/*`), khóa tuyến tính `SemaphoreSlim`, RFC 9457 `ProblemDetails` |
| **Backend Testing** | xUnit + `WebApplicationFactory<Program>` | Kiểm thử tranh chấp đồng thời `10-way Task.WhenAll` (`1x 201 + 9x 409`) và Golden Vectors parity |
| **Edge & Persistence** | `Nginx 1.27` (`nginx.conf`), `PostgreSQL 16-alpine`, `Redis 7-alpine`, Docker Compose | Reverse proxy `/api/*`, Strict CSP headers, lộ trình lưu trữ giao dịch & bộ đệm đọc |

---

## 2. Sơ Đồ Kiến Trúc Toàn Hệ Thống / Full-Stack Architecture Blueprint

```text
+-----------------------------------------------------------------------------------+
|                        CLIENT SPA (React 19 + Vite 6 + Tailwind v4)               |
|                                                                                   |
|  [Eager Shell] Navbar (JPY/USD/VND/SGD, EN/VI, Sumi/Washi, Docs) + HeroSection    |
|       |                                                                           |
|       +-- [Chunk: three-stage] HinokiCounter3DStage (PERSISTENT, NEVER UNMOUNTS)  |
|       |      |-- ginzaSanctuary3d.ts (L-Slab, Shoji GLSL, 18+ InstancedMesh)      |
|       |      |-- livingOmakaseActors.ts (Itamae Kenji, Lady Aoi, Mr. Haruto)      |
|       |      |-- omakaseActivityDirector.ts (4-Phase 9s Choreography Clock)       |
|       |      +-- src/graphics/ (StudioStageRuntime, AtelierSoftboxPMREM, GLSL)    |
|       |                                                                           |
|       +-- [Lazy + IntersectionObserver DeferredStudioBand (rootMargin: 550px)]    |
|       |      |-- FloorplanSection          |-- SeasonalKaisekiBuilder             |
|       |      |-- KikisakeSommelierStudio   |-- OmakaseComparatorDrawer            |
|       |      |-- SeatHoldAndDossierStudio  |-- PrintableCalligraphyDossier        |
|       |      +-- ProjectDocsDrawer (Vite ?raw 4x .md + Pure JSX Renderer)         |
|       |                                                                           |
|       +-- [Dual-Mode API Adapter: src/engines/apiClient.ts]                       |
|              |-- Static Host (GitHub Pages): Bit-Exact Deterministic Twin         |
|              +-- Live Proxy (?api=live / Docker): HTTPS JSON -> /api/v1/*         |
+-----------------------------------------+-----------------------------------------+
                                          |
                                          v
+-----------------------------------------------------------------------------------+
|               NGINX 1.27 REVERSE PROXY (:8080, nginx.conf)                        |
|  OWASP Strict CSP | X-Frame-Options: DENY | nosniff | Gzip | Immutable /assets/   |
+-----------------------------------------+-----------------------------------------+
                                          | /api/v1/* & /health
                                          v
+-----------------------------------------------------------------------------------+
|                  .NET 10 MINIMAL API (backend/ :5080 -> :8080)                    |
|  AntiOrphanSeatAllocator | HinokiReservationStore (SemaphoreSlim + SHA-256 Key)   |
|  MenuCustomizationEngine (18-Course 2^4 Allergen) | ProvenanceSommelierService    |
+------------------------+----------------------------------------+-----------------+
                         |                                        |
                         v                                        v
          +-----------------------------+          +-----------------------------+
          |  PostgreSQL 16 (docker)     |          |  Redis 7 AOF (docker)       |
          |  Reservations & Idempotency |          |  Counter Availability Cache |
          +-----------------------------+          +-----------------------------+
```

---

## 3. Chiến Lược Tách Gói & Trải Nghiệm Tải Nhanh / Code-Splitting Strategy

Trong `vite.config.ts`, `modulePreload: false` được kết hợp với chiến lược phân tách `manualChunks` rõ ràng:
- **`react`**: `react`, `react-dom`, `scheduler` (cache dài hạn độc lập).
- **`three-stage`**: `three`, `src/graphics/*`, `ginzaSanctuary3d.ts`, `HinokiCounter3DStage.tsx` (tải bất đồng bộ qua `React.lazy` trong `HeroSection.tsx`).
- **`workbench-deep`**: Toàn bộ 6 phân khu chuyên sâu dưới trang, `qrcode`, `dijkstrajs` và thư mục `src/engines/*`.
- **`ProjectDocsDrawer`**: Chunk độc lập được sinh tự động cho trình đọc tài liệu và 4 file `.md?raw`, chỉ tải khi người dùng nhấp nút `Docs`.
- **`DeferredStudioBand` (`src/App.tsx`)**: Các phân khu từ Module 02 đến Module 06 chỉ mount khi cuộn vào vùng đệm `IntersectionObserver({ rootMargin: '550px 0px' })` hoặc khi người dùng bấm nhảy mục từ Navbar, giảm thiểu chi phí dựng DOM ban đầu.

---

## 4. Kiến Trúc Đồ Họa 3D, Zero-PointLight & Chống Lag 60 FPS / SwiftShader

### 4.1 100% Procedural Geometry, PBR Foundry & Custom GLSL (`ginzaSanctuary3d.ts` + `src/graphics/`)
Hệ thống không phụ thuộc bất kỳ file tài sản 3D nặng nào từ bên ngoài (0 `.glb`, 0 `.hdr` CDN):
- **Hình khối thủ tục chính xác**: Mặt quầy Kiso Hinoki hình chữ L bằng `ExtrudeGeometry` có vát mép và chuẩn hóa UV 3 mặt (`tri-planar UV normalization`) giữ vân gỗ thẳng đều trên cả mặt bàn và cạnh đứng; đĩa gốm Bizen, bình rượu `Tokkuri`, chén `Ochoko`, ấm `Tetsubin`, chụp đèn đồng xoay tiện bằng `LatheGeometry`; lát cá `neta` biến dạng đỉnh thủ tục tạo độ cong tự nhiên trên nắm cơm `shari`.
- **Kết cấu PBR sinh trên Canvas (`proceduralPbrFoundry.ts` + `ginzaSanctuary3d.ts`)**: Gỗ kiến trúc, bê tông, đá travertine, kim loại xước, hạt cơm giấm đỏ `Akazu Shari`, men tro gốm `Bizen`, cuộn thư pháp `Kakejiku` (`一期一会`) và bề mặt lát cá `paintDynamicNetaCanvas` vẽ lại theo thời gian thực khi kéo thanh trượt `Jukusei` hay khò than `Binchotan`.
- **Custom GLSL Shaders**:
  - `ShojiBacklitWashiGLSL`: Mô phỏng thớ giấy dâu `kozo` hai chiều, quầng đèn lồng phía sau và bóng lá trúc đung đưa theo `uTime`.
  - `PendantLightConeGLSL`: Nón sáng mềm Fresnel phụ thuộc góc nhìn `pow(abs(dot(N, V)), 1.65)` với hạt bụi ánh sáng trôi nhẹ.
  - `BinchotanEmberGlowGLSL`: Hiệu ứng rãnh nứt than trắng chuyển sắc từ tro đen -> đỏ thẫm -> hổ phách -> trắng nóng theo `uHeatBoost`.
  - Bổ sung thư viện `InteriorParallax`, `SectionCutaway`, `VolumetricField` từ `src/graphics/glslShaderLibrary.ts`.

### 4.2 Kỷ Luật 0 PointLight & InstancedMesh Batching
- **Tuyệt đối 0 `THREE.PointLight`** trong toàn bộ cảnh 3D (tránh chi phí tính toán đèn điểm trên từng pixel fragment shader gây nghẽn SwiftShader và GPU tích hợp).
- Thay vào đó, ánh sáng sử dụng chính xác **1 `HemisphereLight` + 2 `DirectionalLight`** kết hợp môi trường phản xạ IBL nướng sẵn một lần **`AtelierSoftboxPMREM`** (`proceduralPmrem.ts`) và các mesh phát xạ/cộng màu (`AdditiveBlending`) cho đèn thả, quầng khò than và ánh vàng chúc rượu.
- **Gom lô `InstancedMesh`**: Nan tường gỗ (`44`), thanh lưới `kumiko`, rèm `noren` và gia huy, lá thông (`28`) và hoa (`18`), chai rượu hầm Sake (`24`), thanh tiêu âm trần (`34`), 6 bộ đèn thả (dây/chụp/bóng/nón sáng), cục than trắng, thanh vỉ nướng (`6`), cùng toàn bộ 14 bộ đĩa, chén, đệm ghế, tựa lưng, chân và giằng ghế gỗ óc chó.

### 4.3 Bộ Điều Phối Chống Lag 3 Tầng GPU (`StudioStageRuntime` — `src/graphics/studioStageRuntime.ts`)

| Tầng GPU (`detectRenderTier`) | `maxDpr` | `shadowMapSize` | `enableBloom` | `minFrameIntervalMs` | Cơ Chế Tối Ưu Đặc Biệt |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`balanced-swiftshader`** (SwiftShader, llvmpipe, softpipe, swrast) | `0.85` | `512` (`PCFShadowMap`) | `false` | `115 ms` | Nhịp khung hình qua `setTimeout` sau 2 frame khởi động, `maxDt = 0.14s`, `fenceCapMs = 1600ms` |
| **Integrated GPU** (Intel UHD/Iris, Radeon Vega, Mali, Adreno) | `1.25` | `1024` (`PCFSoftShadowMap`) | `false` | `0 ms` (60 FPS) | Hạ DPR thích ứng mượt (`1.0 -> 0.85 -> 0.72`) nếu xuất hiện chuỗi khung hình chậm |
| **Discrete `high-gpu`** (RTX / RX / Apple Silicon) | `1.50` | `1024` (`PCFSoftShadowMap`) | `true` (0.5x half-res) | `0 ms` (60 FPS) | ACES Filmic HDR, `EffectComposer` + `UnrealBloomPass` bán phân giải tùy chọn |

**7 Cơ Chế Chống Lag Bổ Trợ Trong `StudioStageRuntime`**:
1. **On-Demand Shadow Baking**: `shadowMap.autoUpdate = false` trên mọi tầng GPU — chỉ nướng lại bản đồ bóng khi `invalidateShadows()` được gọi (không nướng lại 60 lần/giây khi xoay chuột).
2. **Zero-Allocation Scratch Pool (`StageScratchPool`)**: Cấp phát một lần duy nhất `vec3A..D`, `vec2A..B`, `mat4A..B`, `quatA`, `colorA..B`, `raycaster`, `box3A`, `frustumA` ngoài vòng lặp `requestAnimationFrame` để loại bỏ GC pause.
3. **220ms Passive Scroll-Burst GPU Yield**: Khi người dùng cuộn trang (`wheel` / `scroll` listener với `{ passive: true }`), nhường 100% băng thông compositor trong `220ms` giúp cuộn DOM cực mượt.
4. **Non-Blocking WebGL2 `fenceSync`**: Chặn tình trạng dồn hàng đợi lệnh GPU mà không làm treo luồng chính JavaScript.
5. **Modal & Off-Screen 0% GPU Pause**: Lắng nghe `IntersectionObserver`, `document.visibilitychange` và sự kiện tùy biến **`tvt:pause-bg-webgl`** (phát từ `App.tsx` và `ProjectDocsDrawer.tsx`) để dừng hoàn toàn vòng lặp WebGL khi mở ngăn kéo So sánh, Hồ sơ A4 hoặc Tài liệu Dự án.
6. **Shader Precompilation Lúc Rảnh**: Gọi `renderer.compile(scene, camera)` trong `requestIdleCallback` để cú nhấp chuyển góc máy/ánh sáng đầu tiên không bị khựng.
7. **Full GPU Resource Hygiene (`DisposableRegistry`)**: Theo dõi và giải phóng toàn bộ geometry, material, texture, PMREM target khi unmount.

---

## 5. Kiến Trúc Backend `.NET 10` & Bề Mặt REST API (`backend/`)

### 5.1 Thuật Toán Cấp Phát Ghế & Khóa Đồng Thời (`ADR-001` & `ADR-002`)
- **Tối ưu từ điển `AntiOrphanSeatAllocator`**: Xếp hạng mọi cụm ghế liền kề khả dụng $W_s = [s, s + k - 1]$ trên 14 ghế `S01`–`S14` theo thứ tự ưu tiên tuyệt đối:
  `min(CreatedOrphans)` -> `max(AverageChefProximity)` -> `max(BoundaryTouches)` -> `min(StartIndex)`.
- **Khóa tuyến tính `HinokiReservationStore`**: Bao bọc thao tác kiểm tra `Idempotency-Key`, tính hash SHA-256 payload, xác thực ghế và ghi nhận chỗ ngồi bên trong `SemaphoreSlim(1, 1)`. Trên môi trường nhiều replica (`docker-compose.yml`), mô hình ánh xạ 1:1 sang giao dịch `SERIALIZABLE` (`SELECT ... FOR UPDATE`) trên PostgreSQL 16 + chỉ mục duy nhất `(idempotency_key)` + bộ đệm đọc Redis 7.
- **Đối chiếu toán học đa ngôn ngữ (`tests/golden_vectors.json`)**: Khẳng định độ khớp tuyệt đối giữa Frontend Vitest (`wave11WorkbenchAndGolden.test.ts`) và Backend `.NET 10` xUnit (`GoldenVectorsParityTests.cs`) cho bảng giá 4 tiền tệ, bộ lọc chống ghế mồ côi, tổ hợp dị ứng và điểm ghép cặp hóa học Sake.

### 5.2 Danh Sách 7 REST API Endpoints (`Program.cs` & `docs/openapi.yaml`)

| Method | Endpoint | Chức Năng | Mã Phản Hồi |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Kiểm tra trạng thái dịch vụ, số ghế Hinoki (`14`) và số lượng neta Toyosu (`6`) | `200` |
| `GET` | `/api/v1/counter/layout` | Trạng thái trống/đã đặt theo ngày (`YYYY-MM-DD`) và 2 ca tối (`18:00`, `20:45`) | `200`, `400` |
| `POST` | `/api/v1/menu/customize` | Giải quyết thay thế 18 món theo 4 thẻ dị ứng, đồ thị vị giác & khóa `0.0% ABV` | `200`, `400` |
| `GET` | `/api/v1/provenance/catalog` | Danh mục 6 hải sản chuỗi lạnh Toyosu (`0.4°C–1.8°C`) & gói thuê trọn quầy | `200` |
| `POST` | `/api/v1/provenance/sake-pairing` | Chấm điểm tương thích Sake/Trà (`0–100`), đường cong `Jukusei` & tính phí Buyout | `200`, `400` |
| `POST` | `/api/v1/reservations/book` | Khóa ghế liền kề chống mồ côi nguyên tử (bắt buộc header `Idempotency-Key`) | `201`, `200` (replay), `400`, `409` |
| `GET` | `/api/v1/reservations/{confirmationCode}` | Tra cứu hồ sơ đặt chỗ Hinoki theo mã xác nhận | `200`, `404` |

---

## 6. Chuẩn Bảo Mật OWASP & Strict CSP (`index.html` + `nginx.conf`)

- **Content Security Policy (CSP) Nghiêm Ngặt**:
  ```text
  default-src 'self';
  script-src 'self';
  style-src 'self' 'unsafe-inline';
  font-src 'self' data:;
  img-src 'self' data: blob:;
  connect-src 'self' data: blob:;
  object-src 'none';
  base-uri 'self';
  ```
- **Chống XSS Tuyệt Đối**: Toàn bộ ứng dụng và trình đọc Markdown `ProjectDocsDrawer.tsx` render bằng **100% Pure React JSX** — tuyệt đối không dùng `dangerouslySetInnerHTML`, `innerHTML`, hay `eval`.
- **Hardening HTTP Headers tại Nginx (`nginx.conf`)**: `server_tokens off`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: geolocation=(), microphone=(), camera=()`.
- **Zero External Media / Tracking**: Hiệu ứng âm thanh khò than (`binchotanAudio.ts`), mã QR check-in (`qrcode`), kết cấu 3D PBR và môi trường ánh sáng PMREM đều được tổng hợp hoàn toàn cục bộ trên trình duyệt.
