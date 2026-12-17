export const shortcutMessages = {
  shortcutTranslate: 'Translate draft',
  shortcutReplySuggestion: 'Suggest a reply',
  shortcutUnassigned: 'Unassigned',
  shortcutUnavailable: 'Browser shortcuts are unavailable. Check your browser settings.',
  shortcutLoading: 'Checking assigned shortcuts…',
  shortcutsBrowserHeading: 'Browser shortcuts',
  shortcutsBrowserDescription:
    'Managed by your browser. You can view the current assignments here but cannot change them in the extension.',
  shortcutsBrowserChrome:
    'Browser shortcuts are managed by Google Chrome. Change them on the browser’s extension shortcuts page.',
  shortcutsBrowserEdge:
    'Browser shortcuts are managed by Microsoft Edge. Change them on the browser’s extension shortcuts page.',
  shortcutsBrowserUnknown:
    'Could not identify this browser. Copy the address below into the address bar to open its shortcut settings.',
  shortcutOpenChrome: 'Open Chrome shortcut settings',
  shortcutOpenEdge: 'Open Edge shortcut settings',
  shortcutCopyAddress: 'Copy address',
  shortcutCopied: 'Copied',
  shortcutCopyFailed: 'Could not copy automatically. Select and copy the address above manually.',
  shortcutOpenFailed:
    'Could not open the browser settings page. Copy the address above into the address bar.',
  shortcutTest: 'Test',
  shortcutTesting: 'Testing…',
  shortcutTestNeedsAssignment: 'Assign a shortcut to this command first.',
  shortcutTestWaiting: 'Press the displayed shortcut to test · Waiting for {keys}… (3 seconds)',
  shortcutTestCancel: 'Cancel test',
  shortcutTestSuccess: 'Shortcut recognized. The browser sent this shortcut to the extension.',
  shortcutTestTimeout:
    'No shortcut event received. The combination may be used by the system, browser, or another extension, or may not take effect.',
  shortcutTestNote:
    '“Test” only confirms that the browser sends the keys as an extension command to this extension. Actual translation, reply suggestions, or undo still depends on the current page and input field. Combinations used by the system, browser, or another extension never reach the extension.',
} as const;
