export const formatNumber = (num: number) => {
  return new Intl.NumberFormat("fa-IR").format(Math.round(num));
};

export const getTetherBubbleColor = (val: number) => {
  if (val > 2) return "text-rose-400";
  if (val <= -2) return "text-emerald-400";
  return "text-amber-400";
};

export const getTetherBubbleText = (val: number) => {
  if (val > 2) return "فروش دلار";
  if (val <= -2) return "خرید دلار";
  return "دلار در محدوده استاندارد";
};
