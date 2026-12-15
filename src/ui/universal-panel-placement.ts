export interface PanelBounds {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

export interface PreviewPlacement {
  readonly left: number;
  readonly width: number;
  readonly anchorY: number;
  readonly maxHeight: number;
  readonly above: boolean;
}

const inset = 12;
const editorGap = 8;
const minWidth = 200;
const minHeight = 112;
const maxWidth = 360;

/** Find room for the actions and a scrollable excerpt without obscuring the editor. */
export function placePreview(
  viewport: PanelBounds,
  editor: PanelBounds,
): PreviewPlacement | undefined {
  const left = viewport.left + inset;
  const top = viewport.top + inset;
  const right = viewport.right - inset;
  const bottom = viewport.bottom - inset;
  const width = Math.min(maxWidth, right - left);
  if (width < minWidth || bottom - top < minHeight) return;

  const aboveEnd = Math.min(bottom, editor.top - editorGap);
  const belowStart = Math.max(top, editor.bottom + editorGap);
  const heightAbove = aboveEnd - top;
  const heightBelow = bottom - belowStart;
  if (Math.max(heightAbove, heightBelow) >= minHeight) {
    const above = heightAbove > heightBelow;
    return {
      left: Math.max(left, Math.min(editor.right - width, right - width)),
      width,
      anchorY: above ? aboveEnd : belowStart,
      maxHeight: above ? heightAbove : heightBelow,
      above,
    };
  }

  const leftEnd = Math.min(right, editor.left - editorGap);
  const rightStart = Math.max(left, editor.right + editorGap);
  const roomLeft = leftEnd - left;
  const roomRight = right - rightStart;
  const panelWidth = Math.min(maxWidth, Math.max(roomLeft, roomRight));
  if (panelWidth < minWidth) return;

  return {
    left: roomLeft > roomRight ? leftEnd - panelWidth : rightStart,
    width: panelWidth,
    anchorY: top,
    maxHeight: bottom - top,
    above: false,
  };
}
