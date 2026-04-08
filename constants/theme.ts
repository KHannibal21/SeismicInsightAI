// constants/theme.ts
import { Platform } from 'react-native';

// Основной брендовый цвет приложения
const primaryColor = '#0a7ea4';
const secondaryColor = '#4a90e2';

export const Colors = {
  light: {
    text: '#11181C',
    background: '#fff',
    tint: primaryColor,
    icon: '#687076',
    tabIconDefault: '#687076',
    tabIconSelected: primaryColor,
    // Дополнительные цвета для приложения Seismic Insight AI
    primary: primaryColor,
    secondary: secondaryColor,
    riskHigh: '#d32f2f',
    riskMedium: '#f57c00',
    riskLow: '#2e7d32',
    cardBackground: '#f5f5f5',
    border: '#e0e0e0',
  },
  dark: {
    text: '#ECEDEE',
    background: '#151718',
    tint: primaryColor,
    icon: '#9BA1A6',
    tabIconDefault: '#9BA1A6',
    tabIconSelected: primaryColor,
    // Дополнительные цвета (адаптированы для тёмной темы)
    primary: primaryColor,
    secondary: secondaryColor,
    riskHigh: '#ef5350',
    riskMedium: '#ff9800',
    riskLow: '#4caf50',
    cardBackground: '#1e1e1e',
    border: '#333',
  },
};

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});