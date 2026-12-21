import { useColorScheme } from 'react-native';
import { useAppStore } from '../store/appStore';
import { palette, radii, spacing, typography } from './tokens';

export interface AppTheme {
  isDark: boolean;
  bg: string;
  panel: string;
  panelSolid: string;
  pill: string;
  cardInner: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  borderStrong: string;
  accent: string;
  violet: string;
  cyan: string;
  emerald: string;
  amber: string;
  rose: string;
  indigoSoft: string;
}

export const lightTheme: AppTheme = {
  isDark: false,
  bg: palette.slate100,
  panel: 'rgba(255, 255, 255, 0.94)',
  panelSolid: palette.white,
  pill: '#F8FAFC',
  cardInner: '#F1F5F9',
  text: palette.slate900,
  textSecondary: palette.slate600,
  textMuted: palette.slate500,
  border: 'rgba(15, 23, 42, 0.10)',
  borderStrong: 'rgba(99, 102, 241, 0.34)',
  accent: palette.indigo,
  violet: palette.violet,
  cyan: palette.cyan,
  emerald: palette.emerald,
  amber: palette.amber,
  rose: palette.rose,
  indigoSoft: palette.indigoSoft,
};

export const darkTheme: AppTheme = {
  isDark: true,
  bg: palette.slate950,
  panel: 'rgba(15, 23, 42, 0.92)',
  panelSolid: palette.slate900,
  pill: palette.slate800,
  cardInner: '#131C31',
  text: '#F8FAFC',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  border: 'rgba(148, 163, 184, 0.16)',
  borderStrong: 'rgba(129, 140, 248, 0.42)',
  accent: '#818CF8',
  violet: '#A78BFA',
  cyan: '#22D3EE',
  emerald: '#34D399',
  amber: '#FBBF24',
  rose: '#FB7185',
  indigoSoft: 'rgba(99, 102, 241, 0.22)',
};

export function useTheme(): AppTheme {
  const mode = useAppStore((s) => s.themeMode);
  const system = useColorScheme();
  const effective = mode === 'system' ? (system === 'dark' ? 'dark' : 'light') : mode;
  return effective === 'dark' ? darkTheme : lightTheme;
}

export { palette, radii, spacing, typography };
