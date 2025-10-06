export const formatVND = (value) => {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return "0 đ";
  return `${num.toLocaleString('vi-VN')} đ`;
};



