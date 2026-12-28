import { sweep } from './layout.js';

export const title = 'Screens: every page on a small laptop and on a wide monitor, with keys instead of buttons';
export const bare = true;
export const weight = 4;
export const limit = 100;

export default sweep([1366, 768, 'pc'], [2560, 1080, 'pc']);
