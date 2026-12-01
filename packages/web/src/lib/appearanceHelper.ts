import { applyMotionPreference } from '../components/motion/motionHelper';

export type AccentColorId = 'blue' | 'emerald' | 'violet' | 'amber' | 'rose' | 'cyan' | 'custom';
export type FontFamilyId = 'inter' | 'be-vietnam-pro' | 'roboto' | 'lexend' | 'serif';
export type FontSizeId = 'compact' | 'normal' | 'large';
export type TextColorThemeId = 'default' | 'high-contrast' | 'slate' | 'warm-ink' | 'custom';
export type BgThemeId = 'default' | 'warm' | 'oled';

export interface AccentColorOption {
  id: AccentColorId;
  name: string;
  hex: string;
  bgClass: string;
  light: {
    primary: string;
    hover: string;
    text: string;
    subtle: string;
  };
  dark: {
    primary: string;
    hover: string;
    text: string;
    subtle: string;
  };
}

export interface FontFamilyOption {
  id: FontFamilyId;
  name: string;
  desc: string;
  fontFamily: string;
}

export interface FontSizeOption {
  id: FontSizeId;
  label: string;
  size: string;
  desc: string;
}

export interface TextColorThemeOption {
  id: TextColorThemeId;
  name: string;
  desc: string;
  light: {
    text: string;
    secondary: string;
    muted: string;
  };
  dark: {
    text: string;
    secondary: string;
    muted: string;
  };
}

export interface BgThemeOption {
  id: BgThemeId;
  name: string;
  desc: string;
  light?: {
    background: string;
    surface: string;
    surfaceHover: string;
    border: string;
  };
  dark?: {
    background: string;
    surface: string;
    surfaceHover: string;
    border: string;
  };
}

export const ACCENT_COLORS: Record<Exclude<AccentColorId, 'custom'>, AccentColorOption> = {
  blue: {
    id: 'blue',
    name: 'Xanh LTV',
    hex: '#0068ff',
    bgClass: 'bg-[#0068ff]',
    light: {
      primary: '#0068ff',
      hover: '#0052cc',
      text: '#0052cc',
      subtle: '#eff6ff',
    },
    dark: {
      primary: '#2563eb',
      hover: '#3b82f6',
      text: '#60a5fa',
      subtle: '#18181b',
    },
  },
  emerald: {
    id: 'emerald',
    name: 'Xanh ngọc',
    hex: '#10b981',
    bgClass: 'bg-[#10b981]',
    light: {
      primary: '#10b981',
      hover: '#059669',
      text: '#047857',
      subtle: '#ecfdf5',
    },
    dark: {
      primary: '#10b981',
      hover: '#34d399',
      text: '#34d399',
      subtle: '#064e3b',
    },
  },
  violet: {
    id: 'violet',
    name: 'Tím hiện đại',
    hex: '#8b5cf6',
    bgClass: 'bg-[#8b5cf6]',
    light: {
      primary: '#8b5cf6',
      hover: '#7c3aed',
      text: '#6d28d9',
      subtle: '#f5f3ff',
    },
    dark: {
      primary: '#8b5cf6',
      hover: '#a78bfa',
      text: '#a78bfa',
      subtle: '#2e1065',
    },
  },
  amber: {
    id: 'amber',
    name: 'Cam năng động',
    hex: '#f59e0b',
    bgClass: 'bg-[#f59e0b]',
    light: {
      primary: '#f59e0b',
      hover: '#d97706',
      text: '#b45309',
      subtle: '#fffbeb',
    },
    dark: {
      primary: '#f59e0b',
      hover: '#fbbf24',
      text: '#fbbf24',
      subtle: '#451a03',
    },
  },
  rose: {
    id: 'rose',
    name: 'Đỏ hồng',
    hex: '#f43f5e',
    bgClass: 'bg-[#f43f5e]',
    light: {
      primary: '#f43f5e',
      hover: '#e11d48',
      text: '#be123c',
      subtle: '#fff1f2',
    },
    dark: {
      primary: '#f43f5e',
      hover: '#fb7185',
      text: '#fb7185',
      subtle: '#4c0519',
    },
  },
  cyan: {
    id: 'cyan',
    name: 'Xanh biển nhạt',
    hex: '#06b6d4',
    bgClass: 'bg-[#06b6d4]',
    light: {
      primary: '#06b6d4',
      hover: '#0891b2',
      text: '#0e7490',
      subtle: '#ecfeff',
    },
    dark: {
      primary: '#06b6d4',
      hover: '#22d3ee',
      text: '#22d3ee',
      subtle: '#164e63',
    },
  },
};

export const TEXT_COLOR_THEMES: Record<Exclude<TextColorThemeId, 'custom'>, TextColorThemeOption> = {
  default: {
    id: 'default',
    name: 'Mặc định (Tiêu chuẩn)',
    desc: 'Tông đen than / trắng bạc hài hòa',
    light: {
      text: '#0f172a',
      secondary: '#475569',
      muted: '#64748b',
    },
    dark: {
      text: '#f4f4f5',
      secondary: '#a1a1aa',
      muted: '#8e8e98',
    },
  },
  'high-contrast': {
    id: 'high-contrast',
    name: 'Tương phản cao (Đọc rõ)',
    desc: 'Đen tuyền 100% / Trắng sáng 100% dễ nhìn cho đề thi',
    light: {
      text: '#000000',
      secondary: '#262626',
      muted: '#404040',
    },
    dark: {
      text: '#ffffff',
      secondary: '#e4e4e7',
      muted: '#d4d4d8',
    },
  },
  slate: {
    id: 'slate',
    name: 'Xanh Slate dịu mắt',
    desc: 'Tông lam than học thuật, hiện đại',
    light: {
      text: '#1e293b',
      secondary: '#475569',
      muted: '#64748b',
    },
    dark: {
      text: '#e2e8f0',
      secondary: '#94a3b8',
      muted: '#64748b',
    },
  },
  'warm-ink': {
    id: 'warm-ink',
    name: 'Mực ấm Sepia (Chống mỏi)',
    desc: 'Tông nâu mực giấy sách cổ điển êm dịu',
    light: {
      text: '#292524',
      secondary: '#57534e',
      muted: '#78716c',
    },
    dark: {
      text: '#f5f5f4',
      secondary: '#d6d3d1',
      muted: '#a8a29e',
    },
  },
};

export const BG_THEMES: Record<BgThemeId, BgThemeOption> = {
  default: {
    id: 'default',
    name: 'Mặc định',
    desc: 'Giao diện tiêu chuẩn hiện đại',
  },
  warm: {
    id: 'warm',
    name: 'Giấy ấm (Eye-Care)',
    desc: 'Nền vàng ấm bảo vệ mắt khi làm bài lâu',
    light: {
      background: '#faf8f5',
      surface: '#f3efe8',
      surfaceHover: '#eae4d9',
      border: '#dcd4c6',
    },
    dark: {
      background: '#141210',
      surface: '#1c1916',
      surfaceHover: '#26221e',
      border: '#2e2a25',
    },
  },
  oled: {
    id: 'oled',
    name: 'Đen sâu OLED (Dark)',
    desc: 'Nền đen tuyệt đối tiết kiệm pin',
    dark: {
      background: '#000000',
      surface: '#0d0d0f',
      surfaceHover: '#17171a',
      border: '#242428',
    },
  },
};

export const FONT_FAMILIES: Record<FontFamilyId, FontFamilyOption> = {
  inter: {
    id: 'inter',
    name: 'Inter (Hiện đại)',
    desc: 'Phông chữ tiêu chuẩn, dễ đọc trên mọi màn hình',
    fontFamily: '"Inter", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  },
  'be-vietnam-pro': {
    id: 'be-vietnam-pro',
    name: 'Be Vietnam Pro',
    desc: 'Thiết kế riêng cho tiếng Việt, dấu thanh đẹp và thanh thoát',
    fontFamily: '"Be Vietnam Pro", system-ui, -apple-system, sans-serif',
  },
  roboto: {
    id: 'roboto',
    name: 'Roboto (Cân đối)',
    desc: 'Nét chữ tròn trịa, chuẩn Google Material Design',
    fontFamily: '"Roboto", system-ui, -apple-system, sans-serif',
  },
  lexend: {
    id: 'lexend',
    name: 'Lexend (Tăng đọc hiểu)',
    desc: 'Giảm mỏi mắt, tăng tốc độ đọc và khả năng tiếp thu bài thi',
    fontFamily: '"Lexend", system-ui, -apple-system, sans-serif',
  },
  serif: {
    id: 'serif',
    name: 'Merriweather (Serif cổ điển)',
    desc: 'Kiểu chữ có chân truyền thống, trang trọng như đề thi giấy',
    fontFamily: '"Merriweather", "Times New Roman", Times, Georgia, serif',
  },
};

export const FONT_SIZES: Record<FontSizeId, FontSizeOption> = {
  compact: {
    id: 'compact',
    label: 'Thu gọn',
    size: '14px',
    desc: 'Nhiều nội dung hơn trên một trang',
  },
  normal: {
    id: 'normal',
    label: 'Tiêu chuẩn',
    size: '16px',
    desc: 'Kích thước mặc định cân bằng',
  },
  large: {
    id: 'large',
    label: 'Lớn dễ đọc',
    size: '18px',
    desc: 'Chữ to, dễ theo dõi cho bài thi dài',
  },
};

export interface AppearanceSettings {
  accentColor: AccentColorId;
  customAccentColor?: string;
  fontFamily: FontFamilyId;
  fontSize: FontSizeId;
  textColorTheme: TextColorThemeId;
  customTextColor?: string;
  bgTheme: BgThemeId;
  smoothAnimations: boolean;
}

export const DEFAULT_APPEARANCE: AppearanceSettings = {
  accentColor: 'blue',
  customAccentColor: '#0068ff',
  fontFamily: 'inter',
  fontSize: 'normal',
  textColorTheme: 'default',
  customTextColor: '#0f172a',
  bgTheme: 'default',
  smoothAnimations: true,
};

function clamp(val: number, min = 0, max = 255) {
  return Math.max(min, Math.min(max, Math.round(val)));
}

export function parseHex(hex: string): [number, number, number] | null {
  if (!hex || typeof hex !== 'string') return null;
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  if (clean.length === 6) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }
  return null;
}

export function adjustHex(hex: string, amount: number): string {
  const rgb = parseHex(hex);
  if (!rgb) return hex;
  const [r, g, b] = rgb;
  const nr = clamp(r + amount);
  const ng = clamp(g + amount);
  const nb = clamp(b + amount);
  return `#${nr.toString(16).padStart(2, '0')}${ng.toString(16).padStart(2, '0')}${nb.toString(16).padStart(2, '0')}`;
}

export function getSavedAppearance(): AppearanceSettings {
  if (typeof window === 'undefined') return DEFAULT_APPEARANCE;
  try {
    const saved = localStorage.getItem('ltvquiz_settings');
    if (saved) {
      const parsed = JSON.parse(saved);
      const isCustomAccent = parsed.accentColor === 'custom';
      const validAccent = (isCustomAccent || parsed.accentColor in ACCENT_COLORS) ? parsed.accentColor : 'blue';
      const isCustomText = parsed.textColorTheme === 'custom';
      const validText = (isCustomText || parsed.textColorTheme in TEXT_COLOR_THEMES) ? parsed.textColorTheme : 'default';
      const validBg = parsed.bgTheme in BG_THEMES ? parsed.bgTheme : 'default';

      return {
        accentColor: validAccent as AccentColorId,
        customAccentColor: parsed.customAccentColor || '#0068ff',
        fontFamily: (parsed.fontFamily in FONT_FAMILIES ? parsed.fontFamily : 'inter') as FontFamilyId,
        fontSize: (parsed.fontSize in FONT_SIZES ? parsed.fontSize : 'normal') as FontSizeId,
        textColorTheme: validText as TextColorThemeId,
        customTextColor: parsed.customTextColor || '#0f172a',
        bgTheme: validBg as BgThemeId,
        smoothAnimations: parsed.smoothAnimations !== false,
      };
    }
  } catch {}
  return DEFAULT_APPEARANCE;
}

export function applyAppearance(settings?: Partial<AppearanceSettings>): void {
  if (typeof window === 'undefined') return;

  const current = {
    ...getSavedAppearance(),
    ...settings,
  };

  const root = document.documentElement;
  const isDark = root.classList.contains('dark');
  applyMotionPreference(current.smoothAnimations);

  // 1. Apply Accent Color
  let primaryColor = '';
  let hoverColor = '';
  let textColor = '';
  let subtleColor = '';

  if (current.accentColor === 'custom' && current.customAccentColor) {
    const hex = current.customAccentColor;
    if (isDark) {
      primaryColor = hex;
      hoverColor = adjustHex(hex, 25);
      textColor = adjustHex(hex, 35);
      subtleColor = hex + '25';
    } else {
      primaryColor = hex;
      hoverColor = adjustHex(hex, -25);
      textColor = adjustHex(hex, -35);
      subtleColor = hex + '15';
    }
  } else {
    const palette = ACCENT_COLORS[current.accentColor as keyof typeof ACCENT_COLORS] || ACCENT_COLORS.blue;
    const scheme = isDark ? palette.dark : palette.light;
    primaryColor = scheme.primary;
    hoverColor = scheme.hover;
    textColor = scheme.text;
    subtleColor = scheme.subtle;
  }

  root.style.setProperty('--color-primary', primaryColor);
  root.style.setProperty('--color-primary-hover', hoverColor);
  root.style.setProperty('--color-primary-text', textColor);
  root.style.setProperty('--color-primary-subtle', subtleColor);
  root.setAttribute('data-accent', current.accentColor);

  // 2. Apply Font Family
  const fontOpt = FONT_FAMILIES[current.fontFamily] || FONT_FAMILIES.inter;
  root.style.setProperty('--font-sans', fontOpt.fontFamily);
  root.style.fontFamily = fontOpt.fontFamily;
  root.setAttribute('data-font', current.fontFamily);

  // 3. Apply Font Size
  const sizeOpt = FONT_SIZES[current.fontSize] || FONT_SIZES.normal;
  root.style.fontSize = sizeOpt.size;
  root.setAttribute('data-font-size', current.fontSize);

  // 4. Apply Text Color Theme
  if (current.textColorTheme === 'custom' && current.customTextColor) {
    const hex = current.customTextColor;
    if (isDark) {
      root.style.setProperty('--color-text', hex);
      root.style.setProperty('--color-text-secondary', adjustHex(hex, -40));
      root.style.setProperty('--color-text-muted', adjustHex(hex, -70));
    } else {
      root.style.setProperty('--color-text', hex);
      root.style.setProperty('--color-text-secondary', adjustHex(hex, 50));
      root.style.setProperty('--color-text-muted', adjustHex(hex, 80));
    }
    root.setAttribute('data-text-color', 'custom');
  } else if (current.textColorTheme && current.textColorTheme !== 'default' && current.textColorTheme !== 'custom' && current.textColorTheme in TEXT_COLOR_THEMES) {
    const textTheme = TEXT_COLOR_THEMES[current.textColorTheme as keyof typeof TEXT_COLOR_THEMES];
    const scheme = isDark ? textTheme.dark : textTheme.light;
    root.style.setProperty('--color-text', scheme.text);
    root.style.setProperty('--color-text-secondary', scheme.secondary);
    root.style.setProperty('--color-text-muted', scheme.muted);
    root.setAttribute('data-text-color', current.textColorTheme);
  } else {
    root.style.removeProperty('--color-text');
    root.style.removeProperty('--color-text-secondary');
    root.style.removeProperty('--color-text-muted');
    root.removeAttribute('data-text-color');
  }

  // 5. Apply Background Theme
  if (current.bgTheme === 'warm') {
    const bgScheme = isDark ? BG_THEMES.warm.dark! : BG_THEMES.warm.light!;
    root.style.setProperty('--color-background', bgScheme.background);
    root.style.setProperty('--color-surface', bgScheme.surface);
    root.style.setProperty('--color-surface-hover', bgScheme.surfaceHover);
    root.style.setProperty('--color-border', bgScheme.border);
    root.setAttribute('data-bg-theme', 'warm');
  } else if (current.bgTheme === 'oled' && isDark) {
    const bgScheme = BG_THEMES.oled.dark!;
    root.style.setProperty('--color-background', bgScheme.background);
    root.style.setProperty('--color-surface', bgScheme.surface);
    root.style.setProperty('--color-surface-hover', bgScheme.surfaceHover);
    root.style.setProperty('--color-border', bgScheme.border);
    root.setAttribute('data-bg-theme', 'oled');
  } else {
    root.style.removeProperty('--color-background');
    root.style.removeProperty('--color-surface');
    root.style.removeProperty('--color-surface-hover');
    root.style.removeProperty('--color-border');
    root.removeAttribute('data-bg-theme');
  }
}
