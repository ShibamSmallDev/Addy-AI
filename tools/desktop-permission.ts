import path from 'path';
import type { PermissionCategory } from '../execution/types';
import { DESKTOP_TOOLS } from '../tools/desktop-tools';

export interface DesktopPermission {
  category: PermissionCategory;
  resource: string;
  operation: string;
}

const FILE_READ_TOOLS = new Set([
  'readFile', 'readPdf', 'listFiles', 'searchFiles', 'openFolder',
]);
const FILE_WRITE_TOOLS = new Set([
  'createFile', 'createPythonFile', 'writeCodeFile', 'createProjectFolder',
  'renameFile', 'moveFile',
]);
const FILE_DELETE_TOOLS = new Set(['deleteFile']);

const TERMINAL_TOOLS = new Set(['runPythonScript']);

export function desktopPermissionFor(tool: string, args: Record<string, unknown> = {}): DesktopPermission | null {
  if (!DESKTOP_TOOLS.has(tool)) return null;
  if (FILE_READ_TOOLS.has(tool)) {
    const p = (args.path ?? args.folder ?? args.under ?? args.name) as string | undefined;
    return { category: 'FILE_READ', resource: p ? String(p) : process.cwd(), operation: tool };
  }
  if (FILE_WRITE_TOOLS.has(tool)) {
    const p = (args.path ?? args.destination ?? args.name) as string | undefined;
    const resource = p ? String(p) : (args.name ? path.join(String(args.path ?? process.cwd()), String(args.name)) : process.cwd());
    return { category: 'FILE_WRITE', resource, operation: tool };
  }
  if (FILE_DELETE_TOOLS.has(tool)) {
    const p = (args.path ?? args.destination) as string | undefined;
    return { category: 'FILE_DELETE', resource: p ? String(p) : process.cwd(), operation: tool };
  }
  if (TERMINAL_TOOLS.has(tool)) {
    const p = (args.path) as string | undefined;
    return { category: 'TERMINAL_EXECUTE', resource: 'terminal', operation: p ? `python ${p}` : 'python' };
  }
  // Power / auto-start / system settings keep their own confirmation gate in the
  // Python sidecar; permission category is DESKTOP_CONTROL (ALLOW by default).
  return { category: 'DESKTOP_CONTROL', resource: tool, operation: tool };
}

// P1-5: lock key assignment. A single call acquires at most one lock.
const DESKTOP_INPUT_TOOLS = new Set([
  'mouseMove','mouseMoveRelative','mouseGetPosition','mouseClick','mouseRightClick','mouseDoubleClick',
  'mouseDown','mouseUp','mouseScroll','mouseDrag',
  'typeText','pressKey','pressKeyCombination','injectText','injectTextAndSubmit','keyboardMacro','holdKey','releaseKey',
  'copySelected','pasteClipboard','getClipboard','clearClipboard',
  'takeScreenshot','saveScreenshot','analyzeScreenshot','readScreen','locateElement','getScreenElements',
  'focusWindow','snapWindow','switchApplication','minimizeWindow','maximizeWindow','closeWindow','closeApplication',
  'openApplication','openWebsite','openFolder','speakText','showDesktopNotification',
  'volumeUp','volumeDown','muteToggle','setVolume','mediaPlayPause','mediaNextTrack','mediaPrevTrack','mediaStop',
  'brightnessUp','brightnessDown','setBrightness','requestPowerAction','executePowerAction',
  'enableAutoStart','disableAutoStart','getAutoStartStatus',
]);

const BROWSER_TOOLS = new Set([
  'desktopBrowserOpen','desktopBrowserNavigate','desktopBrowserOpenTab','desktopBrowserCloseTab','desktopBrowserSearch',
  'desktopBrowserGetSemanticTree','desktopBrowserClick','desktopBrowserType','desktopBrowserFillForm',
  'desktopBrowserExtractText','desktopBrowserScreenshot','desktopBrowserConnectCdp','desktopBrowserGoBack',
  'desktopBrowserGoForward','desktopBrowserScroll','browserOpen','browserNavigate','browserSearch','browserClick',
  'browserType','browserScroll','browserGoBack',
]);

const FILE_TOOLS = new Set([
  'createFile','readFile','readPdf','renameFile','deleteFile','moveFile','openFolder','listFiles','searchFiles',
  'createPythonFile','writeCodeFile','createProjectFolder','runPythonScript',
]);

export function desktopLockKey(tool: string, args: Record<string, unknown> = {}): string | null {
  if (DESKTOP_INPUT_TOOLS.has(tool)) return 'desktop:input';
  if (BROWSER_TOOLS.has(tool)) return 'browser:session';
  if (FILE_TOOLS.has(tool)) {
    const p = (args.path ?? args.folder ?? args.under ?? args.destination ?? args.name) as string | undefined;
    if (!p) return 'file:workspace';
    const parent = path.dirname(String(p));
    return `file:${parent}`;
  }
  return null;
}