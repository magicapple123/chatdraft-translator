import { describe, expect, it } from 'vitest';

import {
  applyCustomStyleChange,
  maxCustomStyles,
  type CustomStyle,
} from '../../src/settings/custom-styles';

const fixedId = '9f1d1a7c-9e55-4a63-9f1e-2f4b0b8f6a11';

function selection(customStyles: CustomStyle[] = [], styleId = 'natural') {
  return { styleId, customStyles };
}

describe('custom style domain changes', () => {
  it('adds a trimmed style and selects it atomically', () => {
    const updated = applyCustomStyleChange(
      selection(),
      { operation: 'add', name: '  Polite  ', guidance: 'Use a courteous tone.' },
      () => fixedId,
    );
    expect(updated).toEqual({
      styleId: fixedId,
      customStyles: [{ id: fixedId, name: 'Polite', guidance: 'Use a courteous tone.' }],
    });
    expect(selection()).toEqual({ styleId: 'natural', customStyles: [] });
  });

  it('rejects invalid names, duplicate names and guidance', () => {
    const existing: CustomStyle[] = [{ id: fixedId, name: 'Polite', guidance: 'Be kind.' }];
    expect(
      applyCustomStyleChange(selection(existing), {
        operation: 'add',
        name: ' polite ',
        guidance: 'Other guidance.',
      }),
    ).toBeUndefined();
    for (const name of ['', '   ', 'x'.repeat(41)]) {
      expect(
        applyCustomStyleChange(selection(existing), { operation: 'add', name, guidance: 'Valid.' }),
      ).toBeUndefined();
    }
    expect(
      applyCustomStyleChange(selection(existing), {
        operation: 'add',
        name: 'Warm',
        guidance: '\u200b',
      }),
    ).toBeUndefined();
    expect(
      applyCustomStyleChange(selection(existing), {
        operation: 'add',
        name: 'Warm',
        guidance: '🙂'.repeat(257),
      }),
    ).toBeUndefined();
  });

  it('enforces the 20-style limit', () => {
    const full = Array.from({ length: maxCustomStyles }, (_, index) => ({
      id: crypto.randomUUID(),
      name: 'Style ' + index,
      guidance: 'Guidance ' + index,
    }));
    expect(
      applyCustomStyleChange(selection(full), {
        operation: 'add',
        name: 'One more',
        guidance: 'Too many.',
      }),
    ).toBeUndefined();
  });

  it('edits name and guidance without changing the selection', () => {
    const otherId = crypto.randomUUID();
    const styles: CustomStyle[] = [
      { id: fixedId, name: 'Polite', guidance: 'Be kind.' },
      { id: otherId, name: 'Warm', guidance: 'Be warm.' },
    ];
    expect(
      applyCustomStyleChange(selection(styles, otherId), {
        operation: 'edit',
        id: fixedId,
        name: 'Formal',
        guidance: 'Use formal wording.',
      }),
    ).toEqual({
      styleId: otherId,
      customStyles: [
        { id: fixedId, name: 'Formal', guidance: 'Use formal wording.' },
        { id: otherId, name: 'Warm', guidance: 'Be warm.' },
      ],
    });
    expect(
      applyCustomStyleChange(selection(styles, otherId), {
        operation: 'edit',
        id: fixedId,
        name: 'warm',
        guidance: 'Duplicate name.',
      }),
    ).toBeUndefined();
    expect(
      applyCustomStyleChange(selection(styles, otherId), {
        operation: 'edit',
        id: crypto.randomUUID(),
        name: 'Missing',
        guidance: 'Missing.',
      }),
    ).toBeUndefined();
  });

  it('deletes styles and falls back to natural only when deleting the selected style', () => {
    const otherId = crypto.randomUUID();
    const styles: CustomStyle[] = [
      { id: fixedId, name: 'Polite', guidance: 'Be kind.' },
      { id: otherId, name: 'Warm', guidance: 'Be warm.' },
    ];
    expect(
      applyCustomStyleChange(selection(styles, fixedId), { operation: 'delete', id: fixedId }),
    ).toEqual({
      styleId: 'natural',
      customStyles: [{ id: otherId, name: 'Warm', guidance: 'Be warm.' }],
    });
    expect(
      applyCustomStyleChange(selection(styles, fixedId), { operation: 'delete', id: otherId }),
    ).toEqual({
      styleId: fixedId,
      customStyles: [{ id: fixedId, name: 'Polite', guidance: 'Be kind.' }],
    });
    expect(
      applyCustomStyleChange(selection(styles, fixedId), {
        operation: 'delete',
        id: crypto.randomUUID(),
      }),
    ).toBeUndefined();
  });
});
