# Đàn Cá Neon

Đàn cá mini bơi ngay trên màn hình máy tính, chạy trên **Windows** và **macOS**. Cửa sổ trong suốt, chuột bấm xuyên qua cá nên vẫn làm việc bình thường.

*A tiny school of fish (or swallows) that swims across your desktop, for Windows and macOS.*

![Ninja và Spider-Man](docs/nhan-vat.png)

![Bảng tùy chọn](docs/bang-tuy-chon.png)

## Có gì

- 5 loại đàn: cá bảy màu (12 họa tiết), cá neon, trộn hai loại, cá vây dài dạ quang hoặc gold, chim én.
- Bơi theo đàn, lâu lâu tự xếp hình thoi, trái tim, chữ V, hình tròn, tam giác, ngôi sao.
- Lắc chuột để rắc thức ăn, vẽ vòng tròn để gọi cá lại, dán cục mồi cho cá rỉa.
- Nhân vật, chọn vào thì cá nghỉ:
  - **Ninja** chạy vòng quanh bốn cạnh màn hình, leo cả tường lẫn trần, nhảy qua lại: lộn nhào, chém, ném phi tiêu, biến khói, phân thân.
  - **Spider-Man**, võ sĩ đu tơ: bám nhiều sợi cùng lúc, giăng mạng rồi bắn mình đi, lâu lâu ngồi xích đu tơ thả xuống trêu con trỏ hoặc dùng võng tơ cứu Mây, ôm cô ấy đu qua, hạ xuống an toàn rồi vẫy chào.
  - **Đấu Người Nhện**: Ninja và Người Nhện đánh trực tiếp trên desktop trong suốt, không dựng sân đấu hay che nền màn hình. Người Nhện bắn tơ kéo/trói Ninja, căng lưới đỡ kiếm, đu né và rượt đuổi trên không qua vùng màn hình; Ninja thế thân và phân thân; hai bên thay nhau thắng.
- Chế độ **Không làm phiền**: đàn cá và nhân vật tránh xa con trỏ.
- Bảng tùy chọn nhỏ gọn: bấm là đổi ngay, kéo để chỉnh số lượng và kích thước.

## Cài đặt

### Cách 1: tải bản đóng gói

Mở trang [Releases](../../releases) và tải file cho máy của bạn. Chưa có bản nào ở đó thì vào thẻ [Actions](../../actions), mở lần chạy `build` mới nhất và tải ở mục **Artifacts** (cần đăng nhập GitHub).

- **Windows:** chạy file `.exe`. Nếu Windows hiện cảnh báo SmartScreen, bấm **More info** rồi **Run anyway**.
- **macOS:** mở file `.dmg` (`arm64` cho chip Apple, `x64` cho chip Intel), kéo ứng dụng vào Applications.

Ứng dụng chưa được ký bằng chứng chỉ của Apple, nên lần đầu macOS có thể chặn. Khi đó mở Terminal và chạy:

```bash
xattr -cr "/Applications/Đàn Cá Neon.app"
```

### Cách 2: chạy từ mã nguồn

Cần [Node.js](https://nodejs.org) 20 trở lên.

```bash
git clone https://github.com/Mai-Thanh-Thuan-15-4-2/master_fisssh.git
cd master_fisssh
npm install
npm start
```

Trên Windows, `npm run shortcut` tạo shortcut ngoài Desktop.

## Sử dụng

Bấm biểu tượng cá để mở bảng tùy chọn: cạnh đồng hồ trên Windows, trên thanh menu ở macOS. Bấm chuột phải vào biểu tượng để tạm ẩn hoặc thoát.

| Phím tắt Windows | Phím tắt macOS | Việc |
|---|---|---|
| `Ctrl+Alt+C` | `Control+Option+C` | Đổi đàn |
| `Ctrl+Alt+D` | `Control+Option+D` | Bật, tắt Không làm phiền |
| `Ctrl+Alt+B` | `Control+Option+B` | Dán cục mồi tại con trỏ (giữ chuột trái để kéo đi) |
| `Ctrl+Alt+H` | `Control+Option+H` | Xếp hình, bấm tiếp để đổi hình |
| `Ctrl+Alt+N` | `Control+Option+N` | Ra chiêu: ninja phân thân, Spider-Man thả dây trêu, trận đấu vào thẳng hồi phân thân |

## Phát triển

| Lệnh | Việc |
|---|---|
| `npm start` | Chạy ứng dụng |
| `npm run selftest` | Tự kiểm tra trong ứng dụng thật rồi thoát (tắt bản đang chạy trước) |
| `npm run test:rescue` | Kiểm tra một Người Nhện, chuỗi giải cứu và xuất video xem thử |
| `npm run test:duel` | Kiểm tra đánh trên desktop trong suốt, hai kết cục và đổi chế độ |
| `npm run web` | Xem thử đàn cá trong trình duyệt ở http://localhost:5177 |
| `npm run dist` | Đóng gói cho hệ điều hành đang dùng, kết quả nằm trong `dist/` |

- `main.js`: cửa sổ, biểu tượng khay, phím tắt, bảng tùy chọn.
- `renderer/app.js`: cách đàn bơi, xếp hình, ăn mồi, tránh chuột.
- `renderer/neon.js`: bộ vẽ WebGL2. `guppy.js`, `longfin.js`, `swallow.js`: nét vẽ từng loài.
- `renderer/ninja.js`, `renderer/spider.js`: tạo hình các nhân vật.
- `renderer/web-hero.js`: chuyển động đu tơ và chuỗi cứu Mây của Spider-Man; `renderer/girl.js`: tạo hình và biểu cảm của Mây.
- `renderer/duel.js`: chuyển động, dây tơ và hiệu ứng đánh nhau trên desktop; `renderer/spider-combat.js`: tạo hình và thế đánh của Người Nhện.
- `renderer/panel.*`: bảng tùy chọn.

Phát hành bản mới: đẩy một thẻ phiên bản, GitHub tự đóng gói cho cả hai hệ điều hành và đưa lên Releases.

```bash
git tag v1.0.0
git push origin v1.0.0
```
