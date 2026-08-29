import { UserColor } from "@prisma/client";

export const USER_COLOR_OPTIONS = [
  { value: UserColor.CORAL, label: "Coral", cardClass: "!border-rose-200 !bg-rose-50", swatchClass: "bg-rose-400" },
  { value: UserColor.GOLD, label: "Dorado", cardClass: "!border-amber-200 !bg-amber-50", swatchClass: "bg-amber-400" },
  { value: UserColor.LEAF, label: "Hoja", cardClass: "!border-lime-200 !bg-lime-50", swatchClass: "bg-lime-400" },
  { value: UserColor.MINT, label: "Menta", cardClass: "!border-emerald-200 !bg-emerald-50", swatchClass: "bg-emerald-400" },
  { value: UserColor.SKY, label: "Cielo", cardClass: "!border-sky-200 !bg-sky-50", swatchClass: "bg-sky-400" },
  { value: UserColor.LAVENDER, label: "Lavanda", cardClass: "!border-violet-200 !bg-violet-50", swatchClass: "bg-violet-400" },
  { value: UserColor.PINK, label: "Rosa", cardClass: "!border-pink-200 !bg-pink-50", swatchClass: "bg-pink-400" },
  { value: UserColor.PEACH, label: "Durazno", cardClass: "!border-orange-200 !bg-orange-50", swatchClass: "bg-orange-400" },
] as const;

export const USER_COLOR_VALUES = USER_COLOR_OPTIONS.map((option) => option.value);

const cardClasses: Record<UserColor, string> = Object.fromEntries(
  USER_COLOR_OPTIONS.map((option) => [option.value, option.cardClass]),
) as Record<UserColor, string>;

export function userCardColorClass(color: UserColor | null | undefined) {
  return color ? cardClasses[color] : "";
}
