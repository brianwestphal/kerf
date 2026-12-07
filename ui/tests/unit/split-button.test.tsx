import { describe, expect, expectTypeOf, it } from 'vitest';

import { SplitButton } from '../../src/components/actions/split-button/split-button.js';

describe('SplitButton', () => {
  it('renders two native buttons in a group on the brand fill by default', () => {
    const html = String(
      SplitButton({
        label: 'Deploy',
        action: 'deploy',
        optionsLabel: 'Deploy Options',
        optionsAction: 'deploy-options',
      }),
    );
    expect(html).toContain(
      '<div class="kui-split-button" data-component="split-button" data-tone="brand" role="group">',
    );
    expect(html).toContain(
      '<button type="button" class="kui-split-button__primary" data-action="deploy"><span class="kui-split-button__label">Deploy</span></button>',
    );
    expect(html).toContain(
      'class="kui-split-button__options" data-action="deploy-options" aria-label="Deploy Options" aria-haspopup="menu" aria-expanded="false" title="Deploy Options">',
    );
    expect(html).not.toContain('disabled');
    expect(html).not.toContain('aria-busy');
  });

  it('reflects tone, fill, busy, expanded, controls, disabled halves, and metadata', () => {
    const html = String(
      SplitButton({
        label: 'Codex Running',
        accessibleLabel: 'Codex workflow is running',
        action: 'drive',
        icon: <svg />,
        optionsLabel: 'Choose provider',
        optionsAction: 'drive-options',
        optionsExpanded: true,
        optionsPopup: 'dialog',
        optionsControls: 'drive-menu',
        tone: 'neutral',
        fill: true,
        busy: true,
        disabled: true,
        optionsDisabled: true,
        title: 'Already running',
        className: 'drive',
        slot: 'footer',
        rootAttributes: {
          'data-workflow': 'drive',
          'data-tone': 'danger',
        } as unknown as Record<`data-${string}`, string>,
      }),
    );
    expect(html).toContain('data-workflow="drive"');
    expect(html).toContain(
      'class="kui-split-button drive" data-component="split-button" data-tone="neutral" data-fill="true" data-busy="true" role="group" slot="footer"',
    );
    expect(html).toContain(
      'aria-label="Codex workflow is running" aria-busy="true" title="Already running" disabled>',
    );
    // A busy primary shows the spinner instead of its icon.
    expect(html).toContain('kui-loading-spinner');
    expect(html).not.toContain('<svg></svg>');
    expect(html).toContain(
      'aria-haspopup="dialog" aria-expanded="true" aria-controls="drive-menu" title="Choose provider" disabled>',
    );
  });

  it('shows the icon when idle', () => {
    expect(
      String(
        SplitButton({
          label: 'Drive',
          action: 'drive',
          icon: <svg />,
          optionsLabel: 'Options',
          optionsAction: 'options',
        }),
      ),
    ).toContain(
      '<span class="kui-split-button__icon" aria-hidden="true"><svg></svg></span>',
    );
  });

  it('renders a named icon-only toggle and keeps the options trigger independent', () => {
    const props = {
      icon: <svg />,
      accessibleLabel: 'Add to Up Next',
      action: 'toggle-destination',
      optionsLabel: 'Choose Destination',
      optionsAction: 'destination-menu',
      optionsControls: 'destinations',
      emphasis: 'secondary' as const,
      pressed: false,
    };
    const host = document.createElement('div');
    host.innerHTML = String(SplitButton(props));
    const group = host.firstElementChild!;
    const [primary, options] = group.querySelectorAll('button');
    expect(group.getAttribute('data-emphasis')).toBe('secondary');
    expect(group.hasAttribute('data-icon-only')).toBe(true);
    expect(primary!.hasAttribute('aria-pressed')).toBe(true);
    expect(primary!.getAttribute('aria-pressed')).toBe('false');
    expect(primary!.getAttribute('aria-label')).toBe(props.accessibleLabel);
    expect(primary!.querySelector('.kui-split-button__label')).toBeNull();
    expect(options!.hasAttribute('aria-pressed')).toBe(false);
    expect(options!.getAttribute('aria-controls')).toBe('destinations');
    expect(options!.getAttribute('aria-haspopup')).toBe('menu');
    host.innerHTML = String(SplitButton({ ...props, pressed: true }));
    expect(host.querySelector('button')!.getAttribute('aria-pressed')).toBe(
      'true',
    );

    type Props = Parameters<typeof SplitButton>[0];
    expectTypeOf<
      Omit<typeof props, 'accessibleLabel'> extends Props ? true : false
    >().toEqualTypeOf<false>();
    expectTypeOf<
      Omit<typeof props, 'icon'> extends Props ? true : false
    >().toEqualTypeOf<false>();
  });

  it('allows quiet labeled actions and protects the icon-only and emphasis markers', () => {
    const html = String(
      SplitButton({
        label: 'Deploy',
        action: 'deploy',
        optionsLabel: 'Deploy Options',
        optionsAction: 'options',
        emphasis: 'plain',
        rootAttributes: {
          'data-emphasis': 'secondary',
          'data-icon-only': '',
        } as unknown as Record<`data-${string}`, string>,
      }),
    );
    expect(html).toContain('data-emphasis="plain"');
    expect(html).not.toContain('data-icon-only');
    expect(html).not.toContain('aria-pressed');
    expect(html).toContain('>Deploy</span>');
  });

  it('marks the pill shape on the group and leaves the default rounded unmarked', () => {
    const base = {
      label: 'Deploy',
      action: 'deploy',
      optionsLabel: 'Deploy Options',
      optionsAction: 'deploy-options',
    };
    expect(String(SplitButton({ ...base, shape: 'pill' }))).toContain(
      '<div class="kui-split-button" data-component="split-button" data-tone="brand" data-shape="pill" role="group">',
    );
    expect(String(SplitButton({ ...base, shape: 'rounded' }))).not.toContain(
      'data-shape',
    );
    expect(String(SplitButton(base))).not.toContain('data-shape');
  });

  it('keeps data-shape protected from rootAttributes', () => {
    const html = String(
      SplitButton({
        label: 'Deploy',
        action: 'deploy',
        optionsLabel: 'Deploy Options',
        optionsAction: 'deploy-options',
        rootAttributes: { 'data-shape': 'pill' } as unknown as Record<
          `data-${string}`,
          string
        >,
      }),
    );
    expect(html).not.toContain('data-shape');
  });

  it('marks focusRingInset on the group and protects the marker', () => {
    const base = {
      label: 'Deploy',
      action: 'deploy',
      optionsLabel: 'Deploy Options',
      optionsAction: 'deploy-options',
    };
    expect(String(SplitButton({ ...base, focusRingInset: true }))).toContain(
      '<div class="kui-split-button" data-component="split-button" data-tone="brand" data-focus-ring-inset="true" role="group">',
    );
    expect(String(SplitButton(base))).not.toContain('data-focus-ring-inset');
    expect(
      String(SplitButton({ ...base, focusRingInset: false })),
    ).not.toContain('data-focus-ring-inset');
    const forged = String(
      SplitButton({
        ...base,
        rootAttributes: {
          'data-focus-ring-inset': 'true',
        } as unknown as Record<`data-${string}`, string>,
      }),
    );
    expect(forged).not.toContain('data-focus-ring-inset');
  });
});
