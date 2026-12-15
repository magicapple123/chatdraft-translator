import { describe, expect, it } from 'vitest';

import { placePreview } from '../../src/ui/universal-panel-placement';

const narrow = { left: 0, top: 0, right: 320, bottom: 600 };

describe('Universal Mode preview placement', () => {
  it('uses the room above a bottom-docked editor and stays inside the viewport', () => {
    const placement = placePreview(narrow, { left: 80, top: 514, right: 309, bottom: 588 });

    expect(placement).toEqual({
      left: 12,
      width: 296,
      anchorY: 506,
      maxHeight: 494,
      above: true,
    });
  });

  it('uses the room below an editor near the top', () => {
    const placement = placePreview(narrow, { left: 80, top: 10, right: 309, bottom: 110 });

    expect(placement).toEqual({
      left: 12,
      width: 296,
      anchorY: 118,
      maxHeight: 470,
      above: false,
    });
  });

  it('respects offsets in the visible viewport', () => {
    const placement = placePreview(
      { left: 40, top: 60, right: 400, bottom: 480 },
      { left: 0, top: -5, right: 180, bottom: 116 },
    );

    expect(placement).toEqual({
      left: 52,
      width: 336,
      anchorY: 124,
      maxHeight: 344,
      above: false,
    });
  });

  it.each([
    [{ left: 30, top: 5, right: 290, bottom: 285 }, 298, 330],
    [{ left: 410, top: 5, right: 700, bottom: 285 }, 42, 360],
  ] as const)('places a tall editor beside a bounded preview', (editor, left, width) => {
    expect(placePreview({ left: 0, top: 0, right: 640, bottom: 290 }, editor)).toEqual({
      left,
      width,
      anchorY: 12,
      maxHeight: 266,
      above: false,
    });
  });

  it('withholds placement when the available regions cannot fit the controls', () => {
    expect(placePreview(narrow, { left: 0, top: 80, right: 320, bottom: 540 })).toBeUndefined();
    expect(
      placePreview({ ...narrow, right: 200 }, { left: 0, top: 0, right: 200, bottom: 70 }),
    ).toBeUndefined();
  });
});
