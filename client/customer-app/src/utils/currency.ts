export function parseNaira(value: string) {
  return Number(value.replace(/[^\d]/g, "")) || 0;
}

export function formatNaira(value: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(value);
}
