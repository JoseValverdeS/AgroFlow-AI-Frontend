import {
  darkColors,
  darkTheme,
  getTheme,
  lightColors,
  lightTheme,
  radius,
  spacing,
  typography,
} from '@/theme';
import preview from '@/mocks/theme-preview.json';

describe('theme tokens', () => {
  describe('spacing', () => {
    it('expone la escala 4-base completa', () => {
      expect(spacing).toEqual({
        space0: 0,
        space1: 4,
        space2: 8,
        space3: 12,
        space4: 16,
        space5: 24,
        space6: 32,
        space7: 48,
        space8: 64,
      });
    });

    it('cada step es múltiplo de 4', () => {
      Object.values(spacing).forEach((v) => {
        expect(v % 4).toBe(0);
      });
    });
  });

  describe('radius', () => {
    it('mantiene radios contenidos (≤14) salvo pill', () => {
      expect(radius.none).toBe(0);
      expect(radius.sm).toBeLessThanOrEqual(14);
      expect(radius.md).toBeLessThanOrEqual(14);
      expect(radius.lg).toBeLessThanOrEqual(14);
      expect(radius.pill).toBe(999);
    });
  });

  describe('typography', () => {
    it('body es 17/24 (un escalón sobre default iOS)', () => {
      expect(typography.body.fontSize).toBe(17);
      expect(typography.body.lineHeight).toBe(24);
    });

    it('caption y metric NO escalan con Dynamic Type', () => {
      expect(typography.caption.allowFontScaling).toBe(false);
      expect(typography.metric.allowFontScaling).toBe(false);
    });

    it('todas las variantes activan numerales tabulares', () => {
      Object.values(typography).forEach((variant) => {
        expect(variant.fontVariant).toEqual(['tabular-nums']);
      });
    });
  });

  describe('colors light/dark', () => {
    it('exponen el mismo set de keys (sin drift estructural)', () => {
      expect(Object.keys(lightColors).sort()).toEqual(
        Object.keys(darkColors).sort(),
      );
      expect(Object.keys(lightColors.bg).sort()).toEqual(
        Object.keys(darkColors.bg).sort(),
      );
      expect(Object.keys(lightColors.status).sort()).toEqual(
        Object.keys(darkColors.status).sort(),
      );
    });

    it('cada status tiene base, surface y on en ambos modos', () => {
      const statuses = ['success', 'warning', 'danger', 'info', 'offline'] as const;
      statuses.forEach((s) => {
        expect(lightColors.status[s]).toEqual(
          expect.objectContaining({ base: expect.any(String), surface: expect.any(String), on: expect.any(String) }),
        );
        expect(darkColors.status[s]).toEqual(
          expect.objectContaining({ base: expect.any(String), surface: expect.any(String), on: expect.any(String) }),
        );
      });
    });

    it('paleta categórica de datos tiene exactamente 6 entradas', () => {
      expect(lightColors.data).toHaveLength(6);
      expect(darkColors.data).toHaveLength(6);
    });

    it('canvas light != canvas dark (no es inversión automática)', () => {
      expect(lightColors.bg.canvas).not.toBe(darkColors.bg.canvas);
      expect(lightColors.text.primary).not.toBe(darkColors.text.primary);
    });

    it('todos los valores de color son hex #RRGGBB', () => {
      const hex = /^#[0-9A-Fa-f]{6}$/;
      const flatten = (obj: unknown): string[] => {
        if (typeof obj === 'string') return [obj];
        if (Array.isArray(obj)) return obj.flatMap(flatten);
        if (obj && typeof obj === 'object') return Object.values(obj).flatMap(flatten);
        return [];
      };
      flatten(lightColors).forEach((c) => expect(c).toMatch(hex));
      flatten(darkColors).forEach((c) => expect(c).toMatch(hex));
    });
  });

  describe('getTheme', () => {
    it('devuelve lightTheme para "light"', () => {
      const t = getTheme('light');
      expect(t.mode).toBe('light');
      expect(t).toBe(lightTheme);
      expect(t.colors.bg.canvas).toBe(lightColors.bg.canvas);
    });

    it('devuelve darkTheme para "dark"', () => {
      const t = getTheme('dark');
      expect(t.mode).toBe('dark');
      expect(t).toBe(darkTheme);
      expect(t.colors.bg.canvas).toBe(darkColors.bg.canvas);
    });

    it('expone spacing/radius/typography idénticos en ambos modos', () => {
      expect(getTheme('light').spacing).toBe(getTheme('dark').spacing);
      expect(getTheme('light').radius).toBe(getTheme('dark').radius);
      expect(getTheme('light').typography).toBe(getTheme('dark').typography);
    });
  });

  describe('mock theme-preview.json', () => {
    it('carga sin errores y refleja los tokens fuente', () => {
      expect(preview.spacing.space4).toBe(spacing.space4);
      expect(preview.radius.pill).toBe(radius.pill);
      expect(preview.typography.body.fontSize).toBe(typography.body.fontSize);
      expect(preview.colors.light.bg.canvas).toBe(lightColors.bg.canvas);
      expect(preview.colors.dark.bg.canvas).toBe(darkColors.bg.canvas);
    });
  });
});
