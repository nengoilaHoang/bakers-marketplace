// Địa chỉ giao hàng lần trước, lưu trong trình duyệt để điền sẵn ở trang thanh toán.
// Lưu riêng theo từng tài khoản để người đăng nhập sau trên cùng máy không thấy địa chỉ của người trước.
const PREFIX = 'bakers-shipping-address';

export function shippingAddressKey(accountId: string): string {
  return `${PREFIX}:${accountId}`;
}

// Gọi khi đăng xuất: xoá mọi địa chỉ đã lưu, kể cả key cũ không theo tài khoản.
export function clearSavedShippingAddresses(): void {
  try {
    const keys = Array.from({ length: window.localStorage.length }, (_, index) =>
      window.localStorage.key(index),
    );
    for (const key of keys) {
      if (key === PREFIX || key?.startsWith(`${PREFIX}:`)) {
        window.localStorage.removeItem(key);
      }
    }
  } catch {
    // Không truy cập được localStorage thì bỏ qua.
  }
}

// Key cũ dùng chung cho mọi tài khoản trên trình duyệt: không đọc nữa, chỉ dọn đi.
export function removeLegacyShippingAddress(): void {
  try {
    window.localStorage.removeItem(PREFIX);
  } catch {
    // Không truy cập được localStorage thì bỏ qua.
  }
}
