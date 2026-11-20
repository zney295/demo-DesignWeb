(() => {
  const money = n => (n / 100).toLocaleString('vi-VN') + '₫';
  const form = document.querySelector('#shipping-form');
  const noteField = form.elements.note;
  const submit = form.querySelector('button[type="submit"]');
  const status = document.querySelector('#checkout-status');
  const host = document.querySelector('#items');
  const previewMessage = status.textContent;

  function validateNote() {
    const hasOnlySpaces = noteField.value && !noteField.value.trim();
    noteField.setCustomValidity(hasOnlySpaces ? 'Nhập tên tài khoản Instagram.' : '');
  }

  async function loadCart() {
    submit.disabled = true;
    try {
      const response = await fetch('/cart.js', {cache: 'no-store'});
      if (!response.ok) throw new Error('Không tải được giỏ hàng.');
      const cart = await response.json();
      renderCart(cart);
    } catch {
      status.textContent = 'Không tải được giỏ hàng. Hãy tải lại trang hoặc quay về giỏ hàng.';
    }
  }

  function renderCart(cart) {
    host.replaceChildren();
    cart.items.forEach(item => {
      const row = document.createElement('div'); row.className = 'item';
      const img = document.createElement('img'); img.src = item.image; img.alt = item.product_title;
      const name = document.createElement('div'); name.className = 'name'; name.textContent = item.product_title;
      const detail = document.createElement('small'); detail.textContent = item.variant_title + ' · Số lượng: ' + item.quantity; name.append(detail);
      const price = document.createElement('strong'); price.textContent = money(item.line_price);
      row.append(img, name, price); host.append(row);
    });
    document.querySelector('#subtotal').textContent = money(cart.total_price);
    document.querySelector('#total').textContent = money(cart.total_price);
    if (!noteField.value) noteField.value = cart.note || '';
    validateNote();
    status.textContent = cart.items.length ? previewMessage : 'Giỏ hàng của bạn đang trống. Quay lại giỏ hàng để tiếp tục.';
    submit.disabled = !cart.items.length;
  }

  window.addEventListener('pageshow', loadCart);
  noteField.addEventListener('input', validateNote);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) return;
    validateNote();
    if (!noteField.reportValidity()) return;

    submit.disabled = true;
    noteField.readOnly = true;
    status.textContent = 'Đang lưu tên Instagram…';
    try {
      const response = await fetch('/cart/update.js', {
        method: 'POST',
        body: new URLSearchParams({note: noteField.value}),
      });
      if (!response.ok) throw new Error('Không lưu được ghi chú.');
      const cart = await response.json();
      renderCart(cart);
      if (cart.items.length) status.textContent = 'Đã lưu tên Instagram. Bản xem trước dừng ở bước này.';
    } catch {
      status.textContent = 'Chưa lưu được tên Instagram. Hãy thử lại.';
      submit.disabled = false;
    } finally {
      noteField.readOnly = false;
    }
  });
})();
