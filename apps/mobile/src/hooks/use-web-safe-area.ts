import { Platform, type DimensionValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

function webCssLength(value: string): DimensionValue {
  return value as unknown as DimensionValue;
}

/**
 * Devuelve valores de padding seguros que usan CSS `env(safe-area-inset-*)` en Web/PWA
 * (donde `react-native-safe-area-context` puede reportar 0 en iOS standalone)
 * y `useSafeAreaInsets()` numérico en Android/iOS nativo.
 */
export function useWebSafeArea() {
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === 'web';

  const headerPaddingTop: DimensionValue = isWeb
    ? webCssLength('max(calc(env(safe-area-inset-top, 0px) + 10px), 24px)')
    : Math.max(insets.top + 10, 24);

  const tabBarPaddingBottom: DimensionValue = isWeb
    ? webCssLength('max(env(safe-area-inset-bottom, 0px), 8px)')
    : Math.max(insets.bottom, 8);

  const footerPaddingBottom: DimensionValue = isWeb
    ? webCssLength('max(env(safe-area-inset-bottom, 0px), 16px)')
    : Math.max(insets.bottom, 16);

  const tabScrollPaddingBottom = (extra = 84): DimensionValue =>
    isWeb
      ? webCssLength(`calc(max(env(safe-area-inset-bottom, 0px), 16px) + ${extra}px)`)
      : Math.max(insets.bottom, 16) + extra;

  return {
    insets,
    headerPaddingTop,
    tabBarPaddingBottom,
    footerPaddingBottom,
    tabScrollPaddingBottom,
  };
}
