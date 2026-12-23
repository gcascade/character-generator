// jest-dom adds custom jest matchers for asserting on DOM nodes.
// allows you to do things like:
// expect(element).toHaveTextContent(/react/i)
// learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom/vitest';
import { storyShare } from './content/campaignStoryShare';

vi.mock('./hooks/useSettings');

// Spec 028: tests about ordinary arcs keep them; those about written stories turn the share back on.
storyShare.first = 0;
storyShare.later = 0;
storyShare.ordinary = true;
