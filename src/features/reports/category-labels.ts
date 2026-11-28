/** Display labels only; stored category values remain unchanged. */
export const categoryLabels: Record<string, string> = {
  Electronics: "Đồ điện tử",
  Documents: "Thẻ & giấy tờ",
  Keys: "Chìa khóa",
  Bags: "Ba lô & túi",
  Clothing: "Quần áo",
  Accessories: "Phụ kiện",
  Other: "Khác",
};

export function categoryLabel(value: string) {
  return categoryLabels[value] ?? value;
}
