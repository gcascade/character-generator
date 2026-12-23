import type { Preview } from '@storybook/react-vite';
import LocaleDecorator from '../test/decorators/LocaleDecorator';
import ThemeDecorator from '../test/decorators/ThemeDecorator';
import { storyShare } from '../src/content/campaignStoryShare';

// Spec 028: the stories about ordinary arcs keep them.
Object.assign(storyShare, { first: 0, later: 0, ordinary: true });

const localStorageMock = (() => {
  return {
    getItem: () => {},
    setItem: () => {},
    removeItem: () => {},
    clear: () => {},
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

const preview: Preview = {
  // Every component may read texts through useT() and uses the app theme.
  decorators: [LocaleDecorator, ThemeDecorator],
  globalTypes: {
    mode: {
      description: 'Colour mode',
      toolbar: {
        title: 'Mode',
        icon: 'mirror',
        items: ['light', 'dark'],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { mode: 'light' },
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
};

export default preview;
