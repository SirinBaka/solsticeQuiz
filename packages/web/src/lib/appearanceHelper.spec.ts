import { describe, it, expect, beforeEach } from 'vitest';
import {
  ACCENT_COLORS,
  FONT_FAMILIES,
  FONT_SIZES,
  TEXT_COLOR_THEMES,
  BG_THEMES,
  getSavedAppearance,
  applyAppearance,
  DEFAULT_APPEARANCE,
  parseHex,
  adjustHex,
} from './appearanceHelper';

const store = new Map<string, string>();
const localStorageMock = {
  getItem: (key: string) => store.get(key) ?? null,
  setItem: (key: string, value: string) => store.set(key, String(value)),
  removeItem: (key: string) => store.delete(key),
  clear: () => store.clear(),
  get length() { return store.size; },
  key: (index: number) => Array.from(store.keys())[index] ?? null,
};

Object.defineProperty(globalThis, 'localStorage', {
  value: localStorageMock,
  writable: true,
  configurable: true,
});

const styleStore: Record<string, string> = {};
const attributeStore: Record<string, string> = {};
const classListStore = new Set<string>();

const documentMock = {
  documentElement: {
    style: {
      setProperty: (prop: string, val: string) => { styleStore[prop] = val; },
      getPropertyValue: (prop: string) => styleStore[prop] || '',
      removeProperty: (prop: string) => { delete styleStore[prop]; },
      set fontSize(val: string) { styleStore['fontSize'] = val; },
      get fontSize() { return styleStore['fontSize'] || ''; },
      set fontFamily(val: string) { styleStore['fontFamily'] = val; },
      get fontFamily() { return styleStore['fontFamily'] || ''; },
      cssText: '',
    },
    setAttribute: (name: string, val: string) => { attributeStore[name] = val; },
    getAttribute: (name: string) => attributeStore[name] || null,
    removeAttribute: (name: string) => { delete attributeStore[name]; },
    classList: {
      add: (cls: string) => classListStore.add(cls),
      remove: (cls: string) => classListStore.delete(cls),
      contains: (cls: string) => classListStore.has(cls),
    },
  },
};

Object.defineProperty(globalThis, 'document', {
  value: documentMock,
  writable: true,
  configurable: true,
});

Object.defineProperty(globalThis, 'window', {
  value: {
    localStorage: localStorageMock,
    document: documentMock,
  },
  writable: true,
  configurable: true,
});

describe('appearanceHelper', () => {
  beforeEach(() => {
    localStorageMock.clear();
    for (const key of Object.keys(styleStore)) delete styleStore[key];
    for (const key of Object.keys(attributeStore)) delete attributeStore[key];
    classListStore.clear();
  });

  describe('hex utilities', () => {
    it('parses valid 3-char and 6-char hex strings', () => {
      expect(parseHex('#fff')).toEqual([255, 255, 255]);
      expect(parseHex('000000')).toEqual([0, 0, 0]);
      expect(parseHex('#ff5500')).toEqual([255, 85, 0]);
      expect(parseHex('invalid')).toBeNull();
    });

    it('adjusts hex brightness correctly without overflowing', () => {
      expect(adjustHex('#000000', 50)).toBe('#323232');
      expect(adjustHex('#ffffff', 50)).toBe('#ffffff');
      expect(adjustHex('#ffffff', -50)).toBe('#cdcdcd');
    });
  });

  describe('getSavedAppearance', () => {
    it('returns DEFAULT_APPEARANCE when localStorage is empty', () => {
      const res = getSavedAppearance();
      expect(res).toEqual(DEFAULT_APPEARANCE);
    });

    it('reads stored appearance settings correctly from localStorage', () => {
      localStorage.setItem(
        'ltvquiz_settings',
        JSON.stringify({
          accentColor: 'emerald',
          fontFamily: 'be-vietnam-pro',
          fontSize: 'large',
          textColorTheme: 'high-contrast',
          bgTheme: 'warm',
        })
      );
      const res = getSavedAppearance();
      expect(res.accentColor).toBe('emerald');
      expect(res.fontFamily).toBe('be-vietnam-pro');
      expect(res.fontSize).toBe('large');
      expect(res.textColorTheme).toBe('high-contrast');
      expect(res.bgTheme).toBe('warm');
    });

    it('falls back to default values for invalid settings keys', () => {
      localStorage.setItem(
        'ltvquiz_settings',
        JSON.stringify({
          accentColor: 'non-existent',
          fontFamily: 'invalid-font',
          fontSize: 'super-huge',
          textColorTheme: 'invalid-text',
          bgTheme: 'invalid-bg',
        })
      );
      const res = getSavedAppearance();
      expect(res.accentColor).toBe('blue');
      expect(res.fontFamily).toBe('inter');
      expect(res.fontSize).toBe('normal');
      expect(res.textColorTheme).toBe('default');
      expect(res.bgTheme).toBe('default');
    });

    it('supports custom accent and custom text colors', () => {
      localStorage.setItem(
        'ltvquiz_settings',
        JSON.stringify({
          accentColor: 'custom',
          customAccentColor: '#e11d48',
          textColorTheme: 'custom',
          customTextColor: '#123456',
        })
      );
      const res = getSavedAppearance();
      expect(res.accentColor).toBe('custom');
      expect(res.customAccentColor).toBe('#e11d48');
      expect(res.textColorTheme).toBe('custom');
      expect(res.customTextColor).toBe('#123456');
    });
  });

  describe('applyAppearance', () => {
    it('applies accent color CSS properties and data attributes to document.documentElement in light mode', () => {
      document.documentElement.classList.remove('dark');
      applyAppearance({ accentColor: 'emerald', fontFamily: 'lexend', fontSize: 'compact' });

      expect(document.documentElement.getAttribute('data-accent')).toBe('emerald');
      expect(document.documentElement.getAttribute('data-font')).toBe('lexend');
      expect(document.documentElement.getAttribute('data-font-size')).toBe('compact');
      expect(document.documentElement.style.getPropertyValue('--color-primary')).toBe(ACCENT_COLORS.emerald.light.primary);
      expect(document.documentElement.style.getPropertyValue('--font-sans')).toBe(FONT_FAMILIES.lexend.fontFamily);
      expect(document.documentElement.style.fontSize).toBe(FONT_SIZES.compact.size);
    });

    it('applies accent color CSS properties and data attributes in dark mode', () => {
      document.documentElement.classList.add('dark');
      applyAppearance({ accentColor: 'violet', fontFamily: 'roboto', fontSize: 'normal' });

      expect(document.documentElement.getAttribute('data-accent')).toBe('violet');
      expect(document.documentElement.getAttribute('data-font')).toBe('roboto');
      expect(document.documentElement.style.getPropertyValue('--color-primary')).toBe(ACCENT_COLORS.violet.dark.primary);
      expect(document.documentElement.style.getPropertyValue('--font-sans')).toBe(FONT_FAMILIES.roboto.fontFamily);
    });

    it('applies custom accent color hex directly', () => {
      document.documentElement.classList.remove('dark');
      applyAppearance({ accentColor: 'custom', customAccentColor: '#e11d48' });

      expect(document.documentElement.getAttribute('data-accent')).toBe('custom');
      expect(document.documentElement.style.getPropertyValue('--color-primary')).toBe('#e11d48');
    });

    it('applies high-contrast text color theme', () => {
      document.documentElement.classList.remove('dark');
      applyAppearance({ textColorTheme: 'high-contrast' });

      expect(document.documentElement.getAttribute('data-text-color')).toBe('high-contrast');
      expect(document.documentElement.style.getPropertyValue('--color-text')).toBe(TEXT_COLOR_THEMES['high-contrast'].light.text);
    });

    it('applies custom text color', () => {
      document.documentElement.classList.remove('dark');
      applyAppearance({ textColorTheme: 'custom', customTextColor: '#331122' });

      expect(document.documentElement.getAttribute('data-text-color')).toBe('custom');
      expect(document.documentElement.style.getPropertyValue('--color-text')).toBe('#331122');
    });

    it('applies warm background theme', () => {
      document.documentElement.classList.remove('dark');
      applyAppearance({ bgTheme: 'warm' });

      expect(document.documentElement.getAttribute('data-bg-theme')).toBe('warm');
      expect(document.documentElement.style.getPropertyValue('--color-background')).toBe(BG_THEMES.warm.light!.background);
    });
  });
});
