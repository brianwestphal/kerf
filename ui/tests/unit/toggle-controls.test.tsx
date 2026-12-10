import { afterEach, describe, expect, it } from 'vitest';

import { Checkbox } from '../../src/components/forms/checkbox/checkbox.js';
import { wireCheckboxes } from '../../src/components/forms/checkbox/wiring/wire-checkboxes.js';
import { RadioGroup } from '../../src/components/forms/radio-group/radio-group.js';
import { Switch } from '../../src/components/forms/switch/switch.js';

const render = (markup: unknown) => {
  const host = document.createElement('div');
  host.innerHTML = String(markup);
  document.body.append(host);
  return host.firstElementChild as HTMLElement;
};

afterEach(() => {
  document.body.replaceChildren();
});

describe('Checkbox', () => {
  it('renders a native checkbox inside its label at the default size', () => {
    const root = render(Checkbox({ label: 'Email' }));
    expect(root.className).toBe('kui-checkbox');
    expect(root.dataset).toMatchObject({
      component: 'checkbox',
      size: 'default',
    });
    const input = root.querySelector<HTMLInputElement>('input')!;
    expect(input.type).toBe('checkbox');
    expect(input.closest('label')!.textContent).toBe('Email');
    expect(input.checked).toBe(false);
    for (const attribute of [
      'aria-description',
      'aria-invalid',
      'data-indeterminate',
      'data-action',
      'name',
      'value',
      'form',
      'id',
      'disabled',
      'required',
    ])
      expect(input.hasAttribute(attribute)).toBe(false);
    expect(
      root.querySelector('.kui-checkbox__box')!.getAttribute('aria-hidden'),
    ).toBe('true');
    expect(root.querySelector('.kui-checkbox__hint')).toBe(null);
    expect(root.querySelector('.kui-checkbox__error')).toBe(null);
    expect(root.hasAttribute('data-invalid')).toBe(false);
  });

  it('carries state, form attributes, description, and protected metadata', () => {
    const root = render(
      Checkbox({
        label: 'Terms',
        checked: true,
        indeterminate: true,
        name: 'terms',
        value: 'yes',
        hint: 'Read them first.',
        error: 'Accept to continue.',
        size: 'compact',
        disabled: true,
        required: true,
        action: 'accept',
        form: 'signup',
        id: 'terms',
        className: 'wide',
        slot: 'start',
        rootAttributes: { 'data-key': 'terms', 'data-size': 'default' },
      }),
    );
    expect(root.className).toBe('kui-checkbox wide');
    expect(root.getAttribute('slot')).toBe('start');
    expect(root.dataset).toMatchObject({ key: 'terms', size: 'compact' });
    expect(root.hasAttribute('data-invalid')).toBe(true);
    const input = root.querySelector<HTMLInputElement>('input')!;
    expect(input).toMatchObject({
      checked: true,
      name: 'terms',
      value: 'yes',
      disabled: true,
      required: true,
      id: 'terms',
    });
    expect(input.getAttribute('form')).toBe('signup');
    expect(input.dataset.action).toBe('accept');
    expect(input.hasAttribute('data-indeterminate')).toBe(true);
    expect(input.getAttribute('aria-description')).toBe(
      'Read them first. Accept to continue.',
    );
    expect(input.getAttribute('aria-invalid')).toBe('true');
    for (const part of ['hint', 'error'])
      expect(
        root
          .querySelector(`.kui-checkbox__${part}`)!
          .getAttribute('aria-hidden'),
      ).toBe('true');
  });

  it('includes the error after the two supporting lines', () => {
    const root = render(
      Checkbox({
        label: 'Include suggestions',
        id: 'suggestions',
        hint: 'Adds drafts to the export.',
        hintDetail: 'Early testing.',
        error: 'Select a destination first.',
      }),
    );
    const control = root.querySelector('input')!;
    expect(control.getAttribute('aria-describedby')).toBe(
      'suggestions-hint suggestions-hint-detail suggestions-error',
    );
    expect(root.querySelector('#suggestions-error')!.textContent).toBe(
      'Select a destination first.',
    );
    expect(control.getAttribute('aria-invalid')).toBe('true');
    const withoutHint = render(
      Checkbox({
        label: 'Include drafts',
        id: 'drafts',
        hintDetail: 'Early testing.',
      }),
    );
    expect(
      withoutHint.querySelector('input')!.getAttribute('aria-describedby'),
    ).toBe('drafts-hint-detail');
  });
});

describe.each([
  ['Checkbox', Checkbox],
  ['Switch', Switch],
] as const)('%s supporting detail', (_name, Toggle) => {
  it('references the two visible lines in order outside the label', () => {
    const root = render(
      Toggle({
        label: 'Experimental setting',
        id: 'experimental',
        hint: 'Explains the setting.',
        hintDetail: 'Early testing.',
      }),
    );
    const control = root.querySelector('input')!;
    const detail = root.querySelector('em')!;
    expect(control.getAttribute('aria-describedby')).toBe(
      'experimental-hint experimental-hint-detail',
    );
    expect(control.hasAttribute('aria-description')).toBe(false);
    expect(control.closest('label')!.textContent).toBe('Experimental setting');
    expect(detail.id).toBe('experimental-hint-detail');
    expect(detail.previousElementSibling!.id).toBe('experimental-hint');
    expect(detail.textContent).toBe('Early testing.');
  });

  it('preserves the full description when there is no input id', () => {
    const root = render(
      Toggle({
        label: 'Experimental setting',
        hint: 'Explains the setting.',
        hintDetail: 'Early testing.',
      }),
    );
    const control = root.querySelector('input')!;
    expect(control.hasAttribute('aria-describedby')).toBe(false);
    expect(control.getAttribute('aria-description')).toBe(
      'Explains the setting. Early testing.',
    );
    expect(root.querySelector('em')!.hasAttribute('id')).toBe(false);
  });
});

describe('wireCheckboxes', () => {
  const flush = () =>
    new Promise((resolve) => globalThis.setTimeout(resolve, 0));

  it('sets the native mixed state and keeps it in step with renders', async () => {
    const root = document.createElement('div');
    root.innerHTML = String(
      <>
        {Checkbox({ label: 'All', indeterminate: true })}
        {Checkbox({ label: 'One' })}
      </>,
    );
    document.body.append(root);
    const [all, one] = [...root.querySelectorAll('input')];
    const stop = wireCheckboxes(root);
    expect(all!.indeterminate).toBe(true);
    expect(one!.indeterminate).toBe(false);

    all!.removeAttribute('data-indeterminate');
    one!.setAttribute('data-indeterminate', '');
    await flush();
    expect(all!.indeterminate).toBe(false);
    expect(one!.indeterminate).toBe(true);

    // Added checkboxes, alone or inside a subtree, are synced too.
    const added = render(Checkbox({ label: 'Two', indeterminate: true }));
    root.append(added);
    const bare = document.createElement('input');
    bare.type = 'checkbox';
    bare.setAttribute('data-indeterminate', '');
    root.append(bare, document.createTextNode('text'));
    // Other elements carrying the marker are ignored.
    const other = document.createElement('div');
    root.append(other);
    await flush();
    other.setAttribute('data-indeterminate', '');
    await flush();
    expect(added.querySelector('input')!.indeterminate).toBe(true);
    expect(bare.indeterminate).toBe(true);

    stop();
    all!.setAttribute('data-indeterminate', '');
    await flush();
    expect(all!.indeterminate).toBe(false);
  });
});

describe('RadioGroup', () => {
  const choices = [
    { value: 'a', label: 'Compact' },
    { value: 'b', label: 'Balanced', hint: 'The default.' },
    { value: 'c', label: 'Roomy', disabled: true },
  ] as const;

  it('renders a labeled native fieldset of radios', () => {
    const root = render(
      RadioGroup({ label: 'Density', name: 'density', choices, value: 'b' }),
    );
    expect(root.localName).toBe('fieldset');
    expect(root.getAttribute('role')).toBe('radiogroup');
    expect(root.dataset).toMatchObject({
      component: 'radio-group',
      size: 'default',
      orientation: 'vertical',
    });
    expect(root.querySelector('legend')!.textContent).toBe('Density');
    for (const attribute of [
      'aria-label',
      'aria-description',
      'aria-invalid',
      'aria-required',
      'disabled',
      'id',
      'data-invalid',
    ])
      expect(root.hasAttribute(attribute)).toBe(false);
    const radios = [...root.querySelectorAll<HTMLInputElement>('input')];
    expect(radios.map((radio) => [radio.value, radio.checked])).toEqual([
      ['a', false],
      ['b', true],
      ['c', false],
    ]);
    expect(radios.every((radio) => radio.name === 'density')).toBe(true);
    expect(radios[2]!.disabled).toBe(true);
    expect(radios[1]!.getAttribute('aria-description')).toBe('The default.');
    expect(radios[0]!.hasAttribute('aria-description')).toBe(false);
    expect(radios[0]!.closest('label')!.textContent).toBe('Compact');
    expect(
      root.querySelector('.kui-radio-group__choice-hint')!.textContent,
    ).toBe('The default.');
    expect(root.querySelector('.kui-radio-group__hint')).toBe(null);
    expect(root.querySelector('.kui-radio-group__error')).toBe(null);
  });

  it('carries naming, description, validation, and form attributes', () => {
    const root = render(
      RadioGroup({
        ariaLabel: 'Channel',
        name: 'channel',
        choices,
        hint: 'Pick one.',
        error: 'Required.',
        size: 'compact',
        orientation: 'horizontal',
        required: true,
        disabled: true,
        action: 'pick',
        form: 'settings',
        id: 'channel',
        className: 'wide',
        slot: 'start',
        rootAttributes: { 'data-key': 'channel', 'data-orientation': 'x' },
      }),
    );
    expect(root.querySelector('legend')).toBe(null);
    expect(root.getAttribute('aria-label')).toBe('Channel');
    expect(root.getAttribute('aria-description')).toBe('Pick one. Required.');
    expect(root.getAttribute('aria-invalid')).toBe('true');
    expect(root.getAttribute('aria-required')).toBe('true');
    expect((root as HTMLFieldSetElement).disabled).toBe(true);
    expect(root.id).toBe('channel');
    expect(root.className).toBe('kui-radio-group wide');
    expect(root.getAttribute('slot')).toBe('start');
    expect(root.dataset).toMatchObject({
      key: 'channel',
      size: 'compact',
      orientation: 'horizontal',
    });
    expect(root.hasAttribute('data-invalid')).toBe(true);
    const radio = root.querySelector<HTMLInputElement>('input')!;
    expect(radio.required).toBe(true);
    expect(radio.dataset.action).toBe('pick');
    expect(radio.getAttribute('form')).toBe('settings');
    expect(radio.checked).toBe(false);
  });

  it('draws preview tiles with the same native radios (KF-C29WJ9)', () => {
    const root = render(
      RadioGroup({
        label: 'Theme',
        name: 'theme',
        presentation: 'tiles',
        orientation: 'horizontal',
        value: 'dark',
        rootAttributes: { 'data-presentation': 'list' },
        choices: [
          {
            value: 'light',
            label: 'Light',
            hint: 'Bright surfaces.',
            preview: <svg data-art="light" />,
          },
          { value: 'dark', label: 'Dark', preview: <svg data-art="dark" /> },
          { value: 'plain', label: 'Plain', disabled: true },
        ],
      }),
    );
    expect(root.dataset.presentation).toBe('tiles');
    // The grid always wraps, so the orientation marker is not rendered.
    expect(root.hasAttribute('data-orientation')).toBe(false);
    const tiles = [...root.querySelectorAll('.kui-radio-group__tile')];
    expect(tiles).toHaveLength(3);
    expect(root.querySelector('.kui-radio-group__circle')).toBe(null);
    const radios = [...root.querySelectorAll<HTMLInputElement>('input')];
    expect(radios.map((radio) => [radio.value, radio.checked])).toEqual([
      ['light', false],
      ['dark', true],
      ['plain', false],
    ]);
    expect(radios.every((radio) => radio.name === 'theme')).toBe(true);
    expect(radios[2]!.disabled).toBe(true);
    // The radio comes first, then the decorative frame with the artwork and
    // the check, then the label (its name) and the hint (its description).
    const [first] = tiles;
    expect([...first!.children].map((child) => child.className)).toEqual([
      'kui-radio-group__input',
      'kui-radio-group__preview',
      'kui-radio-group__choice-label',
      'kui-radio-group__choice-hint',
    ]);
    const preview = first!.querySelector('.kui-radio-group__preview')!;
    expect(preview.getAttribute('aria-hidden')).toBe('true');
    expect(preview.querySelector('svg[data-art="light"]')).not.toBe(null);
    expect(
      preview.querySelector('.kui-radio-group__check [data-lucide="check"]'),
    ).not.toBe(null);
    expect(
      first!.querySelector('.kui-radio-group__choice-label')!.textContent,
    ).toBe('Light');
    expect(radios[0]!.getAttribute('aria-description')).toBe(
      'Bright surfaces.',
    );
    // A choice without artwork still draws its frame and check.
    expect(
      tiles[2]!.querySelector(
        '.kui-radio-group__preview > svg:not([data-lucide])',
      ),
    ).toBe(null);
    expect(tiles[2]!.querySelector('.kui-radio-group__check')).not.toBe(null);
    expect(tiles[2]!.querySelector('.kui-radio-group__choice-hint')).toBe(null);
  });

  it('ignores a preview in the default list presentation', () => {
    const root = render(
      RadioGroup({
        label: 'Theme',
        name: 'theme',
        choices: [{ value: 'light', label: 'Light', preview: <svg /> }],
      }),
    );
    expect(root.hasAttribute('data-presentation')).toBe(false);
    expect(root.querySelector('.kui-radio-group__preview')).toBe(null);
    expect(root.querySelector('svg')).toBe(null);
  });
});

describe('Switch', () => {
  it('renders a native checkbox with the switch role', () => {
    const root = render(Switch({ label: 'Live updates' }));
    expect(root.className).toBe('kui-switch');
    expect(root.dataset).toMatchObject({
      component: 'switch',
      size: 'default',
    });
    const input = root.querySelector<HTMLInputElement>('input')!;
    expect(input.type).toBe('checkbox');
    expect(input.getAttribute('role')).toBe('switch');
    expect(input.checked).toBe(false);
    expect(input.closest('label')!.textContent).toBe('Live updates');
    for (const attribute of [
      'aria-description',
      'data-action',
      'name',
      'value',
      'form',
      'id',
      'disabled',
    ])
      expect(input.hasAttribute(attribute)).toBe(false);
    expect(root.querySelector('.kui-switch__hint')).toBe(null);
  });

  it('uses its detail as the description when no hint is supplied', () => {
    const root = render(
      Switch({
        label: 'Experimental setting',
        id: 'experimental',
        hintDetail: 'Early testing.',
      }),
    );
    expect(root.querySelector('input')!.getAttribute('aria-describedby')).toBe(
      'experimental-hint-detail',
    );
    expect(root.querySelector('.kui-switch__hint')).toBe(null);
  });

  it('takes label placement from the prop and protects it from extension attributes', () => {
    const props = {
      label: 'Group new tickets automatically',
      rootAttributes: { 'data-label-placement': 'start' },
    };
    expect(render(Switch(props)).hasAttribute('data-label-placement')).toBe(
      false,
    );
    // KF-CQYM8J: hidden keeps the label as the switch's accessible name.
    for (const labelPlacement of ['end', 'start', 'hidden'] as const) {
      const root = render(Switch({ ...props, labelPlacement }));
      expect(root.dataset.labelPlacement).toBe(labelPlacement);
      expect(root.querySelector('input')!.closest('label')!.textContent).toBe(
        props.label,
      );
    }
  });

  it('carries state, form attributes, a hint, and protected metadata', () => {
    const root = render(
      Switch({
        label: 'Avatars',
        checked: true,
        name: 'avatars',
        value: 'on',
        hint: 'Shown beside names.',
        size: 'compact',
        disabled: true,
        action: 'toggle-avatars',
        form: 'prefs',
        id: 'avatars',
        className: 'wide',
        slot: 'end',
        rootAttributes: { 'data-key': 'avatars', 'data-component': 'x' },
      }),
    );
    expect(root.className).toBe('kui-switch wide');
    expect(root.getAttribute('slot')).toBe('end');
    expect(root.dataset).toMatchObject({
      key: 'avatars',
      component: 'switch',
      size: 'compact',
    });
    const input = root.querySelector<HTMLInputElement>('input')!;
    expect(input).toMatchObject({
      checked: true,
      name: 'avatars',
      value: 'on',
      disabled: true,
      id: 'avatars',
    });
    expect(input.getAttribute('form')).toBe('prefs');
    expect(input.dataset.action).toBe('toggle-avatars');
    expect(input.getAttribute('aria-description')).toBe('Shown beside names.');
    expect(
      root.querySelector('.kui-switch__hint')!.getAttribute('aria-hidden'),
    ).toBe('true');
  });
});
