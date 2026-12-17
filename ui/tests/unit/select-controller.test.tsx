import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

const floating = vi.hoisted(() => ({
  positions: [] as { anchor: unknown; popup: HTMLElement; placement: string }[],
  stops: 0,
  updates: [] as (() => void)[],
}));

vi.mock('@floating-ui/dom', () => ({
  computePosition: (
    anchor: unknown,
    popup: HTMLElement,
    options: { placement: string },
  ) => {
    floating.positions.push({ anchor, popup, placement: options.placement });
    return Promise.resolve({ x: 10, y: 20, placement: options.placement });
  },
  autoUpdate: (_anchor: unknown, _popup: HTMLElement, update: () => void) => {
    floating.updates.push(update);
    update();
    return () => {
      floating.stops += 1;
    };
  },
  flip: () => ({ name: 'flip', fn: () => ({}) }),
  shift: () => ({ name: 'shift', fn: () => ({}) }),
  size: () => ({ name: 'size', fn: () => ({}) }),
}));

import { morph } from 'kerfjs';
import { Bell, ListFilter, Plus } from 'lucide';

import {
  installSelects,
  SELECT_TYPEAHEAD_RESET,
} from '../../src/components/forms/select/internal/select-controller.js';
import type { KuiSelectElement } from '../../src/components/forms/select/internal/select-element.js';
import {
  Select,
  type SelectChoice,
  type SelectProps,
} from '../../src/components/forms/select/select.js';
import { LucideIcon } from '../../src/components/media/lucide-icon/lucide-icon.js';
import {
  installPopoverPolyfill,
  isShown,
  resetPopovers,
} from './helpers/popover.js';

beforeAll(() => {
  installPopoverPolyfill();
  installSelects();
  installSelects();
});

beforeEach(() => {
  floating.positions.length = 0;
  floating.updates.length = 0;
  floating.stops = 0;
});

afterEach(() => {
  resetPopovers();
  document.body.replaceChildren();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const flush = () =>
  new Promise<void>((resolve) => globalThis.setTimeout(resolve, 0));

const CHOICES: SelectChoice[] = [
  { value: 'fast', label: 'Fast', icon: ListFilter },
  { value: 'balanced', label: 'Balanced' },
  { value: 'slow', label: 'Slow', disabled: true, disabledReason: 'Busy' },
  { value: 'thorough', label: 'Thorough' },
];

it('focuses the Select from its visible label and leaves accessory clicks independent', () => {
  const { root, trigger, popup, events } = setup({
    labelAccessory: (
      <button type="button" data-select-action="all">
        Scope
      </button>
    ),
  });
  const accessory = root.querySelector<HTMLButtonElement>(
    '.kui-select__label-accessory button',
  )!;
  accessory.focus();
  accessory.click();
  expect(document.activeElement).toBe(accessory);
  expect(isShown(popup)).toBe(false);
  expect(events).toEqual([]);
  root.querySelector<HTMLElement>('.kui-select__label')!.click();
  expect(document.activeElement).toBe(trigger);
});

function setup(props: Partial<SelectProps> = {}) {
  const host = document.createElement('div');
  host.innerHTML = String(
    Select({
      name: 'speed',
      label: 'Speed',
      value: 'balanced',
      choices: CHOICES,
      ...props,
    } as SelectProps),
  );
  document.body.append(host);
  const root = host.firstElementChild as KuiSelectElement;
  const trigger = root.querySelector<HTMLButtonElement>(
    '.kui-select__trigger',
  )!;
  const popup = root.querySelector<HTMLElement>('.kui-select__popup')!;
  const option = (label: string) =>
    [...root.querySelectorAll<HTMLElement>('.kui-select__option')].find(
      (element) =>
        element.querySelector('.kui-select__option-label')?.textContent ===
        label,
    )!;
  const events: string[] = [];
  root.addEventListener('input', () =>
    events.push(`input:${String(root.value)}`),
  );
  root.addEventListener('change', () =>
    events.push(`change:${String(root.value)}`),
  );
  return { host, root, trigger, popup, option, events };
}

const key = (target: Element, key: string, init: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
    ...init,
  });
  target.dispatchEvent(event);
  return event;
};

const click = (target: Element) =>
  target.dispatchEvent(
    new MouseEvent('click', { bubbles: true, cancelable: true }),
  );

const press = (target: Element) =>
  target.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));

it('formats option badges, keeps the leading icon, and leaves the closed value unbadged', () => {
  const { option, trigger } = setup({
    value: 'selected',
    choices: [
      {
        value: 'selected',
        label: 'Pending Checks',
        icon: ListFilter,
        badge: 2,
        badgeTone: 'warning',
        badgeIcon: Bell,
      },
      { value: 'over', label: 'Overflow', badge: 152 },
      { value: 'custom', label: 'Custom Cap', badge: 8, badgeMax: 5 },
      { value: 'zero', label: 'Zero', badge: 0 },
      { value: 'less', label: 'Negative', badge: -2 },
      { value: 'empty', label: 'Empty', badge: '' },
      { value: 'text', label: 'Short Text', badge: 'New' },
      { value: 'dot', label: 'Unread', badge: true },
    ],
  });
  const badge = (label: string) =>
    option(label).querySelector<HTMLElement>('.kui-select__option-badge');
  for (const label of ['Zero', 'Negative', 'Empty'])
    expect(badge(label)).toBeNull();
  expect(badge('Overflow')!.textContent).toBe('99+');
  expect(badge('Custom Cap')!.textContent).toBe('5+');
  expect(badge('Short Text')!.textContent).toBe('New');
  expect(badge('Short Text')!.dataset.tone).toBe('danger');
  expect(badge('Unread')!.dataset.size).toBe('dot');
  expect(badge('Unread')!.getAttribute('aria-hidden')).toBe('true');
  const count = badge('Pending Checks')!;
  expect(count.textContent).toBe('2');
  expect(count.dataset.tone).toBe('warning');
  expect(count.getAttribute('aria-hidden')).toBe('true');
  expect(count.querySelector('.kui-badge__icon svg')).not.toBeNull();
  expect(
    option('Pending Checks').querySelector('.kui-select__icon svg'),
  ).not.toBeNull();
  expect(trigger.textContent).toBe('Pending Checks');
  expect(trigger.querySelector('[data-component="badge"]')).toBeNull();
});

it('announces the selected accessible name with a custom trigger and restores it on reset', () => {
  const { option, root, trigger } = setup({
    value: 'release',
    renderSelected: () => <span>Custom project display</span>,
    choices: [
      {
        value: 'release',
        label: 'Release',
        ariaLabel: ' Release, 2 pending notifications ',
        badge: 2,
      },
      { value: 'design', label: 'Design', ariaLabel: ' ' },
    ],
  });

  expect(option('Release').getAttribute('aria-label')).toBe(
    'Release, 2 pending notifications',
  );
  expect(option('Design').hasAttribute('aria-label')).toBe(false);
  expect(trigger.getAttribute('aria-label')).toBe(
    'Speed: Release, 2 pending notifications',
  );
  expect(trigger.textContent).toContain('Custom project display');
  root.value = 'design';
  expect(trigger.getAttribute('aria-label')).toBe('Speed');
  root.formResetCallback();
  expect(trigger.getAttribute('aria-label')).toBe(
    'Speed: Release, 2 pending notifications',
  );
  root.value = '';
  expect(trigger.getAttribute('aria-label')).toBe('Speed');
});

it('uses the choice name alone when the visible field label is empty', () => {
  const { root, trigger } = setup({
    label: '',
    value: 'release',
    choices: [
      {
        value: 'release',
        label: 'Release',
        ariaLabel: 'Release, 2 pending notifications',
      },
    ],
  });

  expect(trigger.getAttribute('aria-label')).toBe(
    'Release, 2 pending notifications',
  );
  root.value = '';
  expect(trigger.hasAttribute('aria-label')).toBe(false);
});

it('uses a mixture of accessible and visible names in a selected summary', () => {
  const { root, trigger } = setup({
    multiple: true,
    value: ['design', 'release'],
    choices: [
      { value: 'design', label: 'Design' },
      {
        value: 'release',
        label: 'Release',
        ariaLabel: 'Release with 2 notifications',
      },
    ],
  });

  expect(trigger.getAttribute('aria-label')).toBe(
    'Speed: Design, Release with 2 notifications',
  );
  expect(trigger.textContent).toBe('Design, Release');
  root.value = ['design'];
  expect(trigger.getAttribute('aria-label')).toBe('Speed');
  expect(trigger.textContent).toBe('Design');
});

describe('Select register: the kui-select element', () => {
  it('links validation descriptions independently for repeated field names and refreshes them after a morph', async () => {
    const first = setup({ hint: 'A short hint.', error: 'Choose a value.' });
    const second = setup({ error: 'Choose another value.' });
    const firstId = first.trigger.getAttribute('aria-describedby')!;
    const secondId = second.trigger.getAttribute('aria-describedby')!;
    expect(firstId).toBeTruthy();
    expect(secondId).toBeTruthy();
    expect(firstId).not.toBe(secondId);
    const description = first.root.querySelector('.kui-select__description')!;
    expect(document.getElementById(firstId)).toBe(description);
    expect(description.querySelector('.kui-select__hint')!.textContent).toBe(
      'A short hint.',
    );
    expect(description.querySelector('.kui-select__error')!.textContent).toBe(
      'Choose a value.',
    );
    expect(document.getElementById(secondId)?.textContent).toBe(
      'Choose another value.',
    );

    const update = (error?: string) =>
      morph(
        first.host,
        Select({
          name: 'speed',
          label: 'Speed',
          value: 'balanced',
          choices: CHOICES,
          hint: 'A short hint.',
          error,
        }),
      );
    update('This choice is unavailable.');
    await flush();
    expect(first.trigger.getAttribute('aria-describedby')).toBe(firstId);
    expect(document.getElementById(firstId)?.textContent).toContain(
      'This choice is unavailable.',
    );

    update();
    await flush();
    expect(first.trigger.hasAttribute('aria-describedby')).toBe(false);
    expect(first.trigger.hasAttribute('aria-invalid')).toBe(false);
    expect(first.trigger.getAttribute('aria-description')).toBe(
      'A short hint.',
    );
    expect(second.trigger.getAttribute('aria-describedby')).toBe(secondId);

    document.getElementById(secondId)!.remove();
    await flush();
    expect(second.trigger.hasAttribute('aria-describedby')).toBe(false);
  });

  it('reports its name and single value, and sets a value', () => {
    const { root, trigger } = setup();
    expect(root).toBeInstanceOf(customElements.get('kui-select')!);
    expect(root.name).toBe('speed');
    expect(root.multiple).toBe(false);
    expect(root.value).toBe('balanced');
    root.value = 'thorough';
    expect(root.value).toBe('thorough');
    expect(trigger.querySelector('.kui-select__value')?.textContent).toBe(
      'Thorough',
    );
    // A disabled or unknown value chooses nothing.
    root.value = 'slow';
    expect(root.value).toBe('');
    expect(
      trigger
        .querySelector('.kui-select__value')
        ?.hasAttribute('data-placeholder'),
    ).toBe(true);
  });

  it('reports a multiple value in choice order', () => {
    const { root } = setup({
      multiple: true,
      value: ['thorough', 'fast'],
    } as Partial<SelectProps>);
    expect(root.multiple).toBe(true);
    expect(root.value).toEqual(['fast', 'thorough']);
    root.value = ['balanced'];
    expect(root.value).toEqual(['balanced']);
  });

  it('has no form without attachInternals', () => {
    const { root } = setup();
    expect(root.form).toBe(null);
  });

  it('has an empty name when none is rendered', () => {
    const { root } = setup({ name: undefined });
    expect(root.name).toBe('');
  });
});

describe('Select register: edges', () => {
  it('defines the element once across documents sharing a registry', () => {
    const listeners: string[] = [];
    const define = vi.spyOn(customElements, 'define');
    installSelects({
      defaultView: window,
      addEventListener: (type: string) => listeners.push(type),
    } as unknown as Document);
    expect(define).not.toHaveBeenCalled();
    expect(listeners).toContain('click');
  });

  it('focuses the listbox when it has no options', () => {
    const { trigger, popup } = setup({ choices: [], value: undefined });
    click(trigger);
    expect(document.activeElement).toBe(popup);
    expect(key(popup, 'ArrowDown').defaultPrevented).toBe(true);
  });

  it('scrolls the least amount that shows the focused option', () => {
    const { trigger, popup, option } = setup();
    click(trigger);
    Object.defineProperty(popup, 'scrollHeight', { value: 200 });
    Object.defineProperty(popup, 'clientHeight', { value: 50 });
    vi.spyOn(popup, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 100, 100, 50),
    );
    const at = (element: HTMLElement, top: number) =>
      vi
        .spyOn(element, 'getBoundingClientRect')
        .mockReturnValue(new DOMRect(0, top, 100, 20));
    at(option('Thorough'), 160);
    popup.scrollTop = 0;
    key(option('Balanced'), 'End');
    expect(popup.scrollTop).toBe(30);
    at(option('Fast'), 90);
    popup.scrollTop = 40;
    key(option('Thorough'), 'Home');
    expect(popup.scrollTop).toBe(30);
    // An option already in view leaves the scroll alone.
    at(option('Balanced'), 110);
    key(option('Fast'), 'ArrowDown');
    expect(popup.scrollTop).toBe(30);
  });

  it('returns focus to an open listbox a re-render left on the trigger', async () => {
    const { trigger, popup } = setup();
    click(trigger);
    await flush();
    // A morph back to the closed markup while focus sits on the trigger.
    trigger.focus();
    trigger.setAttribute('aria-expanded', 'false');
    await flush();
    expect(popup.contains(document.activeElement)).toBe(true);
    // Focus the person moved elsewhere stays there.
    const outside = document.body.appendChild(document.createElement('button'));
    outside.focus();
    trigger.setAttribute('aria-expanded', 'false');
    await flush();
    expect(document.activeElement).toBe(outside);
    outside.remove();
  });

  it('stops placing and resets a Select removed while open', async () => {
    const { host, root, trigger } = setup();
    click(trigger);
    await flush();
    host.remove();
    floating.updates.at(-1)!();
    expect(floating.stops).toBe(1);
    expect(root.hasAttribute('open')).toBe(false);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('restores the open state and placement a re-render morphed away', async () => {
    const { trigger, popup } = setup();
    click(trigger);
    await flush();
    const placed = floating.positions.length;
    expect(popup.style.top).toBe('20px');
    // A morph back to the rendered markup: closed trigger, no inline style.
    trigger.setAttribute('aria-expanded', 'false');
    popup.removeAttribute('style');
    await flush();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(floating.positions.length).toBe(placed + 1);
    expect(popup.style.top).toBe('20px');
    // Its own writes, and unrelated style changes, change nothing more.
    popup.style.color = 'red';
    await flush();
    expect(floating.positions.length).toBe(placed + 1);
    // Once closed it no longer restores.
    click(trigger);
    trigger.setAttribute('aria-expanded', 'false');
    popup.removeAttribute('style');
    await flush();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('keeps keyboard focus in an open listbox whose focused option a re-render removes (KF-XJPZJ3)', async () => {
    const { host, root, trigger, popup, option } = setup();
    click(trigger);
    await flush();
    key(document.activeElement!, 'End');
    expect(document.activeElement).toBe(option('Thorough'));
    // The application re-renders without the focused option.
    morph(
      host,
      Select({
        name: 'speed',
        label: 'Speed',
        value: 'balanced',
        choices: CHOICES.filter((choice) => choice.value !== 'thorough'),
      } as SelectProps),
    );
    await flush();
    expect(isShown(popup)).toBe(true);
    expect(popup.contains(document.activeElement)).toBe(true);
    key(document.activeElement!, 'ArrowDown');
    expect(popup.contains(document.activeElement)).toBe(true);
    key(document.activeElement!, 'Home');
    expect(document.activeElement).toBe(option('Fast'));
    key(document.activeElement!, 'Enter');
    expect(root.value).toBe('fast');
  });

  it('refocuses the listbox when only its focused option is removed (KF-XJPZJ3)', async () => {
    const { trigger, popup, option } = setup();
    click(trigger);
    await flush();
    key(document.activeElement!, 'End');
    // A list-only update (the trigger's attributes untouched) drops the
    // focused option; focus would otherwise fall to the body.
    option('Thorough').remove();
    await flush();
    expect(document.activeElement).toBe(option('Balanced'));
    expect(key(document.activeElement!, 'ArrowDown').defaultPrevented).toBe(
      true,
    );
    expect(popup.contains(document.activeElement)).toBe(true);
  });

  it('removes the chosen option while open, then follows a programmatic value (KF-XJPZJ3)', async () => {
    const { host, root, trigger, popup, option } = setup();
    click(trigger);
    await flush();
    expect(document.activeElement).toBe(option('Balanced'));
    morph(
      host,
      Select({
        name: 'speed',
        label: 'Speed',
        // The application's value no longer names a choice.
        value: '',
        choices: CHOICES.filter((choice) => choice.value !== 'balanced'),
      } as SelectProps),
    );
    await flush();
    expect(root.value).toBe('');
    expect(popup.contains(document.activeElement)).toBe(true);
    // Setting the value while open chooses without closing.
    root.value = 'thorough';
    expect(root.value).toBe('thorough');
    expect(isShown(popup)).toBe(true);
    expect(option('Thorough').getAttribute('aria-selected')).toBe('true');
    key(document.activeElement!, 'Escape');
    expect(isShown(popup)).toBe(false);
    expect(root.value).toBe('thorough');
  });

  it('closes when disabled while open', async () => {
    const { root, trigger, popup, option, events } = setup();
    click(trigger);
    trigger.disabled = true;
    await flush();
    expect(isShown(popup)).toBe(false);
    expect(root.hasAttribute('open')).toBe(false);
    click(option('Fast'));
    expect(events).toEqual([]);
  });

  it('ignores a click in the listbox off any option', () => {
    const { trigger, popup, events } = setup({
      choices: [
        { value: 'a', label: 'A', group: 'Letters' },
        { value: 'b', label: 'B', group: 'Letters' },
      ],
      value: 'a',
    });
    click(trigger);
    click(popup.querySelector('.kui-select__group-title')!);
    expect(isShown(popup)).toBe(true);
    expect(events).toEqual([]);
  });

  it('ignores keys inside a Select off its trigger and open listbox', () => {
    const { root, popup, option } = setup();
    const label = root.querySelector('.kui-select__label')!;
    expect(key(label, 'ArrowDown').defaultPrevented).toBe(false);
    expect(key(option('Fast'), 'ArrowDown').defaultPrevented).toBe(false);
    expect(isShown(popup)).toBe(false);
  });

  it('leaves other popovers to themselves', () => {
    const other = document.createElement('div');
    other.setAttribute('popover', 'manual');
    document.body.append(other);
    other.showPopover();
    other.hidePopover();
    expect(isShown(other)).toBe(false);
  });
});

describe('Select register: opening and closing', () => {
  it('opens from the trigger on the chosen option and places the listbox below it', async () => {
    const { root, trigger, popup, option } = setup();
    click(trigger);
    expect(isShown(popup)).toBe(true);
    expect(root.hasAttribute('open')).toBe(true);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(option('Balanced'));
    await flush();
    expect(floating.positions[0]).toMatchObject({
      anchor: trigger,
      popup,
      placement: 'bottom',
    });
    click(trigger);
    expect(isShown(popup)).toBe(false);
    expect(root.hasAttribute('open')).toBe(false);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(floating.stops).toBe(1);
  });

  it('opens on the first option when nothing is chosen', () => {
    const { trigger, option } = setup({
      value: 'none',
    } as Partial<SelectProps>);
    click(trigger);
    expect(document.activeElement).toBe(option('Fast'));
  });

  it('opens from the keyboard and finds a typed choice', () => {
    const { trigger, popup, option } = setup();
    for (const opening of ['Enter', ' ', 'ArrowDown', 'ArrowUp']) {
      expect(key(trigger, opening).defaultPrevented).toBe(true);
      expect(isShown(popup)).toBe(true);
      popup.hidePopover();
    }
    key(trigger, 'Home');
    expect(document.activeElement).toBe(option('Fast'));
    popup.hidePopover();
    key(trigger, 'End');
    expect(document.activeElement).toBe(option('Thorough'));
    popup.hidePopover();
    key(trigger, 't');
    expect(document.activeElement).toBe(option('Thorough'));
    popup.hidePopover();
    // Other keys are left alone, and a modified key never opens it.
    expect(key(trigger, 'F2').defaultPrevented).toBe(false);
    expect(key(trigger, 'a', { metaKey: true }).defaultPrevented).toBe(false);
    expect(isShown(popup)).toBe(false);
    // Keys on an open trigger are left to the open listbox.
    click(trigger);
    expect(key(trigger, 'ArrowDown').defaultPrevented).toBe(false);
  });

  it('keeps a disabled Select closed', () => {
    const { trigger, popup } = setup({ disabled: true });
    click(trigger);
    key(trigger, 'Enter');
    expect(isShown(popup)).toBe(false);
  });

  it('matches the trigger width with fitMenu', async () => {
    const { trigger, popup } = setup({ fitMenu: true });
    vi.spyOn(trigger, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 0, 180, 44),
    );
    click(trigger);
    await flush();
    expect(popup.style.width).toBe('180px');
  });

  it('closes on a press outside, not on a press inside', () => {
    const outside = document.createElement('button');
    document.body.append(outside);
    const { trigger, popup, option } = setup();
    click(trigger);
    press(option('Fast'));
    expect(isShown(popup)).toBe(true);
    press(outside);
    expect(isShown(popup)).toBe(false);
    // A Select that left the document is forgotten on the next press.
    click(trigger);
    trigger.closest('kui-select')!.remove();
    resetPopovers();
    press(outside);
  });

  it('closes with Escape (claiming it) and Tab, returning to the trigger', () => {
    const { trigger, popup } = setup();
    click(trigger);
    const escape = key(document.activeElement!, 'Escape');
    expect(escape.defaultPrevented).toBe(true);
    expect(isShown(popup)).toBe(false);
    expect(document.activeElement).toBe(trigger);
    click(trigger);
    expect(key(document.activeElement!, 'Tab').defaultPrevented).toBe(false);
    expect(isShown(popup)).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });

  it('focuses the trigger from its label', () => {
    const { root, trigger } = setup();
    click(root.querySelector('.kui-select__label')!);
    expect(document.activeElement).toBe(trigger);
  });
});

describe('Select register: choosing', () => {
  it('chooses with a click: updates the trigger, announces input then change, and closes', () => {
    const { root, trigger, popup, option, events } = setup();
    click(trigger);
    click(option('Fast'));
    expect(root.value).toBe('fast');
    expect(events).toEqual(['input:fast', 'change:fast']);
    expect(isShown(popup)).toBe(false);
    expect(document.activeElement).toBe(trigger);
    expect(trigger.querySelector('.kui-select__value')?.textContent).toBe(
      'Fast',
    );
    // The chosen icon leads the trigger.
    expect(
      trigger.querySelector(':scope > .kui-select__icon--selected svg'),
    ).not.toBe(null);
    click(trigger);
    click(option('Balanced'));
    expect(trigger.querySelector(':scope > .kui-select__icon--selected')).toBe(
      null,
    );
    // Choosing the current value again announces nothing.
    click(trigger);
    click(option('Balanced'));
    expect(events).toEqual([
      'input:fast',
      'change:fast',
      'input:balanced',
      'change:balanced',
    ]);
  });

  it('never chooses a disabled option', () => {
    const { root, trigger, popup, option } = setup();
    click(trigger);
    click(option('Slow'));
    expect(root.value).toBe('balanced');
    expect(isShown(popup)).toBe(true);
  });

  it('moves with the arrows and chooses with Enter or Space', () => {
    vi.useFakeTimers();
    const { root, trigger, option } = setup();
    click(trigger);
    const at = () => document.activeElement!;
    key(at(), 'ArrowDown');
    expect(at()).toBe(option('Slow'));
    key(at(), 'ArrowDown');
    expect(at()).toBe(option('Thorough'));
    key(at(), 'ArrowDown');
    expect(at()).toBe(option('Fast'));
    key(at(), 'ArrowUp');
    expect(at()).toBe(option('Thorough'));
    key(at(), 'Home');
    expect(at()).toBe(option('Fast'));
    key(at(), 'End');
    expect(at()).toBe(option('Thorough'));
    key(at(), 'Enter');
    expect(root.value).toBe('thorough');
    click(trigger);
    key(at(), 'ArrowUp');
    key(at(), ' ');
    // Space on the disabled Slow option chooses nothing.
    expect(root.value).toBe('thorough');
    // Typing finds a choice; Space continues a query underway.
    key(at(), 'f');
    expect(at()).toBe(option('Fast'));
    expect(key(at(), 'z').defaultPrevented).toBe(false);
    vi.advanceTimersByTime(SELECT_TYPEAHEAD_RESET);
    key(at(), 'b');
    key(at(), 'a');
    key(at(), 'Backspace');
    expect(at()).toBe(option('Balanced'));
    expect(key(at(), ' ').defaultPrevented).toBe(true);
    expect(root.value).toBe('thorough');
    // A modified key is ignored.
    expect(key(at(), 'a', { ctrlKey: true }).defaultPrevented).toBe(false);
  });

  it('finds an option that lacks its label span instead of throwing (KF-NF65PK)', () => {
    const { trigger, root } = setup();
    const thorough = [
      ...root.querySelectorAll<HTMLElement>('.kui-select__option'),
    ].find((option) => option.getAttribute('data-value') === 'thorough')!;
    thorough.textContent = 'Thorough';
    click(trigger);
    expect(() => key(document.activeElement!, 't')).not.toThrow();
    expect(document.activeElement).toBe(thorough);
  });

  it('toggles multiple choices and stays open', () => {
    const { root, trigger, popup, option, events } = setup({
      multiple: true,
      value: ['fast'],
    } as Partial<SelectProps>);
    expect(trigger.querySelector('.kui-select__value')?.textContent).toBe(
      'Fast',
    );
    click(trigger);
    click(option('Thorough'));
    expect(root.value).toEqual(['fast', 'thorough']);
    expect(isShown(popup)).toBe(true);
    key(option('Thorough'), 'Enter');
    expect(root.value).toEqual(['fast']);
    click(option('Fast'));
    expect(root.value).toEqual([]);
    expect(
      trigger
        .querySelector('.kui-select__value')
        ?.hasAttribute('data-placeholder'),
    ).toBe(true);
    expect(events).toEqual([
      'input:fast,thorough',
      'change:fast,thorough',
      'input:fast',
      'change:fast',
      'input:',
      'change:',
    ]);
  });

  it('runs the select-all and clear actions, which announce only a change', () => {
    const { root, trigger, popup, events } = setup({
      multiple: true,
      value: [],
      selectAllLabel: 'All',
      clearLabel: 'None',
    } as Partial<SelectProps>);
    click(trigger);
    const [all, none] = popup.querySelectorAll<HTMLButtonElement>(
      '[data-select-action]',
    );
    click(all!);
    expect(root.value).toEqual(['fast', 'balanced', 'thorough']);
    click(all!);
    click(none!);
    expect(root.value).toEqual([]);
    expect(events).toEqual([
      'input:fast,balanced,thorough',
      'change:fast,balanced,thorough',
      'input:',
      'change:',
    ]);
    // Enter and Space on an action are the button's own.
    expect(key(all!, 'Enter').defaultPrevented).toBe(false);
    expect(key(all!, ' ').defaultPrevented).toBe(false);
    expect(key(all!, 'x').defaultPrevented).toBe(false);
  });

  it('names an icon-only multiple trigger with its chosen labels', () => {
    const { trigger, option } = setup({
      multiple: true,
      value: ['fast'],
      selectedPresentation: 'icon-only',
      triggerIcon: <LucideIcon icon={ListFilter} name="filter" />,
      label: undefined,
      ariaLabel: 'Filter',
    } as Partial<SelectProps>);
    expect(trigger.getAttribute('aria-label')).toBe('Filter: Fast');
    click(trigger);
    click(option('Balanced'));
    expect(trigger.getAttribute('aria-label')).toBe('Filter: Fast, Balanced');
    click(option('Fast'));
    click(option('Balanced'));
    expect(trigger.getAttribute('aria-label')).toBe('Filter');
    expect(trigger.querySelector('.kui-select__value')?.textContent).toBe('');
  });

  it('leaves a custom selected rendering to the application', () => {
    const { trigger, option } = setup({
      renderSelected: (choice: SelectChoice) => <b>{choice.label}!</b>,
    } as Partial<SelectProps>);
    click(trigger);
    click(option('Fast'));
    expect(
      trigger.querySelector('.kui-select__custom-selected b')?.textContent,
    ).toBe('Balanced!');
  });

  it('ignores clicks and keys outside Selects and on non-elements', () => {
    setup();
    const plain = document.createElement('button');
    const text = document.createTextNode('x');
    document.body.append(plain, text);
    click(plain);
    key(plain, 'Enter');
    for (const type of ['click', 'keydown', 'pointerdown'])
      text.dispatchEvent(new Event(type, { bubbles: true }));
  });
});

describe('Select register: application commands', () => {
  const COMMANDS = [
    { command: 'new-speed', label: 'New speed…', icon: Plus },
    { command: 'manage', label: 'Manage speeds' },
  ];

  const withCommands = () => {
    const parts = setup({ commands: COMMANDS } as Partial<SelectProps>);
    const commands: string[] = [];
    parts.root.addEventListener('kui-select-command', (event) => {
      const detail = (event as CustomEvent<{ command: string }>).detail;
      // The popup is already closed and focus is on the trigger.
      commands.push(
        `${detail.command}:${String(isShown(parts.popup))}:${String(
          document.activeElement === parts.trigger,
        )}`,
      );
    });
    const command = (name: string) =>
      parts.popup.querySelector<HTMLButtonElement>(
        `[data-select-command="${name}"]`,
      )!;
    return { ...parts, commands, command };
  };

  it('renders commands as non-option buttons below the listbox only when given', () => {
    const { popup, command } = withCommands();
    const group = popup.querySelector('.kui-select__commands')!;
    expect(group.getAttribute('role')).toBe('group');
    expect(group.getAttribute('aria-label')).toBe('Speed');
    expect(popup.querySelector('[role="listbox"] .kui-select__command')).toBe(
      null,
    );
    expect(command('new-speed').type).toBe('button');
    expect(command('new-speed').tabIndex).toBe(-1);
    expect(command('new-speed').querySelector('svg')).not.toBe(null);
    expect(command('manage').querySelector('.kui-select__icon')).toBe(null);
    expect(command('manage').textContent).toBe('Manage speeds');
    const plain = setup().popup;
    expect(plain.querySelector('.kui-select__commands')).toBe(null);
    const empty = setup({ commands: [] } as Partial<SelectProps>).popup;
    expect(empty.querySelector('.kui-select__commands')).toBe(null);
  });

  it('runs a clicked command without changing the value', () => {
    const { root, trigger, popup, command, commands, events, option } =
      withCommands();
    click(trigger);
    click(command('new-speed'));
    expect(commands).toEqual(['new-speed:false:true']);
    expect(root.value).toBe('balanced');
    expect(events).toEqual([]);
    expect(isShown(popup)).toBe(false);
    // An ordinary choice still works afterwards.
    click(trigger);
    click(option('Fast'));
    expect(root.value).toBe('fast');
    expect(events).toEqual(['input:fast', 'change:fast']);
    expect(commands).toHaveLength(1);
  });

  it('reaches commands with the arrows after the choices, and wraps', () => {
    const { trigger, command, option } = withCommands();
    click(trigger);
    const at = () => document.activeElement!;
    key(at(), 'End');
    expect(at()).toBe(command('manage'));
    key(at(), 'ArrowUp');
    expect(at()).toBe(command('new-speed'));
    key(at(), 'ArrowUp');
    expect(at()).toBe(option('Thorough'));
    key(at(), 'ArrowDown');
    key(at(), 'ArrowDown');
    key(at(), 'ArrowDown');
    expect(at()).toBe(option('Fast'));
    key(at(), 'ArrowUp');
    expect(at()).toBe(command('manage'));
    key(at(), 'Home');
    expect(at()).toBe(option('Fast'));
  });

  it('leaves Enter, Space, and typing on a command to the native button', () => {
    const { root, trigger, command, popup } = withCommands();
    click(trigger);
    const target = command('new-speed');
    target.focus();
    expect(key(target, 'Enter').defaultPrevented).toBe(false);
    expect(key(target, ' ').defaultPrevented).toBe(false);
    expect(key(target, 'f').defaultPrevented).toBe(false);
    expect(root.value).toBe('balanced');
    expect(isShown(popup)).toBe(true);
    // Escape still closes the popup from a command.
    key(target, 'Escape');
    expect(isShown(popup)).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });
});

describe('Select register: forms', () => {
  it('submits and resets through ElementInternals', async () => {
    const values: unknown[] = [];
    const internals = {
      form: null as HTMLFormElement | null,
      setFormValue: (value: unknown) => values.push(value),
    };
    Object.defineProperty(HTMLElement.prototype, 'attachInternals', {
      configurable: true,
      value: () => internals,
    });
    const form = document.createElement('form');
    document.body.append(form);
    internals.form = form;
    form.innerHTML = String(
      Select({
        name: 'labels',
        label: 'Labels',
        multiple: true,
        value: ['fast'],
        choices: CHOICES,
      }),
    );
    const root = form.firstElementChild as KuiSelectElement;
    await flush();
    expect(root.form).toBe(form);
    const data = values.at(-1) as FormData;
    expect(data.getAll('labels')).toEqual(['fast']);
    root.value = ['fast', 'thorough'];
    expect((values.at(-1) as FormData).getAll('labels')).toEqual([
      'fast',
      'thorough',
    ]);
    root.formResetCallback();
    expect(root.value).toEqual(['fast']);
    const single = document.createElement('div');
    single.innerHTML = String(
      Select({
        name: 'speed',
        label: 'Speed',
        value: 'none',
        choices: CHOICES,
      }),
    );
    const before = values.length;
    form.append(single);
    // An empty single Select submits nothing.
    expect(values[before]).toBe(null);
    delete (HTMLElement.prototype as { attachInternals?: unknown })
      .attachInternals;
  });
});
