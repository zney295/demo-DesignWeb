# Theme Haravan responsive

## Bản đang dùng

- Nguồn chính là bản xuất `mc-v3_6a2d6edb8f6842cdbdb723f0d20da609.zip`. Mã chỉnh sửa nằm ở `haravan-theme/` và gói nhập Haravan nằm ở `output/mc-v4.zip`.
- Bản này áp dụng lại cách căn huy hiệu giỏ hàng, khung banner forest responsive và giới hạn lá rơi ở trang chủ. Template danh sách bộ sưu tập bỏ dòng placeholder hiện ra trên giao diện.
- Chạy `npm run build:preview` để dựng lại demo từ Liquid. Kiểm tra tại `http://127.0.0.1:4182`. Trang checkout mô phỏng dùng trường `cart.note` cho Tên Instagram. Nhãn, vị trí và kiểm tra bắt buộc trong checkout Haravan thật phụ thuộc cấu hình của shop.
- Khi có ZIP mới xuất từ Haravan, dùng ZIP mới làm nguồn chính, đối chiếu các chỉnh sửa đã duyệt và dựng lại demo từ theme đó.

## Lịch sử các bản trước

- Banner đầu trang dùng ảnh desktop/mobile từ cài đặt theme, tự dùng ảnh còn lại khi một trường để trống, bỏ slide không có ảnh. Ảnh đầu tải ưu tiên; các ảnh sau tải trì hoãn bằng trình duyệt.
- Banner co theo màn hình điện thoại, tablet, desktop và màn hình ngang thấp; ảnh phủ khung, không bị kéo méo. Desktop giữ chiều cao trong phần màn hình bên dưới header.
- New Arrivals dùng hai cột có thể co trên desktop, giữ slider có sẵn của Haravan trên điện thoại và tablet. Không thay ảnh sản phẩm bằng ảnh minh họa.
- Banner dưới thông thường giữ tỷ lệ ngang 16:9. Riêng ảnh forest-outfit được căn giữa trong khung 4:3 để lấy vùng ảnh thật giữa file dọc có viền sáng; chiều rộng tối đa 1280px và không vượt chiều cao viewport. Nơ rộng 88px trên điện thoại nhỏ, tăng theo màn hình lớn.
- Footer nằm cùng vùng sticky với nơ; thanh trắng và nơ tiếp tục ghim khi cuộn qua footer. Giữ cấu hình ảnh riêng theo từng loại trang và ảnh mobile riêng.
- Đo lại chiều cao header khi đổi kích thước màn hình, không ghi đè các thuộc tính style khác của body.
- Sửa khai báo padding không có selector trong SCSS trang nội dung và hai dấu chấm phẩy bị thiếu trong JavaScript sinh từ Liquid.

Các file thay đổi so với bản xuất: `assets/main.scss.liquid`, `assets/general.scss.liquid`, `assets/pages.scss.liquid`, `templates/index.liquid`, `layout/theme.liquid`, `snippets/banner-thanks.liquid`, `snippets/scripts.liquid`, `snippets/variable-element.liquid`, `snippets/product-loop-simple.liquid`, `config/settings_data.json`. Cấu hình chỉ đổi ảnh trang chủ, ảnh lá và bật/tắt dải ren; giữ nguyên dữ liệu sản phẩm và các tích hợp Haravan.

## Ảnh thu–đông và New Arrivals

Gói mới nhất là `output/haravan-theme-demo-layout-fix.zip`. Các gói `haravan-theme-autumn-winter.zip` và `haravan-theme-responsive.zip` là bản trước đó.

- Slider đầu trang, cả desktop và mobile: `leaves.jpg`, `park.jpg`, `bookshop_c8b4b40527f64af59a1a33748c04d08e.jpg`, đúng URL đã được chỉ định.
- Ảnh bên trái New Arrivals: áo len viền ren.
- Bốn ô Make it yours: trái trên wardrobe (cao), phải trên bookshop (thấp), trái dưới kitchen (thấp), phải dưới park (cao). Hai cột có cùng đáy. Tỷ lệ khung cao là 756:1034; khung thấp là 756:745. Thanh trắng BUY THIS OUTFIT và tim đỏ nằm dưới mỗi ảnh, luôn hiện trên máy tính và màn hình cảm ứng; nhấn mở popup outfit. Ảnh chính/hover dùng URL thật, không chờ thư viện lazyload thay placeholder.
- Ảnh hover: wardrobe → lockets, bookshop → kitchen, kitchen → wardrobe, park → leaves. Ảnh popup theo cùng bộ ảnh; liên kết nhóm sản phẩm của popup được giữ nguyên.
- Banner cuối trang chủ: `mandy-crimson-winter-forest-outfit-01.jpg`, giữ nơ và vùng sticky; khung 4:3 cắt phần viền sáng có sẵn trong file. Dùng URL gốc, không nén lại, không áp bộ lọc làm mờ hoặc kéo ảnh vượt chiều rộng gốc 1920px. Độ nét vẫn phụ thuộc ảnh nguồn và mật độ điểm ảnh màn hình.
- Hiệu ứng lá dùng `maple-leaf-red-brown.webp` trên CDN Haravan.
- Dải ren hồng bị tắt bằng `home_bannergif_show: false`.

Tám URL ảnh đang dùng đã được tải kiểm tra: HTTP 200, đúng định dạng và kích thước ảnh. Không đổi ảnh sản phẩm hoặc ảnh banner ở các trang khác. Ảnh lá là cấu hình trang trí dùng chung toàn website.

Ảnh trên thẻ New Arrivals dùng `src/srcset` thật; ảnh hover được tải trước để không bị trắng lúc rê chuột. Giữ nguyên các biến sản phẩm, biến thể, giá, trạng thái còn hàng và đường dẫn giỏ hàng. Các sản phẩm hiện có trên storefront chỉ có một ảnh mỗi sản phẩm, nên chưa thể đổi sang một ảnh sản phẩm khác khi hover; ảnh thứ hai sẽ dùng khi được bổ sung vào dữ liệu sản phẩm. Không lấy ảnh của sản phẩm khác để giả làm ảnh hover.

Kiểm tra trên storefront công khai cho thấy nhóm `hot-products` đang rỗng. New Arrivals vẫn ưu tiên nhóm được chọn trong cấu hình; khi nhóm đó rỗng hoặc không tồn tại, khối lấy tối đa 12 sản phẩm từ `collections['all']`, đồng thời đưa liên kết ảnh và nút xem tất cả về nhóm dự phòng. Tiêu đề được căn lên đầu khối trên desktop. Các mục sản phẩm khác không được di chuyển hoặc gộp vào khối này.

## Gói theme

File `output/haravan-theme-demo-layout-fix.zip` chứa sáu thư mục theme ngay ở gốc ZIP: `assets`, `config`, `layout`, `locales`, `snippets`, `templates`. Đây là gói theme Liquid; không dùng bản HTML trong `dist/` để nhập lên Haravan.

Trong trang quản trị Haravan, tải gói ZIP lên thành một giao diện riêng, xem trước trên cửa hàng rồi mới áp dụng. Chưa có thay đổi nào được gửi lên cửa hàng đang hoạt động.

## Kiểm tra cục bộ

Bản xem thử tại `http://127.0.0.1:4175/` được dựng từ Liquid/SCSS của theme và dữ liệu đã lưu trong dự án. Trình dựng chỉ nằm trong `output/`, không được đóng gói vào theme. Ảnh CDN có bản lưu được ánh xạ sang file cục bộ để xem thử; cấu hình ảnh trong theme vẫn giữ URL Haravan.

Kiểm tra giao diện gồm trang chủ ở bề rộng 320, 390, 768, 1024, 1440, 1920px và điện thoại nằm ngang 844×390; thêm trang bộ sưu tập, sản phẩm và About us. Bản xem thử dùng dữ liệu sản phẩm và menu mẫu, không thay thế bước xem trước bằng dữ liệu thật trên Haravan. API tìm kiếm/giỏ hàng, tài khoản và thanh toán không được xác nhận qua bản xem thử tĩnh này.

Bản xuất gốc không kèm `tracking-head` và `tracking-foot`; bản dựng cục bộ bỏ qua hai include này. Theme đóng gói giữ nguyên các include của bản gốc, cần xác nhận Haravan cung cấp chúng khi xem trước.

## Tương thích backend: điều đã và chưa xác nhận

Các file xử lý API gốc `assets/main.js.liquid`, `assets/general.js.liquid`, biến cửa hàng trong `snippets/variable-wd.liquid` và template giỏ hàng/sản phẩm/bộ sưu tập/tài khoản được giữ nguyên nội dung. `snippets/product-loop-simple.liquid` chỉ thay markup tải ảnh bằng `src/srcset` thật, giữ nguyên logic và biến Liquid của sản phẩm. Trong `snippets/variable-element.liquid`, chỉ thêm hai dấu chấm phẩy; các biểu thức và điều kiện Liquid giữ nguyên. Ảnh vẫn lấy từ các khóa `settings` sẵn có. Không đưa API demo hoặc đường dẫn dữ liệu cục bộ vào theme.

Đây là bằng chứng về việc giữ nguyên giao tiếp của theme gốc, chưa phải bằng chứng kết nối backend thành công. Chưa có quyền quản trị hoặc URL xem trước theme mới để xác nhận Haravan biên dịch, cung cấp dữ liệu và chạy các luồng thật. Cần kiểm tra trên theme xem trước: danh sách/biến thể sản phẩm, thêm/xóa/đổi số lượng giỏ hàng, tìm kiếm, tài khoản và chuyển checkout. Không thể xác nhận kết nối backend thật bằng bản xem thử tĩnh cục bộ.


## Bản phối thu–đông mới nhất

Gói `output/haravan-theme-autumn-winter-mix.zip`: giữ wardrobe ở trái trên và park ở phải dưới; phải trên dùng ảnh boots-and-ballet-shoes-10, trái dưới dùng pink-knitwear-flatlay-05. Ảnh hover tương ứng là scented-candle-16 và lace-trim-knitwear-07. Giữ bố cục so le, URL lá và banner đã chỉ định.


## Cặp ảnh mùa đông được giữ

Gói mới nhất: `output/haravan-theme-iconic-winter-pair.zip`. Hai ô mùa đông hiển thị chính cặp fleece-hood-portrait-03 (phải trên) và knitwear-and-lace-socks-09 (trái dưới); hover đổi qua lại giữa hai ảnh. Hai ô thu wardrobe/park, banner và lá giữ nguyên.


Bản mới nhất `output/haravan-theme-lookbook-updated.zip`: ô trái dưới dùng pink-knitwear-flatlay-05, hover lace-trim-knitwear-07; ô phải trên giữ cặp biểu tượng 03/09.


Cập nhật banner full width: bỏ giới hạn khung 4:3 căn giữa của ảnh forest; dùng khung ngang chung 16:9, phủ đủ chiều rộng và object-position 50% 40%. Kiểm tra bề rộng 390/1440/1920px: ảnh bằng chiều rộng vùng banner. Gói cập nhật: `output/haravan-theme-lookbook-updated.zip`.


Điều chỉnh chiều cao banner forest: tỷ lệ 3:2, cao tối đa 840px thay vì 640px, object-position 50% 45%. Vẫn phủ đủ chiều ngang. Kiểm tra tại 390/1440/1920px; gói `output/haravan-theme-lookbook-updated.zip` đã cập nhật.


Đã khôi phục thanh trắng BUY THIS OUTFIT với tim đỏ dưới cả 4 ô; không dùng nút kính nổi của demo cũ. Kiểm tra tại 390px và 1440px: thanh hiển thị đúng và nhấn mở được popup. Giữ bộ ảnh hiện tại, tỷ lệ so le, hover và banner cao 840px. Gói `output/haravan-theme-lookbook-updated.zip` đã cập nhật.


Hiệu ứng tim được khôi phục: desktop chỉ hiện tim khi hover hoặc focus bàn phím vào ô ảnh; rời chuột thì tim ẩn lại. Thanh chữ luôn hiện. Thiết bị cảm ứng vẫn hiện tim. ZIP lookbook-updated đã cập nhật.


Sửa placeholder hiển thị /* */: modal.liquid và list-collections.liquid dùng Liquid comment thay vì file trống/placeholder CSS. Layout bỏ qua chính xác nội dung modal là /* */ nhưng giữ nguyên markup modal thật. Đã kiểm tra 3 trường hợp. ZIP lookbook-updated đã cập nhật; chưa sửa trực tiếp theme trên Haravan.
