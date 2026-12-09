import { mount, signal } from 'kerfjs';
import { afterEach, describe, expect, it } from 'vitest';

import { Badge } from '../../src/badge.js';
import { rem } from '../../src/css-values.js';
import { StateBanner } from '../../src/state-banner.js';
import { ToolbarText } from '../../src/toolbar-text.js';

// KF-DV0HVG: a signal handed to a text prop renders as a value hole, so a
// ticking value updates its text node without re-running the host render.
describe('bound text props', () => {
  let stop: (() => void) | undefined;
  afterEach(() => {
    stop?.();
    stop = undefined;
    document.body.innerHTML = '';
  });

  function host(render: () => unknown) {
    const root = document.createElement('div');
    document.body.append(root);
    let renders = 0;
    stop = mount(root, () => {
      renders++;
      return render() as never;
    });
    return { root, renders: () => renders };
  }

  it('updates StateBanner title, detail, and badge in place', () => {
    const title = signal('No activity for 5m');
    const detail = signal('Last event 5m ago');
    const badge = signal('5');
    const { root, renders } = host(() => (
      <StateBanner title={title} detail={detail} badge={badge} tone="warning" />
    ));
    const banner = root.querySelector('.kui-state-banner')!;
    const strong = banner.querySelector('strong')!;
    expect(strong.textContent).toBe('No activity for 5m');
    expect(banner.querySelector('.kui-state-banner__detail')!.textContent).toBe(
      'Last event 5m ago',
    );
    expect(banner.textContent).toContain('5');

    title.value = 'No activity for 6m';
    detail.value = 'Last event 6m ago';
    badge.value = '6';
    expect(renders()).toBe(1);
    expect(root.querySelector('.kui-state-banner')).toBe(banner);
    expect(banner.querySelector('strong')).toBe(strong);
    expect(strong.textContent).toBe('No activity for 6m');
    expect(banner.querySelector('.kui-state-banner__detail')!.textContent).toBe(
      'Last event 6m ago',
    );
    expect(banner.querySelector('[data-component="badge"]')!.textContent).toBe(
      '6',
    );
    expect(banner.getAttribute('role')).toBe('status');
    expect(banner.getAttribute('aria-live')).toBe('polite');
  });

  it('updates ToolbarText text and description in place', () => {
    const text = signal('Conversation');
    const description = signal('Working · 8s');
    const { root, renders } = host(() => (
      <ToolbarText
        text={text}
        description={description}
        descriptionId="progress"
        size="xlarge"
      />
    ));
    const title = root.querySelector('.kui-toolbar-text__text')!;
    const hint = root.querySelector('#progress')!;
    expect(hint.textContent).toBe('Working · 8s');

    description.value = 'Working · 9s';
    text.value = 'Renamed';
    expect(renders()).toBe(1);
    expect(root.querySelector('#progress')).toBe(hint);
    expect(hint.textContent).toBe('Working · 9s');
    expect(root.querySelector('.kui-toolbar-text__text')).toBe(title);
    expect(title.textContent).toBe('Renamed');
  });

  it('updates an action ToolbarText label in place', () => {
    const text = signal('Untitled');
    const { root, renders } = host(() => (
      <ToolbarText text={text} action="rename" />
    ));
    text.value = 'Draft';
    expect(renders()).toBe(1);
    expect(root.querySelector('button')!.textContent).toBe('Draft');
  });

  it('binds a truncating Badge tooltip to the same signal', () => {
    const label = signal('Release Runs');
    const { root, renders } = host(() => (
      <Badge maxWidth={rem(6)}>{label}</Badge>
    ));
    const badge = root.querySelector('.kui-badge')!;
    expect(badge.getAttribute('title')).toBe('Release Runs');
    label.value = 'Deployments';
    expect(renders()).toBe(1);
    expect(badge.getAttribute('title')).toBe('Deployments');
    expect(badge.querySelector('.kui-badge__label')!.textContent).toBe(
      'Deployments',
    );
  });

  it('renders the current value outside a mount', () => {
    const output = String(
      <StateBanner title={signal('Stuck')} detail={signal('6m')} />,
    );
    expect(output).toContain('<strong>Stuck</strong>');
    expect(output).toContain('<span>6m</span>');
    expect(
      String(<ToolbarText text="Chat" description={signal('Working · 8s')} />),
    ).toContain('Working · 8s');
  });
});
