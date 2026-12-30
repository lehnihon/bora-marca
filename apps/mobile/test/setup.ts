// Ambiente de teste: API local fixa (o padrão de desenvolvimento), sem rede real.
type ReactModule = typeof React;
process.env.EXPO_PUBLIC_API_URL = 'http://localhost:3000';
import '../lib/platform/window-events';

import type * as React from 'react';
// Ícones são decorativos; a fonte nativa não carrega no Jest.
jest.mock('@expo/vector-icons/Ionicons', () => () => null);
jest.mock('@expo/vector-icons/MaterialCommunityIcons', () => () => null);
// Desenho nativo: os ícones em SVG também são decorativos.
jest.mock('react-native-svg', () => ({
  __esModule: true,
  default: () => null,
  Circle: () => null,
  Path: () => null,
}));
// Seletor nativo: os testes disparam `onChange` pelo testID.
jest.mock('@react-native-community/datetimepicker', () => ({
  __esModule: true,
  default: (props: Record<string, unknown>) => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- fábrica de jest.mock é síncrona
    const { createElement } = require('react') as ReactModule;
    return createElement('DateTimePicker', props);
  },
}));

jest.mock('expo-image-picker', () => ({ launchImageLibraryAsync: jest.fn() }));
jest.mock('expo-image-manipulator', () => ({
  SaveFormat: { JPEG: 'jpeg' },
  ImageManipulator: {
    manipulate: jest.fn(() => ({
      resize: jest.fn(),
      renderAsync: jest.fn(() =>
        Promise.resolve({
          saveAsync: jest.fn(() => Promise.resolve({ uri: 'file:///cache/reduced.jpg' })),
        }),
      ),
    })),
  },
}));
