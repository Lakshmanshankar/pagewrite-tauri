import { createContext, type ReactNode, useContext, useState } from "react";

type FontFamily = "inter" | "sans" | "serif" | "mono";
const FONT_STORAGE_KEY = "app-font-family";
const DEFAULT_FONT: FontFamily = "inter";

const interFont = '"Inter", sans-serif';

const fontMap: Record<FontFamily, string> = {
  inter: interFont,
  sans: '"Geist", sans-serif',
  serif: '"Source Serif 4", serif',
  mono: '"JetBrains Mono", monospace',
};

const headingFontMap: Record<FontFamily, string> = {
  inter: interFont,
  sans: '"Geist", sans-serif',
  serif: '"Cormorant Garamond", serif',
  mono: '"JetBrains Mono", monospace',
};

const normalizeFontFamily = (fontFamily: string | null): FontFamily => {
  if (fontFamily === "inter" || fontFamily === "sans" || fontFamily === "serif" || fontFamily === "mono") {
    return fontFamily;
  }

  if (fontFamily === "system") {
    return "inter";
  }

  if (fontFamily === "geist") {
    return "sans";
  }

  return DEFAULT_FONT;
};

const FONT_CLASSES: FontFamily[] = ["inter", "sans", "serif", "mono"];

/**
 * Applies editor font variables and sets font attributes/classes on <html> element without colliding with Tailwind utilities.
 */
const applyFontTheme = (fontFamily: FontFamily) => {
  document.documentElement.style.setProperty("--editor-font-family", fontMap[fontFamily]);
  document.documentElement.style.setProperty("--editor-heading-font-family", headingFontMap[fontFamily]);

  document.documentElement.setAttribute("data-editor-font", fontFamily);

  for (const cls of FONT_CLASSES) {
    document.documentElement.classList.remove(`font-${cls}`, `editor-font-${cls}`);
  }
  document.documentElement.classList.add(`editor-font-${fontFamily}`);
};

/**
 * Gets the font family from localStorage or returns default.
 */
const getStoredFont = (): FontFamily => {
  try {
    const fontFamily = normalizeFontFamily(localStorage.getItem(FONT_STORAGE_KEY));
    saveFont(fontFamily);
    return fontFamily;
  } catch (error) {
    console.error("Error reading font from localStorage:", error);
  }
  return DEFAULT_FONT;
};

/**
 * Saves the font family to localStorage.
 */
const saveFont = (fontFamily: FontFamily) => {
  try {
    localStorage.setItem(FONT_STORAGE_KEY, fontFamily);
  } catch (error) {
    console.error("Error saving font to localStorage:", error);
  }
};

interface FontThemeContextValue {
  fontFamily: FontFamily;
  setFontFamily: (font: FontFamily) => void;
}

const FontThemeContext = createContext<FontThemeContextValue | null>(null);

interface FontThemeProviderProps {
  children: ReactNode;
}

/**
 * Provider that manages the editor font family.
 */
export const FontThemeProvider = ({ children }: FontThemeProviderProps) => {
  const [fontFamily, setFontFamilyState] = useState<FontFamily>(() => {
    const stored = getStoredFont();
    applyFontTheme(stored);
    return stored;
  });

  const setFontFamily = (font: FontFamily) => {
    const fontFamily = normalizeFontFamily(font);
    setFontFamilyState(fontFamily);
    applyFontTheme(fontFamily);
    saveFont(fontFamily);
  };

  return <FontThemeContext.Provider value={{ fontFamily, setFontFamily }}>{children}</FontThemeContext.Provider>;
};

/**
 * Hook to access and update the editor font family.
 */
export const useFontTheme = () => {
  const context = useContext(FontThemeContext);
  if (!context) {
    throw new Error("useFontTheme must be used within FontThemeProvider");
  }
  return context;
};
