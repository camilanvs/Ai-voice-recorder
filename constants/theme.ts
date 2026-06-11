export type FontSizeOption = "small" | "medium" | "large";

export const FONT_SIZES: Record<FontSizeOption, number> = {
  small: 18,
  medium: 24,
  large: 32,
};

export const LIGHT_THEME = {
  background: "#FFFFFF",
  surface: "#F2F2F7",
  text: "#1C1C1E",
  subtleText: "#6B6B70",
  accent: "#FF3B30",
  border: "#D1D1D6",
};

export const DARK_THEME = {
  background: "#121212",
  surface: "#1E1E1E",
  text: "#F5F5F5",
  subtleText: "#A0A0A5",
  accent: "#FF453A",
  border: "#3A3A3C",
};

export type AppTheme = typeof LIGHT_THEME;
