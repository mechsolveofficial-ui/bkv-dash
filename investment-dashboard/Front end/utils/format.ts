export const formatNumber = (num: number) => {
  return new Intl.NumberFormat("fa-IR").format(Math.round(num));
};

export const getTetherBubbleColor = (val: number) => {
  if (val > 2) return "text-red-500";
  if (val <= -2) return "text-green-500";
  return "text-yellow-400"; // Changed from original amber to match logic
};

export const getTetherBubbleText = (val: number) => {
  if (val > 2) return "فروش دلار";
  if (val <= -2) return "خرید دلار";
  return "دلار در محدوده استاندارد";
};
