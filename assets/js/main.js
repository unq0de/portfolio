// @ts-check
/**
 * jbre.dev entry point. Every module is progressive enhancement: the page is
 * complete without JavaScript, and each module only adds to it.
 */
import { initReactive } from './modules/reactive.js';
import { initTheme } from './modules/theme.js';
import { initStackLinks } from './modules/stack-links.js';
import { initGithubLive } from './modules/github-live.js';
import { initClipboard } from './modules/clipboard.js';
import { initShortcuts } from './modules/shortcuts.js';
import { initMeta } from './modules/meta.js';

initReactive();
initTheme();
initStackLinks();
initClipboard();
initShortcuts();
initMeta();
void initGithubLive();
