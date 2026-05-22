import { useColorScheme } from 'react-native';
import { Colors } from '../constants/theme';

export const useTheme = () => {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  return { colors: isDark ? Colors.dark : Colors.light, isDark };
};
