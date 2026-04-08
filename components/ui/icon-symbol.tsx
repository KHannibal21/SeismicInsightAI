// components/ui/icon-symbol.tsx
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { SymbolViewProps, SymbolWeight } from 'expo-symbols';
import { ComponentProps } from 'react';
import { OpaqueColorValue, type StyleProp, type TextStyle } from 'react-native';

type IconMapping = Record<SymbolViewProps['name'], ComponentProps<typeof MaterialIcons>['name']>;
type IconSymbolName = keyof typeof MAPPING;

/**
 * Расширенный маппинг для приложения Seismic Insight AI.
 * SF Symbols на iOS, Material Icons на Android/Web.
 */
const MAPPING = {
  // Основные (уже были)
  'house.fill': 'home',
  'paperplane.fill': 'send',
  'chevron.left.forwardslash.chevron.right': 'code',
  'chevron.right': 'chevron-right',
  // Новые для таб-бара
  'chart.bar.fill': 'bar-chart',        // Result
  'clock.arrow.circlepath': 'history',   // History
  'book.fill': 'menu-book',              // Theory
  'list.bullet': 'list',                 // Альтернатива для History
  'doc.text.magnifyingglass': 'search',  // Альтернатива для Result
} as IconMapping;

/**
 * Компонент иконки, использующий SF Symbols на iOS и Material Icons на остальных платформах.
 */
export function IconSymbol({
  name,
  size = 24,
  color,
  style,
}: {
  name: IconSymbolName;
  size?: number;
  color: string | OpaqueColorValue;
  style?: StyleProp<TextStyle>;
  weight?: SymbolWeight;
}) {
  return <MaterialIcons color={color} size={size} name={MAPPING[name]} style={style} />;
}