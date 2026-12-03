import { describe, expect, it } from 'vitest';

import { Checkbox } from '../../src/checkbox.js';
import { Select } from '../../src/select.js';
import { Switch } from '../../src/switch.js';
import { TextField } from '../../src/text-field.js';

function parse(content: { toString(): string }): HTMLElement {
  const host = document.createElement('div');
  host.innerHTML = String(content);
  return host.firstElementChild as HTMLElement;
}

const accessory = (
  <button type="button" data-scope>
    Change Scope
  </button>
);

describe('field label accessories', () => {
  it('puts each accessory outside a native label, including multiline TextField', () => {
    for (const field of [
      <Switch label="Updates" labelAccessory={accessory} />,
      <Checkbox label="Summary" labelAccessory={accessory} />,
      <TextField label="Name" labelAccessory={accessory} />,
      <TextField label="Notes" multiline labelAccessory={accessory} />,
    ]) {
      const root = parse(field);
      const scope = root.querySelector('[data-scope]')!;
      const control = root.querySelector('input, textarea')!;
      expect(scope.closest('label')).toBeNull();
      expect(control.closest('label')).not.toBeNull();
    }
    expect(
      parse(
        <TextField ariaLabel="Name" labelAccessory={accessory} />,
      ).querySelector('[data-scope]'),
    ).toBeNull();
  });

  it('keeps Select’s accessory independent in live and placeholder renders', () => {
    const choice = [{ value: 'project', label: 'Project' }] as const;
    for (const placeholder of [false, true]) {
      const labeled = parse(
        <Select
          name="visibility"
          label="Visibility"
          choices={choice}
          value="project"
          placeholder={placeholder}
          labelAccessory={accessory}
        />,
      );
      expect(
        labeled.querySelector('[data-scope]')?.closest('[aria-hidden="true"]'),
      ).toBeNull();
      if (!placeholder)
        expect(
          labeled
            .querySelector('[role="combobox"]')
            ?.getAttribute('aria-label'),
        ).toBe('Visibility');
      const unlabeled = parse(
        <Select
          name="visibility"
          ariaLabel="Visibility"
          choices={choice}
          value="project"
          placeholder={placeholder}
          labelAccessory={accessory}
        />,
      );
      expect(unlabeled.querySelector('[data-scope]')).toBeNull();
    }
  });
});
