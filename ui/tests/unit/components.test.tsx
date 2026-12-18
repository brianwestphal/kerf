import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { Check, Circle, Folder, Plus } from 'lucide';
import { describe, expect, it } from 'vitest';

import { FloatingToolbar } from '../../src/components/actions/floating-toolbar/floating-toolbar.js';
import { Toolbar } from '../../src/components/actions/toolbar/toolbar.js';
import {
  ToolbarActionLink,
  ToolbarButton,
  ToolbarControlGroup,
} from '../../src/components/actions/toolbar-control-group/toolbar-control-group.js';
import { ToolbarText } from '../../src/components/actions/toolbar-text/toolbar-text.js';
import {
  List,
  type ListProps,
} from '../../src/components/collections/list/list.js';
import { ListActionRow } from '../../src/components/collections/list-action-row/list-action-row.js';
import {
  ListHeader,
  type ListHeaderProps,
} from '../../src/components/collections/list-header/list-header.js';
import { ListInsetControl } from '../../src/components/collections/list-inset-control/list-inset-control.js';
import { ListInsetText } from '../../src/components/collections/list-inset-text/list-inset-text.js';
import {
  ListItem,
  ListItemLink,
} from '../../src/components/collections/list-item/list-item.js';
import {
  ValueTable,
  ValueTableRow,
} from '../../src/components/data-display/value-table/value-table.js';
import { Badge } from '../../src/components/feedback/badge/badge.js';
import { Chip } from '../../src/components/feedback/chip/chip.js';
import { EmptyState } from '../../src/components/feedback/empty-state/empty-state.js';
import { LoadingSpinner } from '../../src/components/feedback/loading-spinner/loading-spinner.js';
import {
  StateBanner,
  type StateBannerProps,
} from '../../src/components/feedback/state-banner/state-banner.js';
import { SegmentedControl } from '../../src/components/forms/segmented-control/segmented-control.js';
import {
  Select,
  type SelectChoice,
} from '../../src/components/forms/select/select.js';
import { Grid } from '../../src/components/layout/grid/grid.js';
import {
  clampRegionSize,
  ResizableRegion,
  resizeRegionFromPointer,
} from '../../src/components/layout/resizable-region/resizable-region.js';
import { Row } from '../../src/components/layout/row/row.js';
import { Spacer } from '../../src/components/layout/spacer/spacer.js';
import { LucideIcon } from '../../src/components/media/lucide-icon/lucide-icon.js';
import { DisclosureArrow } from '../../src/components/navigation/disclosure-arrow/disclosure-arrow.js';
import { TabBar } from '../../src/components/navigation/tab-bar/tab-bar.js';
import { TabBarItem } from '../../src/components/navigation/tab-bar-item/tab-bar-item.js';
import { ContentItem } from '../../src/components/surfaces/content-item/content-item.js';
import { Disclosure } from '../../src/components/surfaces/disclosure/disclosure.js';
import {
  DialogSurface,
  PopoverDialogSurface,
  PopupSurface,
} from '../../src/components/surfaces/surface-scaffold/surface-scaffold.js';
import { Text } from '../../src/components/typography/text/text.js';
import {
  fillColor,
  flex,
  foregroundColor,
  px,
  rem,
  uiColor,
} from '../../src/shared/styles/css-values.js';

const asHtml = (value: unknown) => String(value);
const icon = LucideIcon({ icon: Circle, name: 'circle' });

describe('production UI primitives', () => {
  it.each(['neutral', 'info', 'pop', 'success', 'warning', 'danger'] as const)(
    'shares the %s semantic tone across metadata, feedback, and content',
    (tone) => {
      const host = document.createElement('div');
      host.innerHTML = [
        Badge({ children: 'Badge', tone }),
        Chip({ children: 'Chip', tone }),
        StateBanner({ title: 'Banner', badge: '3', tone }),
        ContentItem({ children: 'Content', appearance: tone }),
      ]
        .map(String)
        .join('');
      expect(
        [...host.querySelectorAll('[data-tone]')].map((el) =>
          el.getAttribute('data-tone'),
        ),
      ).toEqual([tone, tone, tone, tone]);
      expect(
        host
          .querySelector('[data-component="content-item"]')
          ?.getAttribute('data-appearance'),
      ).toBe(tone);
    },
  );
  it('renders a named delegated remove action and native disabled state for Chip', () => {
    const removable = asHtml(
      Chip({
        children: 'Urgent',
        tone: 'danger',
        appearance: 'outline',
        shape: 'rounded',
        size: 'compact',
        itemId: 'tag-17',
        removeAction: 'remove-tag',
        removeLabel: 'Remove Urgent tag',
        className: 'ticket-tag',
        slot: 'end',
      }),
    );
    expect(removable).toContain('class="kui-chip ticket-tag"');
    expect(removable).toContain('data-component="chip"');
    expect(removable).toContain('data-tone="danger"');
    expect(removable).toContain('data-appearance="outline"');
    expect(removable).toContain('data-shape="rounded"');
    expect(removable).toContain('data-size="compact"');
    expect(removable).toContain('data-item-id="tag-17"');
    expect(removable).toContain('slot="end"');
    expect(removable).toContain('class="kui-chip__label">Urgent</span>');
    expect(removable).toContain('type="button"');
    expect(removable).toContain('data-action="remove-tag"');
    expect(removable).toContain('aria-label="Remove Urgent tag"');
    expect(removable).not.toContain('data-disabled');

    const disabled = asHtml(
      Chip({
        children: 'Locked',
        disabled: true,
        removeAction: 'remove-tag',
        removeLabel: 'Remove Locked tag',
      }),
    );
    expect(disabled).toContain('data-disabled=""');
    expect(disabled).toContain('disabled');
    const plain = asHtml(Chip({ children: 'Backlog' }));
    expect(plain).not.toContain('<button');
  });

  it('gives every Chip root safe data-* identity and protects its own attributes', () => {
    const host = document.createElement('div');
    const identity = {
      'data-key': 'topic-ai',
      'data-tone': 'danger',
      'data-action': 'spoof',
      'data-item-id': 'spoof',
      id: 'spoof',
      onclick: 'spoof()',
    } as never;
    host.innerHTML = [
      Chip({ children: 'Plain', rootAttributes: identity, itemId: 'ai' }),
      Chip({ children: 'Link', href: '/topics/ai', rootAttributes: identity }),
      Chip({
        children: 'Action',
        action: 'open-topic',
        itemId: 'ai',
        rootAttributes: identity,
      }),
      Chip({ children: 'Bare' }),
    ].join('');
    const [plain, link, action, bare] = [
      ...host.querySelectorAll<HTMLElement>('.kui-chip'),
    ];
    for (const chip of [plain, link, action]) {
      expect(chip!.dataset.key).toBe('topic-ai');
      // Chip-owned attributes and non-data attributes never come through.
      expect(chip!.dataset.tone).toBe('neutral');
      expect(chip!.hasAttribute('id')).toBe(false);
      expect(chip!.hasAttribute('onclick')).toBe(false);
      expect(chip!.outerHTML).not.toContain('spoof');
    }
    expect(plain!.tagName).toBe('SPAN');
    expect(plain!.dataset.itemId).toBe('ai');
    expect(link!.tagName).toBe('A');
    expect(action!.tagName).toBe('BUTTON');
    expect(action!.dataset.action).toBe('open-topic');
    expect(bare!.dataset.key).toBeUndefined();
  });

  it('gives Toolbar and List an addressable id only when set', () => {
    const host = document.createElement('div');
    host.innerHTML = [
      Toolbar({ id: 'app-bar', label: 'App' }),
      Toolbar({ id: 'status-bar', label: 'Status', position: 'footer' }),
      List({ id: 'topics', children: <>Topics</> }),
      Toolbar({ label: 'Plain' }),
      List({ children: <>Plain</> }),
    ].join('');
    expect(host.querySelector('#app-bar')!.tagName).toBe('HEADER');
    expect(host.querySelector('#status-bar')!.tagName).toBe('FOOTER');
    expect(host.querySelector('#topics')!.classList.contains('kui-list')).toBe(
      true,
    );
    expect(host.querySelectorAll('[id]')).toHaveLength(3);
  });

  it('configures Badge semantics and presentation without consumer CSS', () => {
    const badge = asHtml(
      Badge({
        children: '12',
        label: '12 unread items',
        tone: 'info',
        appearance: 'solid',
        shape: 'rounded',
        size: 'compact',
        className: 'metadata',
      }),
    );
    expect(badge).toContain('class="kui-badge metadata"');
    expect(badge).toContain('data-component="badge"');
    expect(badge).toContain('data-tone="info"');
    expect(badge).toContain('data-appearance="solid"');
    expect(badge).toContain('data-shape="rounded"');
    expect(badge).toContain('data-size="compact"');
    expect(badge).toContain(
      'role="img" aria-label="12 unread items">12</span>',
    );
    const identified = asHtml(
      Badge({
        children: '82%',
        icon: <svg />,
        title: 'Confidence of the latest run',
        rootAttributes: {
          'data-band': 'high',
          'data-tone': 'danger',
        } as unknown as Record<`data-${string}`, string>,
      }),
    );
    expect(identified).toContain('data-band="high"');
    expect(identified).toContain('data-tone="neutral"');
    expect(identified).not.toContain('data-tone="danger"');
    expect(identified).toContain(
      'data-has-icon="true" title="Confidence of the latest run"><span class="kui-badge__icon" aria-hidden="true"><svg></svg></span>82%</span>',
    );
    expect(identified).not.toContain('role=');
    expect(asHtml(Badge({ children: '1', label: '  ' }))).not.toContain(
      'aria-label',
    );
    expect(
      asHtml(
        Badge({
          size: 'dot',
          ariaHidden: true,
          title: 'New',
          rootAttributes: { 'data-kind': 'new' },
        }),
      ),
    ).toContain('data-kind="new"');
    const duplicate = asHtml(
      Badge({ children: 2, label: 'ignored', ariaHidden: true }),
    );
    expect(duplicate).toContain('aria-hidden="true">2</span>');
    expect(duplicate).not.toContain('aria-label');
  });

  it('truncates a Badge to maxWidth and keeps its full text as the title', () => {
    const truncated = asHtml(
      Badge({ maxWidth: px(120), children: 'customer-escalation' }),
    );
    expect(truncated).toContain('data-truncate="true"');
    expect(truncated).toContain('style="--_kui-badge-max-width:120px"');
    expect(truncated).toContain('title="customer-escalation"');
    expect(truncated).toContain(
      '<span class="kui-badge__label">customer-escalation</span>',
    );
    expect(
      asHtml(Badge({ maxWidth: px(80), title: 'Tag: 42', children: 42 })),
    ).toContain('title="Tag: 42"');
    expect(asHtml(Badge({ maxWidth: px(80), children: 42 }))).toContain(
      'title="42"',
    );
    const rich = asHtml(Badge({ maxWidth: px(80), children: <b>Rich</b> }));
    expect(rich).not.toContain('title=');
    const plain = asHtml(Badge({ children: 'Short' }));
    expect(plain).not.toContain('data-truncate');
    expect(plain).not.toContain('title=');
    expect(plain).not.toContain('kui-badge__label');
  });

  it('combines a solid Badge palette with truncation and its full-text title', () => {
    const props = {
      children: 'Needs attention',
      maxWidth: px(80),
      palette: {
        fill: fillColor('#ffcc00'),
        foreground: foregroundColor('#1a1a1a'),
      },
    };
    const solid = asHtml(Badge({ ...props, appearance: 'solid' }));
    expect(solid).toContain(
      'style="--_kui-badge-max-width:80px;--_kui-badge-fill-solid:#ffcc00;--_kui-badge-on-solid:#1a1a1a"',
    );
    expect(solid).toContain('title="Needs attention"');
    expect(asHtml(Badge(props))).toContain(
      'style="--_kui-badge-max-width:80px"',
    );
  });

  it('renders a text-free Badge dot as a labeled image or a decorative mark', () => {
    const labeled = asHtml(
      Badge({ size: 'dot', tone: 'danger', label: ' New activity ' }),
    );
    expect(labeled).toContain('data-size="dot"');
    expect(labeled).toContain('data-tone="danger"');
    // A dot is always a solid fill and has no shape or text box.
    expect(labeled).toContain('data-appearance="solid"');
    expect(labeled).not.toContain('data-shape');
    expect(labeled).toContain('role="img" aria-label="New activity"');
    expect(labeled).toMatch(/aria-label="New activity"><\/span>$/);

    const decorative = asHtml(
      Badge({ size: 'dot', ariaHidden: true, className: 'mark', slot: 's' }),
    );
    expect(decorative).toContain('class="kui-badge mark"');
    expect(decorative).toContain('data-tone="neutral"');
    expect(decorative).toContain('aria-hidden="true"');
    expect(decorative).toContain('slot="s"');
    expect(decorative).not.toContain('role=');
    expect(decorative).not.toContain('aria-label');

    // Untyped callers: a blank label cannot name the dot, so it is decorative,
    // and stray children never render inside a dot.
    const untyped = asHtml(
      Badge({ size: 'dot', label: '  ', children: 'x' } as never),
    );
    expect(untyped).toContain('aria-hidden="true"></span>');
    expect(untyped).not.toContain('role=');
    const hiddenWins = asHtml(
      Badge({ size: 'dot', label: 'New', ariaHidden: true } as never),
    );
    expect(hiddenWins).toContain('aria-hidden="true"');
    expect(hiddenWins).not.toContain('aria-label');
  });

  it('renders a native dialog with its header, body, footer, and name', () => {
    const host = document.createElement('div');
    host.innerHTML = asHtml(
      DialogSurface({
        id: 'edit',
        label: 'Edit Workspace',
        headerActions: <button type="button">Help</button>,
        footer: <button type="button">Save</button>,
        lightDismiss: true,
        closeLabel: 'Dismiss',
        children: <>Body</>,
      }),
    );
    const dialog = host.querySelector('dialog')!;
    expect(dialog.id).toBe('edit');
    expect(dialog.className).toBe('kui-dialog-surface');
    expect(dialog.getAttribute('aria-label')).toBe('Edit Workspace');
    expect(dialog.hasAttribute('data-light-dismiss')).toBe(true);
    expect(dialog.hasAttribute('open')).toBe(false);
    const title = dialog.querySelector('h2.kui-dialog-surface__title')!;
    expect(title.textContent).toBe('Edit Workspace');
    const actions = dialog.querySelector(
      '.kui-dialog-surface__header-actions',
    )!;
    expect([...actions.children].map((child) => child.textContent)).toEqual([
      'Help',
      '',
    ]);
    const close = actions.querySelector('.kui-dialog-surface__close')!;
    expect(close.getAttribute('aria-label')).toBe('Dismiss');
    expect(close.hasAttribute('data-dialog-close')).toBe(true);
    expect(close.querySelector('[data-lucide="x"]')).not.toBe(null);
    expect(dialog.querySelector('.kui-dialog-surface__body')!.textContent).toBe(
      'Body',
    );
    expect(
      dialog.querySelector('footer.kui-dialog-surface__footer')!.textContent,
    ).toBe('Save');
    expect(dialog.querySelector('.kui-dialog-surface__sheet-handle')).toBe(
      null,
    );
    // kerfjs/overlay hosts anchored surfaces in the modal dialog here.
    expect(
      dialog.querySelector(
        ':scope > [data-kerf-overlay-host][data-morph-skip]',
      ),
    ).not.toBe(null);

    // A heading replaces the title text; labelledBy names the dialog; with
    // no footer none renders, and withoutHeader drops the whole header.
    host.innerHTML = asHtml(
      DialogSurface({
        labelledBy: 'thread-title',
        heading: <span id="thread-title">Thread</span>,
        children: <>Body</>,
      }),
    );
    const named = host.querySelector('dialog')!;
    expect(named.getAttribute('aria-labelledby')).toBe('thread-title');
    expect(named.hasAttribute('aria-label')).toBe(false);
    expect(
      named.querySelector('div.kui-dialog-surface__title > #thread-title'),
    ).not.toBe(null);
    expect(named.querySelector('.kui-dialog-surface__footer')).toBe(null);
    expect(
      named
        .querySelector('.kui-dialog-surface__close')!
        .getAttribute('aria-label'),
    ).toBe('Close');
    host.innerHTML = asHtml(
      DialogSurface({
        label: 'Bare',
        withoutHeader: true,
        children: <>Body</>,
      }),
    );
    expect(host.querySelector('.kui-dialog-surface__header')).toBe(null);

    // describedBy describes the dialog from the heading's description (or
    // app-owned copy); without it no aria-describedby renders, and a
    // rootAttributes spoof never sets one.
    expect(dialog.hasAttribute('aria-describedby')).toBe(false);
    expect(named.hasAttribute('aria-describedby')).toBe(false);
    host.innerHTML = asHtml(
      DialogSurface({
        labelledBy: 'close-title',
        describedBy: 'close-summary',
        heading: (
          <ToolbarText
            text="Close Ticket"
            id="close-title"
            description="3 open tasks remain."
            descriptionId="close-summary"
          />
        ),
        rootAttributes: {
          'aria-describedby': 'spoofed',
          'data-key': 'close',
        } as never,
        children: <>Body</>,
      }),
    );
    const described = host.querySelector('dialog')!;
    expect(described.getAttribute('aria-describedby')).toBe('close-summary');
    expect(described.dataset.key).toBe('close');
    expect(described.querySelector('#close-summary')!.textContent).toBe(
      '3 open tasks remain.',
    );
    expect(described.outerHTML).not.toContain('spoofed');

    // alert marks a destructive confirmation as an alert dialog, described by
    // its message; a plain dialog keeps the native dialog role, and a
    // rootAttributes spoof never sets a role.
    expect(dialog.hasAttribute('role')).toBe(false);
    expect(described.hasAttribute('role')).toBe(false);
    host.innerHTML = asHtml(
      DialogSurface({
        label: 'Delete Topic',
        alert: true,
        describedBy: 'delete-message',
        rootAttributes: { role: 'dialog' } as never,
        children: <p id="delete-message">Delete this topic?</p>,
      }),
    );
    const alertDialog = host.querySelector('dialog')!;
    expect(alertDialog.getAttribute('role')).toBe('alertdialog');
    expect(alertDialog.getAttribute('aria-describedby')).toBe('delete-message');

    // Only a resizable bottom sheet renders the grabber.
    host.innerHTML = asHtml(
      DialogSurface({
        label: 'Compose',
        presentation: 'bottom-sheet',
        resizable: true,
        children: <>Body</>,
      }),
    );
    const handle = host.querySelector('.kui-dialog-surface__sheet-handle')!;
    expect(handle.getAttribute('role')).toBe('separator');
    expect(handle.getAttribute('aria-label')).toBe('Resize sheet');
    expect(handle.getAttribute('tabindex')).toBe('0');
    host.innerHTML = asHtml(
      DialogSurface({ label: 'Edit', resizable: true, children: <>Body</> }),
    );
    expect(host.querySelector('.kui-dialog-surface__sheet-handle')).toBe(null);
  });

  it('serializes a definite modal height and a filling body layout', () => {
    const plain = asHtml(DialogSurface({ label: 'Edit', children: <>Body</> }));
    expect(plain).not.toContain('data-height');
    expect(plain).not.toContain('data-body-layout');
    const viewport = asHtml(
      DialogSurface({
        label: 'Edit',
        children: <>Body</>,
        height: 'viewport',
        bodyLayout: 'fill',
      }),
    );
    expect(viewport).toContain('data-height=""');
    expect(viewport).toContain('data-body-layout="fill"');
    expect(viewport).not.toContain('--_kui-dialog-surface-height');
    const fixed = asHtml(
      DialogSurface({
        label: 'Edit',
        children: <>Body</>,
        height: px(640),
      }),
    );
    expect(fixed).toContain('--_kui-dialog-surface-height:640px');
  });

  it('serializes a floating header and keeps its attribute protected', () => {
    const plain = asHtml(DialogSurface({ label: 'Chat', children: <>Body</> }));
    expect(plain).not.toContain('data-header-presentation');
    const docked = asHtml(
      DialogSurface({
        label: 'Chat',
        children: <>Body</>,
        headerPresentation: 'docked',
      }),
    );
    expect(docked).not.toContain('data-header-presentation');
    const floating = asHtml(
      DialogSurface({
        label: 'Chat',
        children: <>Body</>,
        headerPresentation: 'floating',
        footerPresentation: 'floating',
        rootAttributes: {
          'data-header-presentation': 'docked',
        } as Record<`data-${string}`, string>,
      }),
    );
    expect(floating).toContain('data-header-presentation="floating"');
    expect(floating).not.toContain('data-header-presentation="docked"');
    expect(floating).toContain('data-footer-presentation="floating"');
  });

  it('serializes a floating footer, its offset and a fill-last body layout', () => {
    const plain = asHtml(DialogSurface({ label: 'Chat', children: <>Body</> }));
    expect(plain).not.toContain('data-footer-presentation');
    expect(plain).not.toContain('footer-offset');
    const docked = asHtml(
      DialogSurface({
        label: 'Chat',
        children: <>Body</>,
        footerPresentation: 'docked',
      }),
    );
    expect(docked).not.toContain('data-footer-presentation');
    const chat = asHtml(
      DialogSurface({
        label: 'Chat',
        children: <>Body</>,
        footerPresentation: 'floating',
        footerOffset: px(8),
        bodyLayout: 'fill-last',
        rootAttributes: {
          'data-footer-presentation': 'docked',
        } as Record<`data-${string}`, string>,
      }),
    );
    expect(chat).toContain('data-footer-presentation="floating"');
    expect(chat).not.toContain('data-footer-presentation="docked"');
    expect(chat).toContain('data-body-layout="fill-last"');
    expect(chat).toContain('style="--_kui-dialog-surface-footer-offset:8px"');
    expect(
      asHtml(
        PopoverDialogSurface({
          label: 'Chat',
          bodyLayout: 'fill-last',
          children: <p>Body</p>,
        }),
      ),
    ).toContain('data-body-layout="fill-last"');
  });

  it('renders a non-modal popover dialog surface, overlay or embedded', () => {
    const overlay = asHtml(
      PopoverDialogSurface({
        id: 'repo-status',
        label: 'Repository Status',
        height: px(640),
        preferredWidth: px(1024),
        viewportGutter: px(8),
        bodyLayout: 'fill',
        rootAttributes: {
          'data-view': 'changes',
          'data-presentation': 'spoofed',
        } as Record<`data-${string}`, string>,
        children: <p>Body</p>,
      }),
    );
    expect(overlay).toContain('<section');
    expect(overlay).toContain('id="repo-status"');
    expect(overlay).toContain('popover="auto"');
    expect(overlay).toContain('role="dialog"');
    expect(overlay).toContain('aria-label="Repository Status"');
    expect(overlay).toContain('data-presentation="overlay"');
    expect(overlay).not.toContain('spoofed');
    expect(overlay).toContain('data-view="changes"');
    expect(overlay).toContain('data-size="medium"');
    expect(overlay).toContain('data-body-layout="fill"');
    expect(overlay).toContain(
      'style="--_kui-popover-dialog-surface-preferred-width:1024px;--_kui-popover-dialog-surface-gutter:8px;--_kui-popover-dialog-surface-height:640px"',
    );
    const embedded = asHtml(
      PopoverDialogSurface({
        labelledBy: 'status-title',
        presentation: 'embedded',
        size: 'large',
        maxHeight: 'viewport',
        children: <p>Body</p>,
      }),
    );
    expect(embedded).not.toContain('popover=');
    expect(embedded).toContain('aria-labelledby="status-title"');
    expect(overlay).not.toContain('aria-describedby');
    expect(embedded).not.toContain('aria-describedby');
    const described = asHtml(
      PopoverDialogSurface({
        labelledBy: 'status-title',
        describedBy: 'status-description',
        children: <p>Body</p>,
      }),
    );
    expect(described).toContain('role="dialog"');
    expect(described).toContain('aria-describedby="status-description"');
    expect(embedded).toContain('data-presentation="embedded"');
    expect(embedded).toContain('data-max-height=""');
    expect(embedded).not.toContain('style=');
    expect(
      asHtml(
        PopoverDialogSurface({
          label: 'Cap',
          maxHeight: px(300),
          children: <p>Body</p>,
        }),
      ),
    ).toContain('--_kui-popover-dialog-surface-max-height:300px');
  });

  it('closes manually and docks to a named anchor only as an overlay (KF-T1V86Q)', () => {
    const request = asHtml(
      PopoverDialogSurface({
        id: 'request',
        label: 'Allow File Access',
        dismiss: 'manual',
        anchorName: '--app-main',
        children: <p>Body</p>,
      }),
    );
    expect(request).toContain('popover="manual"');
    expect(request).toContain('data-anchored=""');
    expect(request).toContain('style="position-anchor:--app-main"');
    // The defaults: light dismiss, centered, no anchor.
    const plain = asHtml(
      PopoverDialogSurface({ label: 'Status', children: <p>Body</p> }),
    );
    expect(plain).toContain('popover="auto"');
    expect(plain).not.toContain('data-anchored');
    expect(plain).not.toContain('position-anchor');
    // Embedded sits in flow: no popover, no docking, whatever was asked.
    const embedded = asHtml(
      PopoverDialogSurface({
        label: 'Request',
        presentation: 'embedded',
        dismiss: 'manual',
        anchorName: '--app-main',
        children: <p>Body</p>,
      }),
    );
    expect(embedded).not.toContain('popover=');
    expect(embedded).not.toContain('data-anchored');
    expect(embedded).not.toContain('position-anchor');
    // The anchored marker is the component's own.
    expect(
      asHtml(
        PopoverDialogSurface({
          label: 'Status',
          rootAttributes: { 'data-anchored': 'spoofed' },
          children: <p>Body</p>,
        }),
      ),
    ).not.toContain('data-anchored');
    for (const bad of ['app-main', '--', '--a;color:red'])
      expect(() =>
        PopoverDialogSurface({
          label: 'Bad',
          anchorName: bad as `--${string}`,
          children: <p>Body</p>,
        }),
      ).toThrow(/dashed-ident/);
  });

  it('serializes optional modal bounds without changing omitted defaults', () => {
    const defaults = asHtml(
      DialogSurface({ label: 'Edit', children: <>Body</> }),
    );
    expect(defaults).not.toContain('data-viewport-gutter');
    expect(defaults).not.toContain('data-max-height');
    expect(defaults).not.toContain('data-preferred-width');
    // The root carries no geometry style.
    expect(defaults).toMatch(/^<dialog (?![^>]*style=)[^>]*>/);
    const viewport = asHtml(
      DialogSurface({
        label: 'Edit',
        children: <>Body</>,
        viewportGutter: px(8),
        maxHeight: 'viewport',
      }),
    );
    expect(viewport).toContain('data-viewport-gutter=""');
    expect(viewport).toContain('data-max-height=""');
    expect(viewport).toContain('--_kui-dialog-surface-gutter:8px');
    expect(viewport).not.toContain('--_kui-dialog-surface-max-height:');
    const capped = asHtml(
      DialogSurface({
        label: 'Edit',
        children: <>Body</>,
        maxHeight: px(360),
      }),
    );
    expect(capped).toContain('--_kui-dialog-surface-max-height:360px');
    expect(capped).not.toContain('data-viewport-gutter');
    const both = asHtml(
      DialogSurface({
        label: 'Edit',
        children: <>Body</>,
        viewportGutter: px(0),
        maxHeight: px(2000),
      }),
    );
    expect(both).toContain(
      '--_kui-dialog-surface-gutter:0px;--_kui-dialog-surface-max-height:2000px',
    );
    const preferred = asHtml(
      DialogSurface({
        label: 'Edit',
        children: <>Body</>,
        size: 'large',
        preferredWidth: px(832),
        viewportGutter: px(8),
      }),
    );
    expect(preferred).toContain('data-size="large"');
    expect(preferred).toContain('data-preferred-width=""');
    expect(preferred).toContain(
      '--_kui-dialog-surface-preferred-width:832px;--_kui-dialog-surface-gutter:8px',
    );
  });

  it('configures dialog and popup surface geometry without changing native behavior', () => {
    const dialog = asHtml(
      DialogSurface({
        size: 'large',
        presentation: 'side-sheet',
        bodyInset: 'none',
        footerInset: 'compact',
        className: 'editor',
        label: 'Edit',
        children: <>Body</>,
      }),
    );
    expect(dialog).toContain(
      'class="kui-dialog-surface editor" aria-label="Edit" tabindex="-1" data-component="dialog-surface" data-size="large" data-presentation="side-sheet" data-body-inset="none" data-footer-inset="default"',
    );
    expect(dialog).toContain(
      '<div class="kui-dialog-surface__body">Body</div>',
    );
    const sheet = asHtml(
      DialogSurface({
        presentation: 'bottom-sheet',
        height: px(360),
        minHeight: px(200),
        resizable: true,
        enterMotion: 'standard',
        exitMotion: 'standard',
        rootAttributes: { 'data-resizable': undefined, 'data-key': 'sheet' },
        label: 'Compose',
        children: <>Body</>,
      }),
    );
    expect(sheet).toContain('data-key="sheet"');
    expect(sheet).toContain('data-presentation="bottom-sheet"');
    expect(sheet).toContain(
      'data-height="" data-min-height="" data-resizable="" data-enter-motion="standard" data-exit-motion="standard"',
    );
    expect(sheet).toContain(
      '--_kui-dialog-surface-height:360px;--_kui-dialog-surface-min-height:200px',
    );
    // Slide is the default motion; a fixed sheet renders no resize marker.
    const fixedSheet = asHtml(
      DialogSurface({
        presentation: 'bottom-sheet',
        label: 'Compose',
        children: <>Body</>,
      }),
    );
    expect(fixedSheet).not.toContain('data-resizable');
    expect(fixedSheet).not.toContain('motion');
    expect(fixedSheet).not.toContain('data-min-height');
    const listBody = asHtml(
      DialogSurface({
        bodyInset: 'none',
        label: 'Edit',
        children: (
          <List>
            <ListInsetText>Aligned dialog copy</ListInsetText>
          </List>
        ),
      }),
    );
    expect(listBody).toContain('data-body-inset="none"');
    expect(listBody).toContain('data-component="list"');
    expect(listBody).toContain(
      'class="kui-list-inset-text" data-component="list-inset-text" data-sides="trbl">Aligned dialog copy</div>',
    );
    const popup = asHtml(
      PopupSurface({
        inset: 'list-zero',
        children: <wa-dropdown aria-label="Views" />,
      }),
    );
    expect(popup).toContain('data-component="popup-surface" data-inset="none"');
    expect(popup).toContain('<wa-dropdown aria-label="Views"></wa-dropdown>');
  });
  it('renders decorative and meaningfully labeled Lucide-compatible icons', () => {
    expect(asHtml(icon)).toContain('data-lucide="circle" aria-hidden="true"');
    const labeled = asHtml(
      LucideIcon({
        icon: Circle,
        name: 'status',
        className: 'status-icon',
        label: 'Ready',
      }),
    );
    expect(labeled).toContain(
      'class="status-icon" data-lucide="status" role="img" aria-label="Ready"',
    );
    expect(labeled).not.toContain('aria-hidden');
  });

  it('renders a rotating disclosure arrow with configurable state directions and icon', () => {
    const closed = asHtml(DisclosureArrow({ open: false }));
    expect(closed).toContain(
      'data-component="disclosure-arrow" data-open="false" data-direction="right" aria-hidden="true"',
    );
    expect(closed).toContain('style="--_kui-disclosure-arrow-rotation:0deg"');
    expect(closed).toContain('data-lucide="chevron-right"');

    const open = asHtml(
      DisclosureArrow({
        open: true,
        openDirection: 'left',
        closedDirection: 'up',
        icon: <span>Custom</span>,
        className: 'custom-arrow',
      }),
    );
    expect(open).toContain('class="kui-disclosure-arrow custom-arrow"');
    expect(open).toContain('style="--_kui-disclosure-arrow-rotation:180deg"');
    expect(open).toContain('data-open="true" data-direction="left"');
    expect(open).toContain('<span>Custom</span>');

    const clockwise = asHtml(
      DisclosureArrow({
        open: true,
        openDirection: 'up',
        closedDirection: 'left',
      }),
    );
    expect(clockwise).toContain(
      'style="--_kui-disclosure-arrow-rotation:270deg"',
    );

    const counterclockwise = asHtml(
      DisclosureArrow({
        open: true,
        openDirection: 'up',
        closedDirection: 'right',
      }),
    );
    expect(counterclockwise).toContain(
      'style="--_kui-disclosure-arrow-rotation:-90deg"',
    );

    const counterclockwiseTie = asHtml(
      DisclosureArrow({
        open: true,
        openDirection: 'left',
        closedDirection: 'right',
      }),
    );
    expect(counterclockwiseTie).toContain(
      'style="--_kui-disclosure-arrow-rotation:-180deg"',
    );

    const wrappedClockwise = asHtml(
      DisclosureArrow({
        open: true,
        openDirection: 'right',
        closedDirection: 'up',
      }),
    );
    expect(wrappedClockwise).toContain(
      'style="--_kui-disclosure-arrow-rotation:360deg"',
    );
  });

  it('composes toolbar slots, groups, and text variants', () => {
    const group = ToolbarControlGroup({
      children: [icon],
      label: 'View',
      expanded: true,
      single: true,
      appearance: 'borderless',
      tone: 'dark',
      buttonAppearance: 'push',
      size: 'compact',
      density: 'tight',
      content: 'mixed',
      focusRing: 'outline',
      selectedChrome: 'outline',
      selectedTone: 'pop',
      nestedDropdown: true,
      menuInset: 'compact',
      overflow: 'scroll',
      visibility: 'compact-only',
      scrim: true,
      avatarImage: '/profile.svg',
      className: 'extra',
    });
    const html = asHtml(
      Toolbar({
        leading: ToolbarText({ text: 'Library', size: 'large' }),
        center: ToolbarText({ text: 'Center' }),
        trailing: group,
        label: 'Tools',
        dividerSides: 'tr',
        centerAlign: 'stretch',
        responsive: 'center-priority',
        responsiveAt: 'compact',
        className: 'wide',
      }),
    );
    expect(html).toContain('class="kui-toolbar wide"');
    expect(html).toContain(
      'divider-sides="tr" data-has-center="true" data-center-align="stretch" data-responsive="center-priority" data-responsive-at="compact" aria-label="Tools"',
    );
    expect(html).not.toContain('data-safe-area');
    const balanced = asHtml(
      Toolbar({
        center: ToolbarText({ text: 'TICKET-123' }),
        trailing: group,
        centerAlign: 'balanced',
      }),
    );
    expect(balanced).toContain(
      'data-has-center="true" data-center-align="balanced"',
    );
    expect(balanced).toContain('class="kui-toolbar__leading"');
    expect(
      readFileSync(
        resolve(
          import.meta.dirname,
          '../../src/components/actions/toolbar/toolbar.css',
        ),
        'utf8',
      ),
    ).toMatch(
      /\.kui-toolbar\[data-center-align="balanced"\]\[data-has-center="true"\] \{\s*grid-template-columns: minmax\(0, 1fr\) auto minmax\(0, 1fr\)/,
    );
    // An app bar claims only the screen edges it lists.
    const appBar = asHtml(
      Toolbar({
        label: 'App bar',
        safeAreaEdges: ['block-start', 'inline-start', 'inline-end'],
      }),
    );
    expect(appBar).toContain(
      'data-safe-area-block-start="true" data-safe-area-inline-start="true" data-safe-area-inline-end="true" aria-label="App bar"',
    );
    expect(appBar).not.toContain('data-safe-area-block-end');
    expect(
      asHtml(Toolbar({ label: 'Bottom bar', safeAreaEdges: ['block-end'] })),
    ).toContain('data-safe-area-block-end="true" aria-label="Bottom bar"');
    expect(asHtml(Toolbar({ safeAreaEdges: [] }))).not.toContain(
      'data-safe-area',
    );
    expect(asHtml(group)).toContain(
      'role="group" aria-label="View" data-appearance="borderless" data-tone="dark" data-button-appearance="push" data-expanded="true" data-single="true"',
    );
    expect(asHtml(group)).toContain(
      'data-size="compact" data-density="compact" data-content="mixed" data-focus-ring="outline" data-selected-chrome="outline" data-selected-tone="pop" data-nested-dropdown="true" data-menu-inset="compact" data-overflow="scroll" data-visibility="compact-only" data-sizing="content" data-placement="start" data-scrim="true"',
    );
    const legacyGroup = asHtml(
      ToolbarControlGroup({
        children: icon,
        density: 'comfortable',
        menuInset: 'standard',
      }),
    );
    expect(legacyGroup).toContain('data-density="default"');
    expect(legacyGroup).toContain('data-menu-inset="default"');
    expect(
      asHtml(ToolbarControlGroup({ children: icon, menuInset: 'list-zero' })),
    ).toContain('data-menu-inset="none"');
    expect(
      asHtml(ToolbarControlGroup({ children: icon, overflow: 'wrap' })),
    ).toContain('data-overflow="wrap"');
    expect(
      asHtml(ToolbarControlGroup({ children: icon, selectedChrome: 'none' })),
    ).toContain('data-selected-chrome="none"');
    expect(asHtml(group)).toContain(
      'style="--kui-toolbar-avatar-image:url(&quot;/profile.svg&quot;)"',
    );
    expect(
      asHtml(
        Toolbar({
          leading: ToolbarText({
            text: 'Small',
            size: 'small',
            className: 'mono',
          }),
        }),
      ),
    ).toContain(
      'data-has-center="false" data-center-align="center" data-responsive="none" data-responsive-at="narrow"',
    );
    // A lone zone spans every track, so an absent zone's track and its column
    // gap never narrow it.
    expect(
      readFileSync(
        resolve(
          import.meta.dirname,
          '../../src/components/actions/toolbar/toolbar.css',
        ),
        'utf8',
      ),
    ).toMatch(
      /\.kui-toolbar\[data-has-center="false"\]:has\(> \.kui-toolbar__trailing:empty\)\s*> \.kui-toolbar__leading,[\s\S]*?> \.kui-toolbar__center,\s*\.kui-toolbar\[data-has-center="false"\]:has\(> \.kui-toolbar__leading:empty\)\s*> \.kui-toolbar__trailing \{\s*grid-column: 1 \/ -1;/,
    );
    expect(asHtml(ToolbarText({ text: 'Default' }))).toContain(
      'data-size="default"',
    );
    expect(asHtml(ToolbarControlGroup({ children: icon }))).not.toContain(
      'role="group"',
    );
    // Corner shape defaults to pill; `rounded` is opt-in.
    expect(asHtml(ToolbarControlGroup({ children: icon }))).toContain(
      'data-shape="pill"',
    );
    expect(
      asHtml(ToolbarControlGroup({ children: icon, shape: 'rounded' })),
    ).toContain('data-shape="rounded"');
    const growGroup = asHtml(
      ToolbarControlGroup({
        children: icon,
        content: 'search',
        expanded: true,
        sizing: 'grow',
        growBasis: '19rem',
        visibility: 'hide-collapsed-tiny',
      }),
    );
    expect(growGroup).toContain('data-sizing="grow"');
    expect(growGroup).toContain('data-visibility="hide-collapsed-tiny"');
    expect(growGroup).toContain('style="--kui-toolbar-group-grow-basis:19rem"');
    expect(
      asHtml(ToolbarControlGroup({ children: icon, sizing: 'fill' })),
    ).toContain('data-sizing="fill"');
    expect(
      asHtml(ToolbarControlGroup({ children: icon, placement: 'end' })),
    ).toContain('data-placement="end"');
    expect(
      asHtml(
        ToolbarControlGroup({
          children: icon,
          visibility: 'yield-to-expanded-sibling',
        }),
      ),
    ).toContain('data-visibility="yield-to-expanded-sibling"');
    const link = asHtml(
      ToolbarActionLink({
        href: '/guide',
        label: 'Guide',
        detail: 'docs/guide.md',
        icon,
        external: true,
      }),
    );
    expect(link).toContain(
      'data-component="toolbar-action-link" href="/guide" target="_blank" rel="noopener noreferrer" aria-label="Guide, docs/guide.md (opens in new tab)"',
    );
    expect(link).toContain('<span>Guide</span>');
    expect(link).toContain('<code aria-hidden="true">docs/guide.md</code>');
    const internalLink = asHtml(
      ToolbarActionLink({ href: '/workspace', label: 'Workspace' }),
    );
    expect(internalLink).toContain(
      'class="kui-toolbar-action-link" data-component="toolbar-action-link" href="/workspace" aria-label="Workspace"',
    );
    expect(internalLink).not.toContain('target=');
    expect(internalLink).not.toContain('<code');
  });

  it('renders a ToolbarButton as the native button a group styles (KF-5ZEYKP)', () => {
    const icon = LucideIcon({ icon: Check, name: 'check' });
    const glyph = asHtml(icon);
    const iconOnly = asHtml(
      ToolbarButton({
        icon,
        ariaLabel: 'Favorite View',
        action: 'log-favorite',
        pressed: true,
        title: 'Keep this view',
        rootAttributes: { 'data-row': '3', 'data-action': 'forged' },
      }),
    );
    expect(iconOnly).toBe(
      '<button data-row="3" type="button" class="kui-toolbar-button" data-component="toolbar-button" data-action="log-favorite" aria-label="Favorite View" aria-pressed="true" title="Keep this view">' +
        glyph +
        '</button>',
    );
    const labeled = asHtml(
      ToolbarButton({
        icon,
        children: 'Favorite',
        pressed: false,
        disabled: true,
        selectedChrome: 'none',
        className: 'app-favorite',
      }),
    );
    expect(labeled).toBe(
      '<button type="button" class="kui-toolbar-button app-favorite" data-component="toolbar-button" data-selected-chrome="none" aria-pressed="false" disabled>' +
        glyph +
        'Favorite</button>',
    );
    // KF-PAMQNM: a native popover invoker, and the popup it opens.
    expect(
      asHtml(
        ToolbarButton({
          children: 'Status',
          popoverTarget: 'status-popover',
          popoverTargetAction: 'show',
          ariaHasPopup: 'dialog',
        }),
      ),
    ).toBe(
      '<button type="button" class="kui-toolbar-button" data-component="toolbar-button" aria-haspopup="dialog" popoverTarget="status-popover" popoverTargetAction="show">Status</button>',
    );
    // KF-CFWFAE: an avatar group's button is named by ariaLabel alone.
    expect(asHtml(ToolbarButton({ ariaLabel: 'Open Profile' }))).toBe(
      '<button type="button" class="kui-toolbar-button" data-component="toolbar-button" aria-label="Open Profile"></button>',
    );
    // Inside a group it is the group's `> button`.
    expect(
      asHtml(
        ToolbarControlGroup({
          label: 'View',
          children: ToolbarButton({ children: 'Open' }),
        }),
      ),
    ).toContain('<button type="button" class="kui-toolbar-button"');
  });

  it('pins a decorative corner badge on a ToolbarButton, hidden at 0 and capped at badgeMax (KF-HDQTVV)', () => {
    const icon = LucideIcon({ icon: Check, name: 'check' });
    const badgeOf = (props: Parameters<typeof ToolbarButton>[0]) => {
      const host = document.createElement('div');
      host.innerHTML = asHtml(ToolbarButton(props));
      return host.querySelector<HTMLElement>('button > .kui-badge');
    };
    const two = badgeOf({ icon, ariaLabel: 'Workers, 2 live', badge: 2 });
    expect(two?.textContent).toBe('2');
    expect(two?.dataset).toMatchObject({
      tone: 'danger',
      appearance: 'solid',
      size: 'compact',
      placement: 'corner',
    });
    expect(two?.getAttribute('aria-hidden')).toBe('true');
    // The badge stays out of the caller's accessible name.
    expect(
      asHtml(ToolbarButton({ icon, ariaLabel: 'Workers, 2 live', badge: 2 })),
    ).toContain('aria-label="Workers, 2 live"');
    expect(
      badgeOf({ icon, ariaLabel: 'Workers', badge: 2, badgeTone: 'info' })
        ?.dataset.tone,
    ).toBe('info');
    // 0 (or less) and empty text render no badge at all.
    expect(badgeOf({ icon, ariaLabel: 'Inbox', badge: 0 })).toBeNull();
    expect(badgeOf({ icon, ariaLabel: 'Inbox', badge: -3 })).toBeNull();
    expect(badgeOf({ icon, ariaLabel: 'Inbox', badge: '' })).toBeNull();
    expect(badgeOf({ icon, ariaLabel: 'Inbox' })).toBeNull();
    // A count past badgeMax (default 99) collapses to "{max}+".
    expect(badgeOf({ icon, ariaLabel: 'Alerts', badge: 99 })?.textContent).toBe(
      '99',
    );
    expect(
      badgeOf({ icon, ariaLabel: 'Alerts', badge: 128 })?.textContent,
    ).toBe('99+');
    expect(
      badgeOf({ icon, ariaLabel: 'Alerts', badge: 12, badgeMax: 9 })
        ?.textContent,
    ).toBe('9+');
    // Short text is shown as given, whatever its length.
    expect(
      badgeOf({ icon, ariaLabel: 'Release', badge: 'New', badgeMax: 1 })
        ?.textContent,
    ).toBe('New');
    // `true` is a decorative dot.
    const dot = badgeOf({
      icon,
      ariaLabel: 'Downloads, new',
      badge: true,
      badgeTone: 'warning',
    });
    expect(dot?.dataset).toMatchObject({
      size: 'dot',
      tone: 'warning',
      placement: 'corner',
    });
    expect(dot?.getAttribute('aria-hidden')).toBe('true');
    expect(dot?.textContent).toBe('');
  });

  it('never clips toolbar actions under any responsive policy', () => {
    expect(
      asHtml(
        Toolbar({
          leading: ToolbarText({ text: 'Tickets' }),
          trailing: ToolbarText({ text: 'Search' }),
          responsive: 'trailing-priority',
          responsiveAt: 'compact',
        }),
      ),
    ).toContain(
      'data-responsive="trailing-priority" data-responsive-at="compact"',
    );
    expect(
      asHtml(
        Toolbar({
          leading: ToolbarText({ text: 'Release plan', size: 'xlarge' }),
          trailing: ToolbarControlGroup({ children: icon }),
          responsive: 'wrap',
        }),
      ),
    ).toContain('data-responsive="wrap"');
    const toolbarCss = readFileSync(
      resolve(
        import.meta.dirname,
        '../../src/components/actions/toolbar/toolbar.css',
      ),
      'utf8',
    );
    // The trailing zone wraps under every policy, so its track floors at one group.
    expect(toolbarCss).toMatch(
      /\.kui-toolbar__trailing \{[^}]*flex-wrap: wrap;/,
    );
    // Stacked zones span every track (a toolbar cannot container-query itself)
    // and stacked control zones wrap whole groups.
    for (const at of ['narrow', 'compact']) {
      expect(toolbarCss).toMatch(
        new RegExp(
          `data-responsive-at="${at}"\\]\\s*> :is\\(\\.kui-toolbar__leading, \\.kui-toolbar__center, \\.kui-toolbar__trailing\\) \\{[^}]*grid-column: 1 / -1;`,
        ),
      );
      expect(toolbarCss).toMatch(
        new RegExp(
          `data-responsive-at="${at}"\\]\\s*> :is\\(\\.kui-toolbar__center, \\.kui-toolbar__trailing\\) \\{\\s*flex-wrap: wrap;`,
        ),
      );
    }
    expect(toolbarCss).not.toMatch(
      /@container kui-toolbar[^{]*\{\s*\.kui-toolbar\[data-responsive="stack"\][^>{]*\{/,
    );
    // The content-driven wrap policy is a wrapping flex row with an end-aligned
    // trailing zone.
    expect(toolbarCss).toMatch(
      /\.kui-toolbar\[data-responsive="wrap"\] \{\s*display: flex;\s*flex-wrap: wrap;/,
    );
    expect(toolbarCss).toMatch(
      /\.kui-toolbar\[data-responsive="wrap"\] > \.kui-toolbar__trailing \{[^}]*margin-inline-start: auto;/,
    );
    // KF-K3TXCT: wrap-groups makes each leading group a wrapping toolbar item,
    // with the trailing zone kept at the inline end.
    expect(
      asHtml(
        Toolbar({
          leading: ToolbarControlGroup({ children: icon }),
          trailing: ToolbarControlGroup({ children: icon }),
          responsive: 'wrap-groups',
        }),
      ),
    ).toContain('data-responsive="wrap-groups"');
    expect(toolbarCss).toMatch(
      /\.kui-toolbar\[data-responsive="wrap-groups"\] \{\s*display: flex;\s*flex-wrap: wrap;/,
    );
    expect(toolbarCss).toMatch(
      /\.kui-toolbar\[data-responsive="wrap-groups"\] > \.kui-toolbar__leading \{\s*display: contents;/,
    );
    expect(toolbarCss).toMatch(
      /\.kui-toolbar\[data-responsive="wrap-groups"\] > \.kui-toolbar__trailing \{[^}]*margin-inline-start: auto;/,
    );
  });

  it('lets List, Row, and Grid fill a definite-height parent and carry safe root metadata', () => {
    const list = asHtml(
      List({
        fill: true,
        rootAttributes: {
          'data-recipe': 'shell',
          'data-state': 'ready',
          // Structural attributes stay component-owned even through a cast.
          ...({ 'data-fill': 'false', 'data-component': 'x' } as object),
        },
      }),
    );
    expect(list).toMatch(
      /^<div data-recipe="shell" data-state="ready" class="kui-list"/,
    );
    expect(list).toContain('data-component="list"');
    expect(list).toContain('data-fill="true"');
    expect(list).not.toContain('data-fill="false"');
    expect(list).not.toContain('data-component="x"');

    const row = asHtml(
      Row({
        fill: true,
        rootAttributes: {
          'data-recipe': 'sidebar',
          ...({ 'data-wrap': 'true', onclick: 'x' } as object),
        },
      }),
    );
    expect(row).toContain('data-recipe="sidebar"');
    expect(row).toContain('data-fill="true" data-wrap="false"');
    expect(row).not.toContain('onclick');

    const grid = asHtml(
      Grid({
        columns: 2,
        fill: true,
        rootAttributes: {
          'data-demo': 'grid',
          ...({ 'data-columns': '9' } as object),
        },
      }),
    );
    expect(grid).toContain('data-demo="grid"');
    expect(grid).toContain('data-columns="2"');
    expect(grid).toContain('data-fill="true"');
    expect(grid).not.toContain('data-columns="9"');

    const namedRow = asHtml(
      Row({
        rootAttributes: {
          role: 'group',
          'aria-labelledby': 'actions-title',
          'ARIA-hidden': 'false',
          'aria-x1': 'dropped',
          'data-component': 'nope',
        } as unknown as Record<`data-${string}`, string>,
      }),
    );
    expect(namedRow).toContain(
      'role="group" aria-labelledby="actions-title" aria-hidden="false" class="kui-row"',
    );
    expect(namedRow).not.toContain('aria-x1');
    expect(namedRow).not.toContain('nope');
    // Filling is opt-in: the default markup carries no fill marker.
    for (const markup of [
      asHtml(List({})),
      asHtml(Row({})),
      asHtml(Grid({ columns: 1 })),
    ])
      expect(markup).not.toContain('data-fill');

    for (const [name, source] of [
      ['list', 'components/collections/list/list'],
      ['row', 'components/layout/row/row'],
      ['grid', 'components/layout/grid/grid'],
    ]) {
      const css = readFileSync(
        resolve(import.meta.dirname, `../../src/${source}.css`),
        'utf8',
      );
      expect(css).toMatch(
        new RegExp(`\\.kui-${name}\\[data-fill="true"\\] \\{\\s*height: 100%;`),
      );
    }
  });

  it('composes stretch-aligned lists with gap, flex, scroll, and dividers', () => {
    const html = asHtml(
      List({
        children: [<span>One</span>, <span>Two</span>],
        gap: rem(0.75),
        flex: flex(2, 1, rem(20)),
        scrollable: true,
        dividerSides: 'trbl',
        textInsets: 'tbl',
        controlInsets: 'r',
        className: 'results',
      }),
    );
    expect(html).toContain('class="kui-list results"');
    expect(html).toContain(
      'data-component="list" data-gap="true" data-flex="true" data-h-align="full" data-v-align="top" data-scrollable="true" divider-sides="trbl" data-text-insets="tbl" data-control-insets="r"',
    );
    expect(html).toContain(
      'style="--_kui-list-gap:0.75rem;--_kui-list-flex:2 1 20rem"',
    );
    expect(html).toContain('<span>One</span><span>Two</span>');

    const defaults = asHtml(List({ children: <span>Only</span> }));
    const grid = asHtml(
      List({ selectionMode: 'multiple', ariaLabel: 'Demand Lines' }),
    );
    expect(grid).toContain('role="grid"');
    expect(grid).toContain('aria-label="Demand Lines"');
    expect(grid).toContain('aria-multiselectable="true"');
    // TypeScript requires the name; untyped callers still get a runtime error.
    expect(() => List({ selectionMode: 'multiple' } as ListProps)).toThrow(
      'requires an ariaLabel',
    );
    const listbox = asHtml(
      List({
        selectionMode: 'single',
        ariaLabel: 'Tickets',
        rootAttributes: {
          role: 'region',
          'aria-label': 'Overridden',
          'aria-multiselectable': 'true',
          'data-board': 'tickets',
        },
        children: <span>Row</span>,
      }),
    );
    expect(listbox).toContain(
      'data-board="tickets" role="listbox" aria-label="Tickets" class="kui-list"',
    );
    expect(listbox).not.toContain('aria-multiselectable');
    expect(listbox).not.toContain('Overridden');
    expect(() => List({ selectionMode: 'single' } as ListProps)).toThrow(
      'Single-select List requires an ariaLabel',
    );
    // KF-CQYM8J: a grouped List is an inset card; separators apply only to it.
    expect(asHtml(List({ children: <span>Row</span> }))).not.toMatch(
      /data-presentation|data-separators/,
    );
    expect(
      asHtml(List({ presentation: 'grouped', children: <span>Row</span> })),
    ).toContain('data-presentation="grouped" data-separators="auto"');
    expect(
      asHtml(
        List({
          presentation: 'grouped',
          separators: 'inset',
          children: <span>Row</span>,
        }),
      ),
    ).toContain('data-separators="inset"');
    expect(
      asHtml(List({ separators: 'none', children: <span>Row</span> })),
    ).not.toContain('data-separators');
    expect(() =>
      List({
        presentation: 'grouped',
        frame: true,
        children: <span>Row</span>,
      }),
    ).toThrow('A grouped List is already framed');
    const landmark = asHtml(
      List({
        landmark: 'region',
        ariaLabel: 'Reader',
        inset: 'document',
        rootAttributes: {
          role: 'group',
          'aria-label': 'Overridden',
          'aria-busy': 'true',
          'data-panel': 'reader',
        },
      }),
    );
    expect(landmark).toContain(
      'data-panel="reader" aria-busy="true" role="region" aria-label="Reader" class="kui-list"',
    );
    expect(landmark).not.toContain('Overridden');
    expect(landmark).not.toContain('aria-multiselectable');
    expect(() => List({ landmark: 'region' } as ListProps)).toThrow(
      'List landmark requires an ariaLabel or labelledBy',
    );
    // KF-P9NV94: a group named by its visible label's id.
    const group = asHtml(
      List({
        landmark: 'group',
        labelledBy: 'needed-by-label',
        rootAttributes: { 'aria-labelledby': 'other', role: 'region' },
      }),
    );
    expect(group).toContain(
      'role="group" aria-labelledby="needed-by-label" class="kui-list"',
    );
    expect(group).not.toContain('aria-label=');
    expect(group).not.toContain('"other"');
    expect(() =>
      List({
        landmark: 'group',
        ariaLabel: 'Needed By',
        labelledBy: 'needed-by-label',
      } as unknown as ListProps),
    ).toThrow('ariaLabel or labelledBy, not both');
    expect(() =>
      List({ labelledBy: 'needed-by-label' } as unknown as ListProps),
    ).toThrow('set landmark too');
    expect(() =>
      List({
        landmark: 'region',
        selectionMode: 'single',
        ariaLabel: 'Tickets',
      } as unknown as ListProps),
    ).toThrow('cannot also set a selectionMode');
    const region = asHtml(
      List({
        inset: 'document',
        rootAttributes: {
          role: 'region',
          'aria-label': 'Ticket Inspector',
          'aria-busy': 'true',
          'data-panel': 'inspector',
        },
      }),
    );
    expect(region).toContain(
      'role="region" aria-label="Ticket Inspector" aria-busy="true" class="kui-list"',
    );
    expect(region).toContain('data-inset="document"');
    expect(region).not.toContain('data-content-width');
    const column = asHtml(List({ inset: 'document', contentWidth: 'medium' }));
    expect(column).toContain(
      'data-content-width="medium" data-content-align="center"',
    );
    expect(
      asHtml(List({ contentWidth: 'wide', contentAlign: 'start' })),
    ).toContain('data-content-width="wide" data-content-align="start"');
    expect(
      asHtml(
        List({
          rootAttributes: { role: 'button' } as unknown as Record<
            `data-${string}`,
            string
          >,
        }),
      ),
    ).not.toContain('role=');
    const ownedGrid = asHtml(
      List({
        selectionMode: 'multiple',
        ariaLabel: 'Demand Lines',
        rootAttributes: {
          role: 'region',
          'aria-label': 'Overridden',
          'aria-describedby': 'hint',
        },
      }),
    );
    expect(ownedGrid).toContain(
      'aria-describedby="hint" role="grid" aria-label="Demand Lines" aria-multiselectable="true"',
    );
    expect(ownedGrid).not.toContain('Overridden');
    expect(defaults).toContain(
      'data-gap="false" data-flex="false" data-h-align="full" data-v-align="top" data-scrollable="false"',
    );
    expect(defaults).not.toContain('data-surface');
    expect(defaults).not.toContain('data-scroll-clearance');
    expect(defaults).not.toContain('data-frame');
    expect(defaults).not.toContain('max-height');
    const picker = asHtml(
      List({
        scrollable: true,
        frame: true,
        minHeight: rem(4.25),
        maxHeight: rem(14),
        rootAttributes: {
          // @ts-expect-error the List owns its frame state.
          'data-frame': 'false',
        },
      }),
    );
    expect(picker).toContain('data-frame="true"');
    expect(picker.match(/data-frame=/g)).toHaveLength(1);
    expect(picker).toContain(
      'style="--_kui-list-max-height:14rem;--_kui-list-min-height:4.25rem"',
    );
    // @ts-expect-error maxHeight takes a typed CssLength, never a raw string.
    List({ maxHeight: '224px' });
    for (const scrollClearance of ['block-start', 'block-end', 'both'] as const)
      expect(asHtml(List({ scrollable: true, scrollClearance }))).toContain(
        `data-scrollable="true" data-scroll-clearance="${scrollClearance}"`,
      );
    expect(
      asHtml(
        List({
          scrollClearance: 'block-end',
          rootAttributes: {
            // @ts-expect-error the List owns its scroll clearance state.
            'data-scroll-clearance': 'both',
          },
        }),
      ).match(/data-scroll-clearance=/g),
    ).toHaveLength(1);
    expect(asHtml(List({ surface: 'base' }))).toContain(
      'data-scrollable="false" data-surface="base"',
    );
    expect(asHtml(List({ surface: 'raised' }))).toContain(
      'data-surface="raised"',
    );
    expect(
      asHtml(
        List({
          rootAttributes: { 'data-surface': 'lowered' } as unknown as Record<
            `data-${string}`,
            string
          >,
        }),
      ),
    ).not.toContain('data-surface');
    expect(defaults).not.toContain('divider-sides');
    expect(defaults).not.toContain('text-insets');
    expect(defaults).not.toContain('control-insets');
    expect(defaults).not.toContain('style=');

    expect(asHtml(List({ gap: true, flex: true }))).toContain(
      'style="--_kui-list-gap:var(--kui-list-gap);--_kui-list-flex:1 1 auto"',
    );
    expect(asHtml(List({ gap: 'xs' }))).toContain(
      'style="--_kui-list-gap:var(--kui-space-xs)"',
    );
    expect(asHtml(List({ gap: 'none' }))).toContain(
      'data-gap="true" data-flex="false"',
    );
  });

  it('resolves independent column and row gap values for each layout', () => {
    const axes = { column: 'none', row: 'm' } as const;
    expect(asHtml(Row({ gap: axes }))).toContain(
      'style="--_kui-row-column-gap:var(--kui-space-none);--_kui-row-row-gap:var(--kui-space-m)"',
    );
    expect(asHtml(Grid({ columns: 2, gap: axes }))).toContain(
      '--_kui-grid-column-gap:var(--kui-space-none);--_kui-grid-row-gap:var(--kui-space-m)',
    );
    expect(asHtml(List({ gap: axes }))).toContain(
      'style="--_kui-list-column-gap:var(--kui-space-none);--_kui-list-row-gap:var(--kui-space-m)"',
    );
    expect(asHtml(List({ gap: axes }))).toContain('data-gap="true"');
    expect(asHtml(Row({ gap: { column: rem(0.5), row: 'xs' } }))).toContain(
      '--_kui-row-column-gap:0.5rem;--_kui-row-row-gap:var(--kui-space-xs)',
    );
  });

  it('normalizes physical alignment aliases for rows and lists', () => {
    const defaults = asHtml(Row({ children: <span>Default</span> }));
    expect(defaults).toContain('class="kui-row" data-component="row"');
    expect(defaults).toContain(
      'data-h-align="left" data-v-align="full" data-flex="false" data-wrap="false" style="--_kui-row-gap:var(--kui-space-xs)"',
    );

    expect(asHtml(Row({ flex: true }))).toContain(
      'data-flex="true" data-wrap="false" style="--_kui-row-gap:var(--kui-space-xs);--_kui-row-flex:1 1 auto"',
    );
    expect(asHtml(Row({ flex: flex(2, 1, rem(20)) }))).toContain(
      'style="--_kui-row-gap:var(--kui-space-xs);--_kui-row-flex:2 1 20rem"',
    );

    const row = asHtml(
      Row({
        children: [<span>One</span>, <span>Two</span>],
        hAlign: 'space-between',
        vAlign: 'c',
        gap: rem(1),
        flex: 'none',
        wrap: true,
        textInsets: 'tbl',
        controlInsets: 'r',
        className: 'actions',
      }),
    );
    expect(row).toContain('class="kui-row actions"');
    expect(row).toContain(
      'data-h-align="full" data-v-align="middle" data-flex="true" data-wrap="true" data-text-insets="tbl" data-control-insets="r" style="--_kui-row-gap:1rem;--_kui-row-flex:none"',
    );
    expect(row).toContain('<span>One</span><span>Two</span>');

    expect(asHtml(Row({ hAlign: 'r', vAlign: 'b' }))).toContain(
      'data-h-align="right" data-v-align="bottom"',
    );
    expect(asHtml(Row({ vAlign: 'baseline' }))).toContain(
      'data-v-align="baseline"',
    );
    expect(asHtml(List({ hAlign: 'l', vAlign: 'space-around' }))).toContain(
      'data-h-align="left" data-v-align="around"',
    );
    expect(asHtml(List({ hAlign: 'c', vAlign: 'f' }))).toContain(
      'data-h-align="center" data-v-align="full"',
    );

    const horizontalAliases = [
      [['left', 'l', 'flex-start'], 'left'],
      [['center', 'c'], 'center'],
      [['space-around'], 'around'],
      [['right', 'r', 'flex-end'], 'right'],
      [['full', 'f', 'space-between'], 'full'],
    ] as const;
    for (const [aliases, canonical] of horizontalAliases) {
      for (const alias of aliases) {
        expect(asHtml(Row({ hAlign: alias }))).toContain(
          `data-h-align="${canonical}"`,
        );
      }
    }

    const verticalAliases = [
      [['top', 't', 'flex-start'], 'top'],
      [['middle', 'm', 'c'], 'middle'],
      [['space-around'], 'around'],
      [['bottom', 'b', 'flex-end'], 'bottom'],
      [['full', 'f', 'space-between'], 'full'],
    ] as const;
    for (const [aliases, canonical] of verticalAliases) {
      for (const alias of aliases) {
        expect(asHtml(List({ vAlign: alias }))).toContain(
          `data-v-align="${canonical}"`,
        );
      }
    }
  });

  it('renders equal-track grids with typed gaps and flex participation', () => {
    const html = asHtml(
      Grid({
        columns: 3,
        gap: rem(1),
        flex: flex(2, 1, rem(20)),
        className: 'fields',
        children: [<span>One</span>, <span>Two</span>, <span>Three</span>],
      }),
    );
    expect(html).toContain(
      'class="kui-grid fields" data-component="grid" data-columns="3" data-flex="true" style="--_kui-grid-columns:3;--_kui-grid-gap:1rem;--_kui-grid-flex:2 1 20rem"',
    );
    expect(html).toContain(
      '<span>One</span><span>Two</span><span>Three</span>',
    );

    expect(asHtml(Grid({ columns: 2 }))).toContain(
      'data-columns="2" data-flex="false" style="--_kui-grid-columns:2;--_kui-grid-gap:var(--kui-space-xs)"',
    );
    expect(asHtml(Grid({ columns: 4, gap: 'none', flex: true }))).toContain(
      'style="--_kui-grid-columns:4;--_kui-grid-gap:var(--kui-space-none);--_kui-grid-flex:1 1 auto"',
    );
    expect(asHtml(Grid({ columns: 1, flex: 'none' }))).toContain(
      '--_kui-grid-flex:none',
    );
    const responsive = asHtml(
      Grid({
        minColumnWidth: px(376),
        gap: 'm',
        rootAttributes: {
          'data-project': 'setup',
          ...({ 'data-min-column-width': 'false' } as object),
        },
      }),
    );
    expect(responsive).toContain('data-min-column-width="true"');
    expect(responsive).not.toContain('data-min-column-width="false"');
    expect(responsive).not.toContain('data-columns=');
    expect(responsive).toContain('--_kui-grid-min-column-width:376px');
    expect(responsive).toContain('data-project="setup"');
    const sparse = asHtml(
      Grid({
        minColumnWidth: px(160),
        autoFill: true,
        rootAttributes: {
          ...({ 'data-auto-fill': 'false' } as object),
        },
      }),
    );
    expect(sparse).toContain('data-auto-fill="true"');
    expect(sparse).not.toContain('data-auto-fill="false"');
    expect(sparse).toContain('--_kui-grid-min-column-width:160px');
    expect(responsive).not.toContain('data-auto-fill');
  });

  it('renders Grid text and control insets as protected physical-side attributes', () => {
    const html = asHtml(
      Grid({
        columns: 2,
        textInsets: 'tbl',
        controlInsets: 'rl',
        rootAttributes: {
          'data-example': 'form',
          ...({
            'data-text-insets': 'r',
            'data-control-insets': 't',
          } as object),
        },
      }),
    );
    expect(html).toContain('data-text-insets="tbl"');
    expect(html).toContain('data-control-insets="rl"');
    expect(html).not.toContain('data-text-insets="r"');
    expect(html).not.toContain('data-control-insets="t"');
    expect(html).toContain('data-example="form"');
  });

  it('makes a selectable Grid a named multi-select grid while ordinary Grid stays layout-only', () => {
    const plain = asHtml(Grid({ columns: 2, ariaLabel: 'Ignored' }));
    expect(plain).not.toContain('role="grid"');
    expect(plain).not.toContain('aria-label=');

    const selectable = asHtml(
      Grid({
        columns: 2,
        selectionMode: 'multiple',
        ariaLabel: 'Documents',
        children: ContentItem({
          interactive: true,
          action: 'select',
          selectionMode: 'multiple',
          children: 'Brief',
        }),
      }),
    );
    expect(selectable).toContain('role="grid"');
    expect(selectable).toContain('aria-label="Documents"');
    expect(selectable).toContain('aria-multiselectable="true"');
    expect(selectable).toContain('role="row"');
    expect(selectable).toContain('role="gridcell"');
    expect(() => Grid({ columns: 2, selectionMode: 'multiple' })).toThrow(
      'Multi-select Grid requires an ariaLabel',
    );
  });

  it('rejects invalid Grid column counts before rendering', () => {
    for (const columns of [
      0,
      -1,
      1.5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.MAX_SAFE_INTEGER + 1,
    ]) {
      expect(() => Grid({ columns })).toThrowError(
        new RangeError('Grid columns must be a positive safe integer'),
      );
    }
    expect(() =>
      Grid({ columns: 2, minColumnWidth: px(376) } as unknown as Parameters<
        typeof Grid
      >[0]),
    ).toThrowError(
      new RangeError('Grid columns and minColumnWidth are mutually exclusive'),
    );
    expect(() =>
      Grid({ columns: 2, autoFill: true } as unknown as Parameters<
        typeof Grid
      >[0]),
    ).toThrowError(new RangeError('Grid autoFill requires minColumnWidth'));
  });

  it('keeps inset selections explicit on nested rows and lists', () => {
    const nestedRows = asHtml(
      Row({
        textInsets: 'tbl',
        controlInsets: 'r',
        children: Row({ controlInsets: 'b' }),
      }),
    );
    expect(nestedRows).toContain('data-text-insets="tbl"');
    expect(nestedRows).toContain('data-control-insets="r"');
    expect(nestedRows).toContain('data-control-insets="b"');

    const nestedLists = asHtml(
      List({
        textInsets: 'l',
        controlInsets: 'rb',
        children: List({ textInsets: 't' }),
      }),
    );
    expect(nestedLists).toContain('data-text-insets="l"');
    expect(nestedLists).toContain('data-control-insets="rb"');
    expect(nestedLists).toContain('data-text-insets="t"');
  });

  it('renders fixed and flexible decorative spacers with typed dimensions', () => {
    const fixed = asHtml(
      Spacer({
        width: 'm',
        height: rem(1.5),
        className: 'section-gap',
      }),
    );
    expect(fixed).toContain(
      'class="kui-spacer section-gap" data-component="spacer" data-flex="false" aria-hidden="true" style="width:var(--kui-space-m);height:1.5rem"',
    );

    expect(asHtml(Spacer({ flex: true, width: 'none' }))).toContain(
      'data-flex="true" aria-hidden="true" style="width:var(--kui-space-none)"',
    );
    expect(asHtml(Spacer({}))).not.toContain('style=');
  });

  it('renders semantic Text variants with native attributes and standard geometry', () => {
    expect(
      asHtml(
        Text({
          variant: 'h2',
          id: 'section-title',
          class: 'title',
          className: 'emphasis',
          'aria-label': 'Section title',
          'data-scope': 'details',
          children: 'Details',
        }),
      ),
    ).toBe(
      '<h2 id="section-title" aria-label="Section title" data-scope="details" class="kui-text title emphasis" data-component="text" data-tone="default" data-size="default" data-font="default" data-border="transparent">Details</h2>',
    );
    // A lone className joins with one space (no gap for the absent class).
    expect(
      asHtml(Text({ className: 'fallback', children: <>Body</> })),
    ).toContain('class="kui-text fallback"');
    expect(asHtml(Text({ children: <span>Body</span> }))).toBe(
      '<p class="kui-text" data-component="text" data-tone="default" data-size="default" data-font="default" data-border="transparent"><span>Body</span></p>',
    );
    expect(
      asHtml(Text({ children: 'Warning', color: uiColor('warning-on-quiet') })),
    ).toContain('style="color:var(--kui-color-warning-on-quiet)"');
    expect(
      asHtml(
        Text({
          children: 'Override',
          tone: 'danger',
          style: 'font-weight:700',
          color: uiColor('text-quiet'),
        }),
      ),
    ).toContain('style="font-weight:700;color:var(--kui-color-text-quiet)"');
    expect(
      asHtml(Text({ children: 'Styled', style: 'font-weight:700' })),
    ).toContain('style="font-weight:700"');
    expect(
      asHtml(
        Text({
          variant: 'span',
          tone: 'quiet',
          size: 'compact',
          children: ' · 3 msg',
        }),
      ),
    ).toBe(
      '<span class="kui-text" data-component="text" data-tone="quiet" data-size="compact" data-font="default" data-border="transparent"> · 3 msg</span>',
    );
    expect(
      asHtml(
        Text({
          tone: 'danger',
          size: 'compact',
          font: 'monospace',
          children: 'Invalid code',
        }),
      ),
    ).toContain('data-tone="danger" data-size="compact" data-font="monospace"');
    expect(
      asHtml(Text({ variant: 'span', size: 'large', children: 'Prominent' })),
    ).toContain(
      '<span class="kui-text" data-component="text" data-tone="default" data-size="large"',
    );
    expect(
      asHtml(Text({ variant: 'h2', size: 'xlarge', children: 'Display' })),
    ).toContain(
      '<h2 class="kui-text" data-component="text" data-tone="default" data-size="xlarge"',
    );
    expect(
      asHtml(Text({ flush: true, lineHeight: 'tight', children: 'Copy' })),
    ).toContain('data-flush="true" data-line-height="tight"');
    expect(asHtml(Text({ align: 'center', children: 'Status' }))).toContain(
      'data-align="center"',
    );
    expect(asHtml(Text({ align: 'end', children: 'Total' }))).toContain(
      'data-align="end"',
    );
    expect(asHtml(Text({ align: 'start', children: 'Copy' }))).not.toContain(
      'data-align',
    );
  });

  it('renders nullable and recursively nested semantic children without a Fragment', () => {
    const includeIntro: boolean = true;
    const intro = includeIntro ? <span>Intro</span> : null;
    const mutableRows = [<span>One</span>, <span>Two</span>];
    const readonlyRows = [<span>Three</span>] as const;
    const direct = asHtml(
      List({
        children: [
          intro,
          false,
          [mutableRows, null, [undefined, readonlyRows, true]],
        ],
      }),
    );
    const grouped = asHtml(
      List({
        children: (
          <>
            <span>Intro</span>
            <span>One</span>
            <span>Two</span>
            <span>Three</span>
          </>
        ),
      }),
    );

    expect(direct).toBe(grouped);
    expect(direct).toContain(
      '<span>Intro</span><span>One</span><span>Two</span><span>Three</span>',
    );
  });

  it('renders a labeled floating toolbar with a default and custom position', () => {
    const floating = asHtml(
      FloatingToolbar({ children: icon, label: 'Drawer' }),
    );
    expect(floating).toContain('class="kui-floating-toolbar"');
    expect(floating).toContain(
      'data-component="floating-toolbar" data-position="bottom-end" data-placement="floating" role="toolbar" aria-label="Drawer"',
    );
    expect(
      asHtml(
        FloatingToolbar({
          children: icon,
          label: 'Drawer',
          position: 'top-start',
          className: 'extra',
        }),
      ),
    ).toContain(
      'class="kui-floating-toolbar extra" data-component="floating-toolbar" data-position="top-start"',
    );
    expect(
      asHtml(
        FloatingToolbar({
          children: icon,
          label: 'Inline restore',
          placement: 'inline',
          safeAreaInsets: true,
        }),
      ),
    ).toContain('data-placement="inline" data-safe-area-insets="true"');
  });

  it('renders a ListItem without an action as named display content', () => {
    const display = asHtml(
      ListItem({
        label: 'Triage Summary',
        description: 'Needs attention',
        icon,
        status: 'Review',
        trailing: <span>3</span>,
        accessibleLabel: 'Triage Status',
        disabled: true,
        pressed: true,
        selected: true,
        tabIndex: 0,
        draggable: true,
        dragging: true,
        dropPosition: 'after',
      }),
    );
    expect(display).toMatch(/^<div role="group" class="kui-list-item"/);
    expect(display).toContain('aria-label="Triage Status"');
    expect(display).toContain('kui-list-item__description">Needs attention');
    expect(display).toContain('kui-list-item__status">Review');
    expect(display).toContain('Review</span><span>3</span>');
    expect(display).not.toMatch(
      /\b(?:data-action|data-kui-disabled|data-dragging|data-drop-position|aria-current|aria-pressed|disabled|tabindex|draggable)=/,
    );
    expect(asHtml(ListItem({ label: 'Summary' }))).toContain(
      'aria-label="Summary"',
    );
  });

  it('makes a static ListItem with draggable and itemId its own reorder stop (KF-JN5PSE)', () => {
    const row = asHtml(
      ListItem({
        label: 'Mentions',
        itemId: 'mentions',
        draggable: true,
        dragging: true,
        dropPosition: 'before',
        highlighted: true,
        trailing: <span>switch</span>,
      }),
    );
    expect(row).toMatch(/^<div role="group" class="kui-list-item"/);
    expect(row).toContain('tabindex="0"');
    expect(row).toContain('draggable="true"');
    expect(row).toContain(
      'aria-keyshortcuts="Alt+Shift+ArrowUp Alt+Shift+ArrowDown"',
    );
    expect(row).toContain('data-dragging="true"');
    expect(row).toContain('data-drop-position="before"');
    expect(row).toContain('data-highlighted="true"');
    // A placeholder never drags, and an action row never takes highlighted.
    expect(
      asHtml(
        ListItem({
          label: 'Mentions',
          itemId: 'mentions',
          draggable: true,
          placeholder: true,
        }),
      ),
    ).not.toMatch(/\b(?:draggable|tabindex|aria-keyshortcuts)=/);
    expect(
      asHtml(ListItem({ label: 'Open', action: 'open', highlighted: true })),
    ).not.toContain('data-highlighted');
    expect(
      asHtml(
        ListItem({ label: 'Rule', itemId: 'r', draggable: true, tabIndex: -1 }),
      ),
    ).toContain('tabindex="-1"');
  });

  it('renders menu navigation, toggle, action, disabled, and multiline states', () => {
    const item = asHtml(
      ListItem({
        label: 'Projects',
        icon,
        trailing: icon,
        selected: true,
        action: 'open',
        itemId: 'projects',
        className: 'project',
        pressed: false,
        accessibleLabel: 'Open projects',
        title: 'Projects',
        multiline: true,
        description: 'Supporting detail',
        status: 'Ready',
        busy: true,
        density: 'compact',
        divider: 'both',
        state: 'ready',
        tabIndex: -1,
        rootAttributes: {
          'data-command-color': '#123456',
          'data-optional': undefined,
        },
      }),
    );
    expect(item).toContain('data-action="open"');
    expect(item).toContain('data-item-id="projects"');
    expect(item).toContain('data-has-icon="true"');
    expect(item).toContain('data-has-description="true"');
    expect(item).toContain('data-multiline="true"');
    expect(item).toContain('data-icon-align="first-line"');
    expect(item).toContain('data-density="compact"');
    expect(item).toContain('data-divider="both"');
    expect(item).toContain('data-busy="true"');
    expect(item).toContain('aria-busy="true"');
    expect(item).toContain('kui-list-item__description">Supporting detail');
    expect(item).toContain('kui-list-item__status">Ready');
    expect(item).toContain('data-component="loading-spinner"');
    expect(item).toContain('data-state="ready"');
    expect(item).toContain('data-command-color="#123456"');
    expect(item).not.toContain('data-action="ignored"');
    expect(item).not.toContain('data-optional');
    expect(item).toContain('aria-label="Open projects"');
    expect(item).toContain('aria-current="page"');
    expect(item).toContain('aria-pressed="false"');
    const iconless = asHtml(
      ListItem({ label: 'Disabled', action: 'none', disabled: true }),
    );
    expect(iconless).toContain('data-has-icon="false"');
    expect(iconless).toContain('data-has-description="false"');
    expect(iconless).toContain('disabled');
    const spacious = asHtml(
      ListItem({
        label: 'Long option',
        action: 'open',
        density: 'spacious',
        multiline: true,
        multilineIconAlign: 'center',
        state: 'drag-target',
      }),
    );
    expect(spacious).toContain('data-density="spacious"');
    expect(spacious).toContain('data-icon-align="center"');
    expect(spacious).toContain('data-state="drag-target"');
    const toggle = asHtml(
      ListHeader({
        label: 'Tools',
        count: 2,
        countLabel: '2 tools',
        action: 'toggle',
        expanded: false,
        toggle: true,
        rootAttributes: { 'data-command-group': 'tools' },
        triggerAttributes: { 'aria-controls': 'tools-panel' },
      }),
    );
    expect(toggle).toContain('aria-expanded="false"');
    expect(toggle).toContain('data-command-group="tools"');
    expect(toggle).toContain('aria-controls="tools-panel"');
    // KF-9JACQY: `controls` names the region, and a List can be that
    // hidden region.
    const controlled = asHtml(
      ListHeader({
        label: 'Tools',
        action: 'toggle',
        expanded: false,
        toggle: true,
        controls: 'tools-panel',
      }),
    );
    expect(controlled).toContain('aria-controls="tools-panel"');
    const region = asHtml(
      List({ id: 'tools-panel', hidden: true, children: <>Tools</> }),
    );
    expect(region).toMatch(/^<div[^>]* id="tools-panel" hidden/);
    expect(asHtml(List({ children: <>Shown</> }))).not.toContain(' hidden');
    expect(toggle).not.toContain('data-action="ignored"');
    expect(toggle).not.toContain('aria-expanded="true"');
    expect(toggle).toContain(
      'aria-label="Tools, 2 tools" aria-expanded="false"',
    );
    expect(toggle).toContain(
      'data-component="badge" data-tone="neutral" data-appearance="quiet" data-shape="pill" data-size="compact" aria-hidden="true">2</span>',
    );
    expect(toggle).toContain('data-has-badge="false" data-has-count="true"');
    expect(toggle).toContain('data-inline="false"');
    expect(toggle).toContain('data-width="fill"');
    expect(toggle).toContain('class="kui-list-header__action-layer"');
    expect(toggle.match(/data-component="disclosure-arrow"/g)).toHaveLength(1);
    expect(toggle).toContain(
      'data-open="false" data-direction="right" aria-hidden="true"',
    );
    const openToggle = asHtml(
      ListHeader({
        label: 'Tools',
        action: 'toggle',
        expanded: true,
        toggle: true,
      }),
    );
    expect(openToggle).toContain('aria-expanded="true"');
    expect(openToggle).toContain(
      'data-open="true" data-direction="down" aria-hidden="true"',
    );
    const disabledToggle = asHtml(
      ListHeader({
        label: 'Locked tools',
        action: 'toggle',
        expanded: false,
        toggle: true,
        actionDisabled: true,
        disabledReason: 'Unavailable',
      }),
    );
    expect(disabledToggle).toContain('title="Unavailable"');
    expect(disabledToggle).toContain(' disabled');
    const customToggle = asHtml(
      ListHeader({
        label: 'Custom tools',
        action: 'toggle',
        actionIcon: <span>Custom</span>,
        expanded: false,
        toggle: true,
      }),
    );
    expect(customToggle).toContain('<span>Custom</span>');
    expect(customToggle).not.toContain('data-component="disclosure-arrow"');
    const titleAction = asHtml(
      ListHeader({
        label: 'Demo AI Shells',
        headingLevel: 3,
        count: 2,
        countLabel: '2 shells',
        titleAction: 'toggle-all-shells',
        titleActionLabel: 'Hide all Demo AI Shells',
        controls: 'shells',
        action: 'add-shell',
        actionLabel: 'Add shell',
        actionIcon: icon,
      }),
    );
    expect(titleAction).toMatch(/<h3[^>]*class="kui-list-header__heading"/);
    expect(titleAction).toMatch(
      /<button[^>]*class="kui-list-header__title-action"[^>]*data-action="toggle-all-shells"[^>]*aria-label="Hide all Demo AI Shells"/,
    );
    expect(titleAction).toContain('aria-controls="shells"');
    expect(titleAction).toContain('data-action="add-shell"');
    expect(titleAction).not.toContain('aria-expanded');
    expect(titleAction).not.toContain('data-component="disclosure-arrow"');
    const disabledTitleAction = asHtml(
      ListHeader({
        label: 'Locked shells',
        titleAction: 'toggle-all-shells',
        titleActionLabel: 'Show all locked shells',
        titleActionDisabled: true,
        titleDisabledReason: 'Unavailable',
      }),
    );
    expect(disabledTitleAction).toContain('title="Unavailable" disabled');
    expect(disabledTitleAction).toContain('data-kui-disabled="true"');
    const header = asHtml(
      ListHeader({
        label: 'Workspace',
        count: 0,
        countLabel: '0 workspaces',
        action: 'add',
        actionLabel: 'Add',
        actionIcon: icon,
        actionDisabled: true,
        disabledReason: 'Unavailable',
        rootAttributes: { 'data-section-id': 'workspace' },
        triggerAttributes: {
          popoverTarget: 'workspace-popover',
          popoverTargetAction: 'show',
          'aria-controls': 'workspace-popover',
          'aria-haspopup': 'dialog',
        },
      }),
    );
    expect(header).toContain(
      '<h2 aria-label="Workspace, 0 workspaces" class="kui-text" data-component="text" data-tone="default" data-size="default" data-font="default" data-border="none">Workspace</h2>',
    );
    expect(header).toContain(
      'data-component="badge" data-tone="neutral" data-appearance="quiet" data-shape="pill" data-size="compact" aria-hidden="true">0</span>',
    );
    expect(header).toContain('data-has-badge="false" data-has-count="true"');
    expect(header).toContain('data-inline="false"');
    expect(header).toContain('data-width="fill"');
    expect(header).toContain('data-section-id="workspace"');
    expect(header).toContain(
      'popoverTarget="workspace-popover" popoverTargetAction="show" aria-controls="workspace-popover" aria-haspopup="dialog"',
    );
    expect(header).toContain('title="Unavailable"');
    expect(header).toContain(' disabled');
    expect(header).toContain('data-action="add"');
    expect(header).toContain('aria-label="Add"');
    expect(header).not.toContain('data-action="ignored"');
    expect(header).not.toContain('aria-label="Ignored"');
    const badge = asHtml(
      ListHeader({ label: 'Preview', badge: <span>New</span> }),
    );
    expect(badge).toContain('data-has-badge="true" data-has-count="false"');
    expect(badge).toContain('class="kui-badge"');
    expect(badge).toContain('<span>New</span></span>');
    expect(
      asHtml(
        ListHeader({
          label: 'Featured',
          badge: <span>New</span>,
          indicatorTone: 'pop',
        }),
      ),
    ).toContain('data-indicator-tone="pop"');
    const status = asHtml(
      ListHeader({
        label: 'Blocked',
        status: <span>3 blocked</span>,
        indicatorTone: 'danger',
        density: 'compact',
        divider: 'before',
      }),
    );
    expect(status).toContain('data-density="compact"');
    expect(status).toContain('data-divider="before"');
    expect(status).toContain('data-indicator-tone="danger"');
    expect(status).toContain('class="kui-badge"');
    const combined = asHtml(
      ListHeader({
        label: 'Purchases',
        badge: <span>New</span>,
        status: <span>3 unpriced</span>,
      }),
    );
    expect(combined.match(/data-component="badge"/g)).toHaveLength(2);
    expect(combined.indexOf('New')).toBeLessThan(
      combined.indexOf('3 unpriced'),
    );
    expect(combined).toContain('data-has-badge="true" data-has-count="false"');
    for (const [badge, status, expected] of [
      [undefined, <span>Ready</span>, 'Ready'],
      [<span>New</span>, undefined, 'New'],
      [undefined, undefined, undefined],
    ] as const) {
      const html = asHtml(ListHeader({ label: 'Optional', badge, status }));
      expect(html.match(/data-component="badge"/g)?.length ?? 0).toBe(
        expected === undefined ? 0 : 1,
      );
      if (expected) expect(html).toContain(expected);
    }
    const toggleWithBoth = asHtml(
      ListHeader({
        label: 'Purchases',
        toggle: true,
        action: 'toggle-purchases',
        expanded: false,
        badge: <span>New</span>,
        status: <span>3 unpriced</span>,
      }),
    );
    expect(toggleWithBoth.match(/data-component="badge"/g)).toHaveLength(2);
    expect(toggleWithBoth).toContain('aria-expanded="false"');
    expect(
      asHtml(
        ListHeader({
          label: 'Enabled',
          action: 'add',
          actionLabel: 'Add',
          actionIcon: icon,
        }),
      ),
    ).toContain('title="Add"');
    expect(asHtml(ListHeader({ label: 'Plain' }))).not.toContain('<button');
    expect(
      asHtml(
        ListHeader({
          label: 'Inline',
          action: 'add',
          actionLabel: 'Add',
          actionIcon: icon,
          inline: true,
        }),
      ),
    ).toContain('data-inline="true"');
    expect(asHtml(ListHeader({ label: 'Fitted', width: 'content' }))).toContain(
      'data-width="content"',
    );
    // A wrapping label is opt-in on both the passive and the toggle header.
    expect(asHtml(ListHeader({ label: 'Single line' }))).not.toContain(
      'data-wrap',
    );
    expect(asHtml(ListHeader({ label: 'Wrapped', wrap: true }))).toContain(
      'data-wrap="true"',
    );
    expect(
      asHtml(
        ListHeader({
          label: 'Wrapped toggle',
          toggle: true,
          action: 'toggle',
          expanded: false,
          wrap: true,
        }),
      ),
    ).toContain('data-wrap="true"');
    ListHeader({
      label: 'Reserved wrap',
      // @ts-expect-error data-wrap is owned by ListHeader.wrap.
      rootAttributes: { 'data-wrap': 'true' },
    });
    ListItem({
      label: 'Unsafe menu role',
      action: 'unsafe',
      // @ts-expect-error A lone role=menuitem does not provide a complete menu widget.
      rootAttributes: { role: 'menuitem' },
    });
    ListItem({
      label: 'Unsafe selection',
      action: 'unsafe',
      // @ts-expect-error Selection semantics remain owned by ListItem props.
      rootAttributes: { 'aria-current': 'false' },
    });
    ListItem({
      label: 'Unsafe action',
      action: 'safe',
      // @ts-expect-error Action dispatch remains owned by ListItem.action.
      rootAttributes: { 'data-action': 'unsafe' },
    });
    ListHeader({
      label: 'Unsafe disclosure',
      toggle: true,
      // @ts-expect-error Disclosure state remains owned by ListHeader.expanded.
      triggerAttributes: { 'aria-expanded': 'true' },
    });
    ListHeader({
      label: 'Unsafe action',
      action: 'safe',
      // @ts-expect-error Action dispatch remains owned by ListHeader.action.
      triggerAttributes: { 'data-action': 'unsafe' },
    });
    ListHeader({
      label: 'Unsafe root action',
      // @ts-expect-error Dormant ListHeader roots cannot become delegated actions.
      rootAttributes: { 'data-action': 'unsafe' },
    });
    ListHeader({
      label: 'Unsafe inline state',
      // @ts-expect-error Inline presentation remains owned by ListHeader.inline.
      rootAttributes: { 'data-inline': 'true' },
    });
    ListHeader({
      label: 'Unsafe width state',
      // @ts-expect-error Width presentation remains owned by ListHeader.width.
      rootAttributes: { 'data-width': 'content' },
    });
    // @ts-expect-error Count labels are required for counted headers.
    ListHeader({ label: 'Missing count label', count: 2 });
    // @ts-expect-error Count labels cannot be supplied without a count.
    ListHeader({ label: 'Orphan count label', countLabel: '2 items' });
    // @ts-expect-error Count metadata and legacy badge content are mutually exclusive.
    ListHeader({
      label: 'Competing indicators',
      count: 2,
      countLabel: '2 items',
      badge: <span>New</span>,
    });
    // @ts-expect-error Legacy badges cannot carry an orphaned count label.
    ListHeader({
      label: 'Badge with count label',
      countLabel: '2 items',
      badge: <span>New</span>,
    });
    // @ts-expect-error Status and count indicators are mutually exclusive.
    ListHeader({
      label: 'Competing status',
      count: 2,
      countLabel: '2 items',
      status: <span>Blocked</span>,
    });
    // @ts-expect-error Count metadata cannot be combined with both indicators.
    ListHeader({
      label: 'Competing pair',
      count: 2,
      countLabel: '2 items',
      badge: <span>New</span>,
      status: <span>Blocked</span>,
    });
    ListHeader({
      label: 'Unsafe count presence',
      // @ts-expect-error Component-owned count presence cannot be overridden.
      rootAttributes: { 'data-has-count': 'false' },
    });
  });

  // KF-ZYQVHD: plain-text badge/status, so authors and the editor stop
  // wrapping copy in a span (or a Badge inside ListHeader's own Badge).
  // KF-X2MRCT: a toggle header's one trailing overflow button.
  it('renders a toggle header’s trailing overflow button outside its toggle', () => {
    const header = asHtml(
      ListHeader({
        label: 'In Review',
        toggle: true,
        expanded: true,
        action: 'toggle-group',
        controls: 'group-rows',
        overflowAction: 'group-actions',
        overflowLabel: 'Group actions',
        overflowIcon: <LucideIcon icon={Plus} name="plus" />,
        overflowTriggerAttributes: {
          popoverTarget: 'group-menu',
          'aria-haspopup': 'menu',
          // A protected attribute an untyped caller passes is dropped.
          'data-action': 'ignored',
          'data-group': 'review',
        } as never,
      }),
    );
    // The toggle closes before the overflow button opens: its own focus stop.
    const toggleEnd = header.indexOf('</button>');
    const overflow = header.indexOf('data-list-header-overflow="true"');
    expect(toggleEnd).toBeGreaterThan(0);
    expect(overflow).toBeGreaterThan(toggleEnd);
    expect(header).toContain('data-action="toggle-group"');
    expect(header).toContain('data-action="group-actions"');
    expect(header).toContain(
      'aria-label="Group actions" title="Group actions"',
    );
    expect(header).toContain('popoverTarget="group-menu"');
    expect(header).toContain('aria-haspopup="menu"');
    expect(header).toContain('data-group="review"');
    // The overflow never carries the toggle's state or a protected action.
    expect(header).not.toContain('data-action="ignored"');
    expect(header.match(/aria-expanded/g)).toHaveLength(1);
    expect(header.match(/data-component="disclosure-arrow"/g)).toHaveLength(1);

    const disabled = asHtml(
      ListHeader({
        label: 'In Review',
        toggle: true,
        expanded: false,
        action: 'toggle-group',
        overflowAction: 'group-actions',
        overflowLabel: 'Group actions',
        overflowIcon: <LucideIcon icon={Plus} name="plus" />,
        overflowDisabled: true,
      }),
    );
    expect(disabled).toMatch(
      /data-list-header-overflow="true"[^>]* disabled data-kui-disabled="true"/,
    );
    // A loading header keeps the overflow inert, without its action.
    const loading = asHtml(
      ListHeader({
        label: 'In Review',
        toggle: true,
        expanded: false,
        action: 'toggle-group',
        overflowAction: 'group-actions',
        overflowLabel: 'Group actions',
        overflowIcon: <LucideIcon icon={Plus} name="plus" />,
        placeholder: true,
      }),
    );
    expect(loading).not.toContain('data-action="group-actions"');
    expect(loading).toMatch(/data-list-header-overflow="true"[^>]* disabled/);
    // Without one, a toggle header has just its toggle.
    expect(
      asHtml(
        ListHeader({
          label: 'In Review',
          toggle: true,
          expanded: false,
          action: 'toggle-group',
        }),
      ),
    ).not.toContain('data-list-header-overflow');
  });

  // KF-J8GMA2: a header above summary rows starts on their leading edge.
  it('marks a ListHeader that starts on the summary rows’ leading edge', () => {
    const heading = asHtml(
      ListHeader({ label: 'Started', leadingEdge: 'summary-row' }),
    );
    expect(heading).toContain('data-leading-edge="summary-row"');
    const toggle = asHtml(
      ListHeader({
        label: 'Started',
        leadingEdge: 'summary-row',
        toggle: true,
        expanded: true,
        action: 'toggle-started',
        rootAttributes: { 'data-leading-edge': 'ignored' } as never,
      }),
    );
    expect(toggle).toContain('data-leading-edge="summary-row"');
    expect(toggle).not.toContain('data-leading-edge="ignored"');
    for (const props of [
      { label: 'Started' },
      { label: 'Started', leadingEdge: 'default' as const },
    ])
      expect(asHtml(ListHeader(props))).not.toContain('data-leading-edge');
  });

  it('keeps ListHeader’s leading edge on the summary row’s tokens and compaction', () => {
    const css = (path: string) =>
      readFileSync(resolve(import.meta.dirname, '../../src', path), 'utf8');
    const header = css('components/collections/list-header/list-header.css');
    const row = css('components/collections/summary-row/summary-row.css');
    // The row body's inline padding, wide and compact…
    expect(row).toMatch(
      /\.kui-summary-row__body \{[^}]*padding: var\(--kui-space-xs\) var\(--kui-space-s\);/,
    );
    expect(row).toContain('100% - remify(384px)');
    // Only a row that opts into a { default, narrow } title budget is a
    // query container (KF-WC3YC4); every other row stays a plain block.
    expect(
      [
        ...row
          .replace(/\/\*[\s\S]*?\*\//g, '')
          .matchAll(/([^{}]*)\{[^}]*\bcontainer(?:-type)?:\s/g),
      ].map((match) => match[1]!.trim()),
    ).toEqual(['.kui-summary-row[data-title-lines="responsive"]']);
    // …is the header's, at the same width.
    expect(header).toContain(
      '--_kui-list-header-leading-edge: var(--kui-space-s);',
    );
    expect(header).toMatch(
      /@container \(max-width: remify\(384px\)\) \{[^@]*--_kui-list-header-leading-edge: var\(--kui-space-xs\);/,
    );
  });

  it('wraps plain-text ListHeader badge and status in its own escaped badges', () => {
    const header = asHtml(
      ListHeader({
        label: 'Purchases',
        badge: '3 lines <unpriced>',
        status: 'Needs review',
        indicatorTone: 'danger',
      }),
    );
    expect(header).toContain('data-has-badge="true"');
    expect(header.match(/data-component="badge"/g)).toHaveLength(2);
    expect(header).toContain('>3 lines &lt;unpriced&gt;</span>');
    expect(header).toContain('>Needs review</span>');
    expect(header).toContain('data-tone="danger"');
    const empty = asHtml(ListHeader({ label: 'Quiet', badge: '', status: '' }));
    expect(empty).toContain('data-has-badge="false"');
    expect(empty).not.toContain('data-component="badge"');
  });

  it('renders ListItemLink with native navigation and inert loading states', () => {
    const link = asHtml(
      ListItemLink({
        href: '/projects',
        label: 'Projects',
        description: 'All projects',
        icon,
        trailing: <span>12</span>,
        itemId: 'projects',
        selected: true,
        external: true,
        rootAttributes: { 'data-project-id': 'p1' },
      }),
    );
    expect(link).toContain('<a ');
    expect(link).toContain('class="kui-list-item"');
    expect(link).toContain('href="/projects"');
    expect(link).toContain('target="_blank"');
    expect(link).toContain('rel="noopener noreferrer"');
    expect(link).toContain('aria-label="Projects (opens in new tab)"');
    expect(link).toContain('aria-current="page"');
    expect(link).toContain('data-component="list-item-link"');
    expect(link).toContain('data-project-id="p1"');
    expect(link).toContain('kui-list-item__description">All projects');
    expect(link).toContain('kui-list-item__trailing"><span>12</span>');
    expect(link).not.toContain('data-action=');
    expect(link).not.toContain('aria-pressed=');

    const ordinary = asHtml(
      ListItemLink({
        href: '/projects',
        label: 'Long project name',
        accessibleLabel: 'Browse projects',
        title: 'Projects',
        multiline: true,
        multilineIconAlign: 'center',
        busy: true,
        status: 'Updating',
        density: 'spacious',
        divider: 'after',
        state: 'ready',
        className: 'project-link',
        tabIndex: 0,
        slot: 'navigation',
      }),
    );
    expect(ordinary).toContain('href="/projects"');
    expect(ordinary).not.toContain('target=');
    expect(ordinary).toContain('aria-label="Browse projects"');
    expect(ordinary).toContain('data-multiline="true"');
    expect(ordinary).toContain('data-icon-align="center"');
    expect(ordinary).toContain('data-busy="true"');
    expect(ordinary).toContain('aria-busy="true"');
    expect(ordinary).toContain('kui-list-item__status">Updating');
    expect(ordinary).toContain('tabindex="0"');
    expect(ordinary).toContain('slot="navigation"');

    const richLabel = asHtml(
      ListItemLink({
        href: '/projects',
        label: <strong>Projects</strong>,
        external: true,
      }),
    );
    expect(richLabel).toContain('<strong>Projects</strong>');
    expect(richLabel).not.toContain('aria-label=');

    const disabled = asHtml(
      ListItemLink({
        href: '/projects',
        label: 'Projects',
        external: true,
        disabled: true,
      }),
    );
    expect(disabled).not.toContain('href=');
    expect(disabled).not.toContain('target=');
    expect(disabled).toContain('aria-disabled="true"');
    expect(disabled).toContain('tabindex="-1"');
    expect(disabled).toContain('data-kui-disabled="true"');

    const placeholder = asHtml(
      ListItemLink({
        href: '/projects',
        label: 'Projects',
        external: true,
        placeholder: true,
      }),
    );
    expect(placeholder).not.toContain('href=');
    expect(placeholder).not.toContain('target=');
    expect(placeholder).toContain('aria-disabled="true"');
    expect(placeholder).toContain('aria-busy="true"');
    expect(placeholder).toContain('kui-skeleton');
  });

  it('normalizes ListHeader counts and keeps widened legacy badges safe', () => {
    const widened = (props: Record<string, unknown>) =>
      ListHeader(props as unknown as ListHeaderProps);
    const valid = asHtml(
      widened({
        label: 'Notes <unsafe>',
        count: 12,
        countLabel: '12 "notes" <unsafe>',
        badge: <span>Legacy</span>,
      }),
    );
    expect(valid).toContain('data-has-badge="false" data-has-count="true"');
    expect(valid).toContain(
      'aria-label="Notes &lt;unsafe&gt;, 12 &quot;notes&quot; &lt;unsafe&gt;"',
    );
    expect(valid).toContain('>Notes &lt;unsafe&gt;</h2>');
    expect(valid).toContain('aria-hidden="true">12</span>');
    expect(valid).not.toContain('Legacy');

    for (const count of [
      -1,
      1.5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.MAX_SAFE_INTEGER + 1,
      '4',
      null,
    ]) {
      const invalid = asHtml(
        widened({
          label: 'Invalid count',
          count,
          countLabel: 'invalid',
          badge: <span>{'<script>alert(1)</script>'}</span>,
        }),
      );
      expect(invalid, String(count)).toContain(
        'data-has-badge="true" data-has-count="false"',
      );
      expect(invalid, String(count)).toContain('data-component="badge"');
      expect(invalid, String(count)).not.toContain('aria-hidden="true"');
      expect(invalid, String(count)).toContain(
        '&lt;script&gt;alert(1)&lt;/script&gt;',
      );
      expect(invalid, String(count)).not.toContain('<script>alert(1)</script>');
    }

    const fallbackLabel = asHtml(
      widened({ label: 'Attachments', count: 3, countLabel: '' }),
    );
    expect(fallbackLabel).toContain('aria-label="Attachments, 3"');
  });

  it('insets a self-bordered control and bare text into a content region', () => {
    const control = asHtml(
      ListInsetControl({ children: <input type="search" /> }),
    );
    expect(control).toContain(
      'class="kui-list-inset-control" data-component="list-inset-control" data-sides="trbl"',
    );
    expect(control).toContain('<input type="search"');

    const multi = asHtml(
      ListInsetControl({ children: [icon, icon], className: 'extra' }),
    );
    expect(multi).toContain('class="kui-list-inset-control extra"');
    expect(asHtml(ListInsetControl({ children: icon, sides: 'rb' }))).toContain(
      'data-sides="rb"',
    );

    const text = asHtml(ListInsetText({ children: 'Sorted by name' }));
    expect(text).toContain(
      'class="kui-list-inset-text" data-component="list-inset-text" data-sides="trbl"',
    );
    expect(text).toContain('>Sorted by name</div>');

    const rich = asHtml(
      ListInsetText({ children: <span>Rich</span>, className: 'note' }),
    );
    expect(rich).toContain('class="kui-list-inset-text note"');
    expect(rich).toContain('<span>Rich</span>');

    const horizontal = asHtml(
      ListInsetText({ children: 'Tight', sides: 'rl', className: 'note' }),
    );
    expect(horizontal).toContain(
      'class="kui-list-inset-text note" data-component="list-inset-text"',
    );
    expect(horizontal).toContain('data-sides="rl"');
  });

  it('filters widened menu extension objects before rendering them', () => {
    const widenedItemRoot = {
      'data-command-color': '#123456',
      'data-Action': 'case-variant-action',
      'data-ITEM-ID': 'case-variant-item',
      'data-': 'malformed',
      'data-optional': undefined,
      role: 'menuitem',
      'aria-current': 'false',
      disabled: 'disabled',
    };
    const itemHtml = asHtml(
      ListItem({
        label: 'Projects',
        action: 'open',
        itemId: 'projects',
        selected: true,
        rootAttributes: widenedItemRoot,
      }),
    );

    expect(itemHtml).toContain('data-command-color="#123456"');
    expect(itemHtml).not.toContain('case-variant-action');
    expect(itemHtml).not.toContain('case-variant-item');
    expect(itemHtml).not.toContain('role="menuitem"');
    expect(itemHtml).not.toContain('data-="malformed"');
    document.body.innerHTML = itemHtml;
    const item = document.body.querySelector<HTMLButtonElement>(
      '[data-component="list-item"]',
    );
    expect(item?.getAttribute('data-action')).toBe('open');
    expect(item?.getAttribute('data-item-id')).toBe('projects');
    expect(item?.getAttribute('data-command-color')).toBe('#123456');
    expect(item?.getAttribute('role')).toBeNull();
    expect(item?.getAttribute('aria-current')).toBe('page');
    expect(item?.disabled).toBe(false);

    const widenedHeaderRoot = {
      'data-section-id': 'workspace',
      'data-ACTION': 'case-variant-root-action',
      'data-HAS-BADGE': 'true',
      'data-HAS-COUNT': 'true',
      'data-TOGGLE': 'false',
      role: 'menu',
    };
    const widenedTrigger = {
      'data-trigger-source': 'catalog',
      'data-Action': 'case-variant-trigger-action',
      popoverTarget: 'workspace-popover',
      popoverTargetAction: 'show' as const,
      'aria-controls': 'workspace-popover',
      'aria-haspopup': 'dialog' as const,
      role: 'menuitem',
      'aria-label': 'Injected label',
      'aria-expanded': 'true',
      disabled: 'disabled',
    };
    const headerHtml = asHtml(
      ListHeader({
        label: 'Workspace',
        action: 'add',
        actionLabel: 'Add Workspace',
        actionIcon: icon,
        rootAttributes: widenedHeaderRoot,
        triggerAttributes: widenedTrigger,
      }),
    );

    expect(headerHtml).toContain('data-section-id="workspace"');
    expect(headerHtml).toContain('data-trigger-source="catalog"');
    expect(headerHtml).toContain('popoverTarget="workspace-popover"');
    expect(headerHtml).toContain('popoverTargetAction="show"');
    expect(headerHtml).not.toContain('case-variant-root-action');
    expect(headerHtml).not.toContain('case-variant-trigger-action');
    expect(headerHtml).not.toContain('role="menu"');
    expect(headerHtml).not.toContain('role="menuitem"');
    expect(headerHtml).not.toContain('Injected label');
    document.body.innerHTML = headerHtml;
    const header = document.body.querySelector<HTMLElement>(
      '[data-component="list-header"]',
    );
    const trigger = header?.querySelector<HTMLButtonElement>('button');
    expect(header?.getAttribute('data-action')).toBeNull();
    expect(header?.getAttribute('data-toggle')).toBe('false');
    expect(header?.getAttribute('data-has-badge')).toBe('false');
    expect(header?.getAttribute('data-has-count')).toBe('false');
    expect(header?.getAttribute('role')).toBeNull();
    expect(trigger?.getAttribute('data-action')).toBe('add');
    expect(trigger?.getAttribute('data-trigger-source')).toBe('catalog');
    expect(trigger?.getAttribute('popovertarget')).toBe('workspace-popover');
    expect(trigger?.getAttribute('popovertargetaction')).toBe('show');
    expect(trigger?.getAttribute('aria-controls')).toBe('workspace-popover');
    expect(trigger?.getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger?.getAttribute('aria-label')).toBe('Add Workspace');
    expect(trigger?.getAttribute('role')).toBeNull();
    expect(trigger?.disabled).toBe(false);
  });

  it('renders sibling primary and trailing menu actions without nesting controls', () => {
    const widenedRootAttributes = {
      'data-file-kind': 'source',
      'data-Action': 'injected-root-action',
      role: 'menuitem',
    };
    const widenedTrailingAttributes = {
      'data-menu-source': 'repository',
      'data-Action': 'injected-trailing-action',
      popoverTarget: 'file-actions',
      popoverTargetAction: 'toggle' as const,
      'aria-controls': 'file-actions',
      'aria-haspopup': 'menu' as const,
      role: 'menuitem',
      'aria-label': 'Injected label',
      disabled: 'disabled',
    };
    const html = asHtml(
      ListActionRow({
        label: <span>src/main.ts</span>,
        description: 'Modified recently',
        status: 'Syncing',
        busy: true,
        density: 'compact',
        divider: 'after',
        icon,
        action: 'select-file',
        itemId: 'src/main.ts',
        pressed: true,
        accessibleLabel: 'Select src/main.ts',
        multiline: true,
        state: 'modified',
        trailingAction: 'open-file-actions',
        trailingActionLabel: 'Actions for src/main.ts',
        trailingActionIcon: icon,
        trailingActionVisibility: 'interaction',
        rootAttributes: widenedRootAttributes,
        trailingActionAttributes: widenedTrailingAttributes,
      }),
    );

    expect(html).toContain('data-component="list-action-row"');
    expect(html).toContain('data-file-kind="source"');
    expect(html).toContain('data-menu-source="repository"');
    expect(html).not.toContain('injected-root-action');
    expect(html).not.toContain('injected-trailing-action');
    expect(html).not.toContain('Injected label');
    expect(html).not.toContain('role="menuitem"');

    document.body.innerHTML = html;
    const root = document.body.querySelector<HTMLElement>(
      '[data-component="list-action-row"]',
    );
    const controls =
      root?.querySelectorAll<HTMLButtonElement>(':scope > button');
    const primary = controls?.[0];
    const trailing = controls?.[1];
    expect(root?.tagName).toBe('DIV');
    expect(root?.getAttribute('role')).toBeNull();
    expect(root?.getAttribute('data-action')).toBeNull();
    expect(root?.dataset.pressed).toBe('true');
    expect(root?.dataset.state).toBe('modified');
    expect(root?.dataset.density).toBe('compact');
    expect(root?.dataset.divider).toBe('after');
    expect(root?.dataset.busy).toBe('true');
    expect(root?.dataset.trailingVisibility).toBe('interaction');
    expect(root?.getAttribute('aria-busy')).toBe('true');
    expect(
      root?.querySelector('.kui-list-action-row__description')?.textContent,
    ).toBe('Modified recently');
    expect(
      root?.querySelector('.kui-list-action-row__status')?.textContent,
    ).toContain('Syncing');
    expect(controls).toHaveLength(2);
    expect(primary?.querySelector('button, a, [role="button"]')).toBeNull();
    expect(trailing?.querySelector('button, a, [role="button"]')).toBeNull();
    expect(primary?.dataset.action).toBe('select-file');
    expect(primary?.dataset.itemId).toBe('src/main.ts');
    expect(primary?.getAttribute('aria-label')).toBe('Select src/main.ts');
    expect(primary?.getAttribute('aria-pressed')).toBe('true');
    expect(primary?.getAttribute('aria-current')).toBeNull();
    expect(trailing?.dataset.action).toBe('open-file-actions');
    expect(trailing?.dataset.itemId).toBe('src/main.ts');
    expect(trailing?.getAttribute('aria-label')).toBe(
      'Actions for src/main.ts',
    );
    expect(trailing?.getAttribute('popovertarget')).toBe('file-actions');
    expect(trailing?.getAttribute('popovertargetaction')).toBe('toggle');
    expect(trailing?.getAttribute('aria-controls')).toBe('file-actions');
    expect(trailing?.getAttribute('aria-haspopup')).toBe('menu');
    expect(trailing?.getAttribute('role')).toBeNull();
    expect(trailing?.disabled).toBe(false);

    const independentlyDisabled = asHtml(
      ListActionRow({
        label: 'Unavailable Primary',
        action: 'select-disabled',
        disabled: true,
        trailingAction: 'available-actions',
        trailingActionLabel: 'Available actions',
        trailingActionIcon: icon,
      }),
    );
    document.body.innerHTML = independentlyDisabled;
    const disabledControls = document.body.querySelectorAll<HTMLButtonElement>(
      '[data-component="list-action-row"] > button',
    );
    expect(disabledControls[0]?.disabled).toBe(true);
    expect(disabledControls[1]?.disabled).toBe(false);

    const disabledTrailing = asHtml(
      ListActionRow({
        label: 'Available primary',
        action: 'select-available',
        selected: true,
        trailingAction: 'disabled-actions',
        trailingActionLabel: 'Disabled actions',
        trailingActionIcon: icon,
        trailingActionDisabled: true,
        trailingActionTitle: 'Actions unavailable',
      }),
    );
    expect(disabledTrailing).toContain('data-selected="true"');
    expect(disabledTrailing).toContain('aria-current="page"');
    expect(disabledTrailing).toContain('title="Actions unavailable" disabled');

    ListActionRow({
      label: 'Unsafe',
      action: 'safe',
      trailingAction: 'more',
      trailingActionLabel: 'More',
      trailingActionIcon: icon,
      // @ts-expect-error The noninteractive row root cannot own delegated actions.
      rootAttributes: { 'data-action': 'unsafe' },
    });
    ListActionRow({
      label: 'Unsafe',
      action: 'safe',
      trailingAction: 'more',
      trailingActionLabel: 'More',
      trailingActionIcon: icon,
      // @ts-expect-error The trailing action's accessible name is component-owned.
      trailingActionAttributes: { 'aria-label': 'unsafe' },
    });
  });

  it('renders generalized tabs with roving tabindex and optional close affordances', () => {
    const widenedRootAttributes = {
      'data-project-id': 'project-one',
      'data-Tab-Id': 'ignored-case-variant',
      'data-Action': 'unsafe-root-action',
      'data-Component': 'unsafe-component',
      'data-Selected': 'false',
      'data-Attention': 'false',
      'data-Drop-Target': 'false',
      'data-Name-Overflow': 'ellipsis',
      'data-Disabled': 'true',
      'data-Tab-Dragging': 'true',
      'data-Tab-Drop-Position': 'before',
      role: 'menuitem',
    };
    const selected = asHtml(
      TabBarItem({
        id: 'first',
        name: 'First',
        selected: true,
        attention: true,
        dropTarget: true,
        leading: icon,
        trailing: icon,
        closeIcon: <span data-custom-close-icon>×</span>,
        draggable: true,
        selectAction: 'pick',
        closeAction: 'dismiss',
        className: 'document',
        presentation: 'segmented',
        size: 'compact',
        labelMaxWidth: 144,
        nameOverflow: 'visible',
        rootAttributes: widenedRootAttributes,
      }),
    );
    expect(selected).toContain('data-selected="true"');
    expect(selected).toContain('data-attention="true"');
    expect(selected).toContain('data-drop-target="true"');
    expect(selected).toContain('data-name-overflow="visible"');
    expect(selected).toContain('draggable="true"');
    expect(selected).toContain(
      'data-presentation="segmented" data-size="compact"',
    );
    expect(selected).toContain(
      'style="--kui-tab-bar-item-label-max-width:144px"',
    );
    expect(selected).toContain('data-project-id="project-one"');
    expect(selected).toContain('data-tab-id="first"');
    expect(selected).not.toContain('ignored-case-variant');
    expect(selected).not.toContain('data-drop-target="false"');
    expect(selected).not.toContain('data-disabled="true"');
    expect(selected).not.toContain('data-name-overflow="ellipsis"');
    expect(selected).not.toContain('unsafe-root-action');
    expect(selected).not.toContain('unsafe-component');
    expect(selected).not.toContain('data-tab-dragging');
    expect(selected).not.toContain('data-tab-drop-position');
    expect(selected).not.toContain('role="menuitem"');
    expect(selected).toContain('data-action="dismiss"');
    expect(selected).toContain(
      'role="tab" aria-selected="true" aria-keyshortcuts="Delete Backspace Alt+Shift+ArrowLeft Alt+Shift+ArrowRight" data-action="pick"',
    );
    expect(selected).toContain('tabindex="0"');
    const host = document.createElement('div');
    host.innerHTML = selected;
    const selectedRoot = host.querySelector<HTMLElement>(
      '[data-component="tab-bar-item"]',
    )!;
    expect(selectedRoot.dataset.tabId).toBe('first');
    expect(selectedRoot.dataset.selected).toBe('true');
    expect(selectedRoot.dataset.attention).toBe('true');
    expect(selectedRoot.dataset.dropTarget).toBe('true');
    expect(selectedRoot.dataset.nameOverflow).toBe('visible');
    expect(selectedRoot.dataset.projectId).toBe('project-one');
    expect(selectedRoot.hasAttribute('data-action')).toBe(false);
    expect(selectedRoot.hasAttribute('role')).toBe(false);
    const closeIcon = selectedRoot.querySelector<HTMLElement>(
      '.kui-tab-bar-item__close-icon',
    )!;
    expect(closeIcon.getAttribute('aria-hidden')).toBe('true');
    expect(
      closeIcon.querySelector('[data-custom-close-icon]')?.textContent,
    ).toBe('×');
    const fixed = asHtml(
      TabBarItem({ id: 'fixed', name: 'Fixed', closable: false }),
    );
    expect(fixed).toContain('tabindex="-1"');
    expect(fixed).not.toContain('Close Fixed');
    const bar = asHtml(
      TabBar({
        id: 'work',
        label: 'Open work',
        leading: icon,
        trailing: icon,
        end: <span data-end-action>End</span>,
        allocation: 'fill',
        presentation: 'inspector',
        trailingPlacement: 'adjacent',
        children: [TabBarItem({ id: 'first', name: 'First', selected: true })],
      }),
    );
    expect(bar).toContain(
      'data-component="tab-bar" data-tab-bar-id="work" data-allocation="fill" data-presentation="inspector" data-trailing-placement="adjacent" aria-label="Open work"',
    );
    expect(bar).toContain(
      'class="kui-tab-bar__tabs" role="tablist" aria-label="Open work" data-kui-tab-list',
    );
    expect(bar).toContain('class="kui-tab-bar__leading"');
    expect(bar).toContain('class="kui-tab-bar__trailing"');
    expect(bar).toContain(
      'class="kui-tab-bar__end"><span data-end-action>End</span>',
    );
    const responsiveBar = asHtml(
      TabBar({
        id: 'reader',
        label: 'Reader tabs',
        presentation: 'segmented',
        iconOnlyAt: 'wide',
        children: [
          TabBarItem({
            id: 'overview',
            name: 'Overview',
            closable: false,
            presentation: 'segmented',
            leading: icon,
          }),
        ],
      }),
    );
    expect(responsiveBar).toContain('data-icon-only-at="wide"');
    // KF-YBD6XJ: a segmented strip is a pill unless it asks to be rounded;
    // other presentations never carry the shape.
    expect(responsiveBar).not.toContain('data-shape');
    const shaped = (presentation: 'segmented' | 'rail') =>
      asHtml(
        TabBar({
          id: 'shaped',
          label: 'Shaped',
          presentation,
          shape: 'rounded',
          children: [],
        }),
      );
    expect(shaped('segmented')).toContain('data-shape="rounded"');
    expect(shaped('rail')).not.toContain('data-shape');
    expect(responsiveBar).toContain(
      'class="kui-tab-bar-item__name">Overview</span>',
    );
    const iconOnly = asHtml(
      TabBarItem({
        id: 'icon',
        name: 'Activity',
        leading: icon,
        closable: false,
        presentation: 'icon-only',
      }),
    );
    expect(iconOnly).toContain('aria-label="Activity"');
    // KF-VQ1Z8H: a named, ellipsizing tab's label carries the sizing copy of
    // its name; icon-only, placeholder, and visible-name tabs never shrink.
    expect(responsiveBar).toContain(
      '<span class="kui-tab-bar-item__label" data-kui-tab-name="Overview"><span class="kui-tab-bar-item__name">Overview</span></span>',
    );
    expect(iconOnly).toContain('<span class="kui-tab-bar-item__label"><span');
    expect(iconOnly).not.toContain('data-kui-tab-name');
    for (const props of [
      { placeholder: true },
      { nameOverflow: 'visible' as const },
    ])
      expect(
        asHtml(TabBarItem({ id: 'n', name: 'Fixed', ...props })),
      ).not.toContain('data-kui-tab-name');
    expect(
      asHtml(TabBarItem({ id: 'p', name: 'Opening "A" & B', pending: true })),
    ).toContain('data-kui-tab-name="Opening &quot;A&quot; &amp; B"');
    expect(iconOnly).toContain(
      'class="kui-tab-bar-item__name" aria-hidden="true">Activity</span>',
    );

    TabBarItem({
      id: 'unsafe',
      name: 'Unsafe',
      // @ts-expect-error The noninteractive tab root cannot own delegated actions.
      rootAttributes: { 'data-action': 'unsafe' },
    });
    TabBarItem({
      id: 'unsafe',
      name: 'Unsafe',
      // @ts-expect-error Tab identity is component-owned.
      rootAttributes: { 'data-tab-id': 'unsafe' },
    });
    TabBarItem({
      id: 'unsafe',
      name: 'Unsafe',
      // @ts-expect-error Drag lifecycle state is wireTabBars-owned.
      rootAttributes: { 'data-tab-dragging': 'true' },
    });
    TabBarItem({
      id: 'unsafe',
      name: 'Unsafe',
      // @ts-expect-error Drop lifecycle state is wireTabBars-owned.
      rootAttributes: { 'data-tab-drop-position': 'before' },
    });
  });

  it('renders a semantic value table', () => {
    const plainRow = ValueTableRow({ label: 'Version', value: '4' });
    const iconRow = asHtml(
      ValueTableRow({
        label: 'Runtime',
        value: 'Kerf',
        icon,
        className: 'featured',
      }),
    );
    const values = asHtml(
      ValueTable({ label: 'Metadata', className: 'dense', children: plainRow }),
    );
    expect(values).toContain('class="kui-value-table dense"');
    expect(values).toContain('aria-label="Metadata"');
    expect(values).toContain('data-density="default"');
    expect(
      asHtml(
        ValueTable({
          label: 'Compact',
          density: 'compact',
          children: plainRow,
        }),
      ),
    ).toContain('data-density="compact"');
    expect(asHtml(plainRow)).toContain('data-has-icon="false"');
    expect(asHtml(plainRow)).not.toContain('kui-value-table__icon');
    expect(iconRow).toContain(
      'class="kui-value-table__row featured" data-has-icon="true"',
    );
    expect(iconRow).toContain('class="kui-value-table__icon"');
    expect(iconRow).toContain(
      '<span class="kui-value-table__label">Runtime</span>',
    );
  });

  it('exposes optional heading semantics for page/section titles', () => {
    // ToolbarText opts into role="heading" + aria-level via headingLevel.
    const plainText = asHtml(ToolbarText({ text: 'Section' }));
    expect(asHtml(ToolbarText({ text: 'Rail', size: 'xsmall' }))).toContain(
      'data-size="xsmall"',
    );
    expect(plainText).not.toContain('role="heading"');
    expect(plainText).not.toContain('aria-level');
    const heading = asHtml(
      ToolbarText({ text: 'Overview', size: 'large', headingLevel: 2 }),
    );
    expect(heading).toContain('role="heading"');
    expect(heading).toContain('aria-level="2"');
    expect(
      asHtml(
        ToolbarText({ text: 'Tickets', size: 'xlarge-fixed', headingLevel: 2 }),
      ),
    ).toContain('data-size="xlarge-fixed"');

    // Overflow: default is single-line + ellipsis (no wrap/ellipsis/max-lines attrs).
    const defaultOverflow = asHtml(
      ToolbarText({ text: 'Fits on one line or ellipsizes' }),
    );
    expect(defaultOverflow).not.toContain('data-wrap');
    expect(defaultOverflow).not.toContain('data-ellipsis');
    expect(defaultOverflow).not.toContain('data-max-lines');
    expect(defaultOverflow).not.toContain('data-fill');

    // fill: true emits the grow-into-free-space hook.
    expect(asHtml(ToolbarText({ text: 'Fill me', fill: true }))).toContain(
      'data-fill="true"',
    );

    const actionable = asHtml(
      ToolbarText({
        text: 'Edit this title',
        size: 'large',
        action: 'edit-title',
      }),
    );
    expect(actionable).toContain('<button type="button"');
    expect(actionable).toContain('data-action="edit-title"');
    expect(actionable).toContain('class="kui-toolbar-text__text"');
    expect(actionable).not.toContain('data-fill');
    expect(actionable).not.toContain('role="heading"');
    expect(actionable).toContain('</button>');
    const fillingAction = asHtml(
      ToolbarText({
        text: 'Edit',
        action: 'edit-title',
        fill: true,
        ellipsis: false,
        id: 'editable-title',
        slot: 'title',
      }),
    );
    expect(fillingAction).toContain('data-fill="true"');
    expect(fillingAction).toContain('data-ellipsis="false"');
    expect(fillingAction).toContain('id="editable-title"');
    expect(fillingAction).toContain('slot="title"');

    // ellipsis: false emits the hard-clip hook; wrap: true emits the wrap hook.
    expect(asHtml(ToolbarText({ text: 'Clip me', ellipsis: false }))).toContain(
      'data-ellipsis="false"',
    );
    expect(asHtml(ToolbarText({ text: 'Wrap me', wrap: true }))).toContain(
      'data-wrap="true"',
    );

    // maxLines only takes effect with wrap, and sets both the attribute and the CSS var.
    const capped = asHtml(
      ToolbarText({ text: 'Cap me', wrap: true, maxLines: 2 }),
    );
    expect(capped).toContain('data-wrap="true"');
    expect(capped).toContain('data-max-lines="2"');
    expect(capped).toContain('--kui-toolbar-text-max-lines:2');
    // maxLines without wrap is ignored (single line), and a non-positive value is dropped.
    expect(
      asHtml(
        ToolbarText({
          text: 'No wrap',
          maxLines: 3,
        } as unknown as Parameters<typeof ToolbarText>[0]),
      ),
    ).not.toContain('data-max-lines');
    expect(
      asHtml(ToolbarText({ text: 'Zero', wrap: true, maxLines: 0 })),
    ).not.toContain('data-max-lines');
  });

  it('renders labeled or decorative progress and generic feedback', () => {
    expect(
      asHtml(LoadingSpinner({ label: 'Loading', className: 'small' })),
    ).toContain('role="img" aria-label="Loading"');
    expect(asHtml(LoadingSpinner({}))).toContain('aria-hidden="true"');
    expect(asHtml(LoadingSpinner({}))).not.toContain('data-size=');
    expect(asHtml(LoadingSpinner({ size: 's' }))).toContain('data-size="s"');
    expect(asHtml(LoadingSpinner({ size: 16.8 }))).toContain(
      '--_kui-loading-spinner-size:1.05rem',
    );
    expect(asHtml(LoadingSpinner({}))).not.toContain('style=');
    expect(
      asHtml(LoadingSpinner({ color: uiColor('warning-on-quiet') })),
    ).toContain('style="color:var(--kui-color-warning-on-quiet)"');
    expect(
      asHtml(LoadingSpinner({ size: 's', color: uiColor('text-quiet') })),
    ).toContain(
      'style="--_kui-loading-spinner-size:1rem;color:var(--kui-color-text-quiet)"',
    );
    expect(() => LoadingSpinner({ size: 0 })).toThrow(RangeError);
    expect(() => LoadingSpinner({ size: Number.POSITIVE_INFINITY })).toThrow(
      RangeError,
    );
    expect(() => LoadingSpinner({ size: 'huge' as 's' })).toThrow(RangeError);
    const banner = asHtml(
      StateBanner({
        title: 'Offline',
        detail: 'Reconnect',
        badge: '3',
        icon,
        action: icon,
        tone: 'danger',
        urgency: 'alert',
        className: 'network',
      }),
    );
    expect(banner).toContain(
      'data-tone="danger" data-copy-layout="inline" data-action-placement="trailing"',
    );
    expect(banner).toContain('role="alert" aria-live="assertive"');
    expect(banner).toContain(
      'data-component="badge" data-tone="danger" data-appearance="solid" data-shape="pill" data-size="compact">3</span>',
    );
    expect(banner).toContain(
      'class="kui-state-banner__detail"><span>Reconnect</span></span>',
    );
    expect(asHtml(StateBanner({ title: 'Ready' }))).toContain(
      'data-tone="info" data-copy-layout="inline" data-action-placement="trailing"',
    );
    const keyedBanner = asHtml(
      StateBanner({
        title: 'Prepared',
        rootAttributes: {
          'data-key': 'prepared',
          'data-state': 'ready',
          'data-tone': 'danger',
          'data-component': 'other',
        } as unknown as StateBannerProps['rootAttributes'],
      }),
    );
    expect(keyedBanner).toContain('data-key="prepared"');
    expect(keyedBanner).toContain('data-state="ready"');
    expect(keyedBanner).toContain('data-component="state-banner"');
    expect(keyedBanner).toContain('data-tone="info"');
    expect(keyedBanner).not.toContain('data-tone="danger"');
    expect(
      asHtml(
        StateBanner({
          title: 'Review',
          detail: 'Details',
          copyLayout: 'stacked',
          actionPlacement: 'below',
          action: icon,
        }),
      ),
    ).toContain('data-copy-layout="stacked" data-action-placement="below"');
    const card = asHtml(StateBanner({ title: 'Card', dividerSides: 't' }));
    expect(card).toContain('data-presentation="card"');
    expect(card).not.toContain('divider-sides');
    expect(
      asHtml(StateBanner({ title: 'Strip', presentation: 'strip' })),
    ).toContain('data-presentation="strip" divider-sides="b"');
    expect(
      asHtml(
        StateBanner({
          title: 'Strip',
          presentation: 'strip',
          dividerSides: 'tb',
        }),
      ),
    ).toContain('divider-sides="tb"');
    expect(
      asHtml(
        StateBanner({
          title: 'Strip',
          presentation: 'strip',
          dividerSides: '',
        }),
      ),
    ).not.toContain('divider-sides');
    for (const tone of [
      'neutral',
      'info',
      'pop',
      'success',
      'warning',
      'danger',
    ] as const) {
      expect(asHtml(StateBanner({ title: tone, tone }))).toContain(
        `data-tone="${tone}"`,
      );
    }
    const empty = asHtml(
      EmptyState({
        title: 'No results',
        detail: 'Try again',
        icon,
        action: icon,
      }),
    );
    expect(empty).toContain(
      'data-busy="false" role="status" aria-busy="false"',
    );
    const withSecondary = asHtml(
      EmptyState({
        title: 'Project unavailable',
        action: icon,
        secondaryContent: Disclosure({
          title: 'Technical Details',
          children: 'Could not load the project.',
          open: true,
        }),
      }),
    );
    expect(withSecondary).toContain('kui-empty-state__secondary');
    expect(withSecondary).toContain('Technical Details');
    expect(withSecondary).toContain('kui-disclosure');
    expect(asHtml(EmptyState({ title: 'Loading', busy: true }))).toContain(
      'kui-loading-spinner',
    );
  });

  it('renders grouped and ungrouped Select choices without registering elements', () => {
    const grouped = asHtml(
      Select({
        name: 'mode',
        value: 'balanced',
        label: 'Mode',
        choices: [
          { value: 'auto', label: 'Auto' },
          {
            value: 'balanced',
            label: 'Balanced',
            icon: Check,
            iconName: 'check',
            color: uiColor('success-on-quiet'),
            group: 'Recommended',
          },
          {
            value: 'manual',
            label: 'Manual',
            icon: Folder,
            group: 'Other',
            separatorBefore: true,
          },
        ],
        fitMenu: true,
        presentation: 'toolbar-borderless',
        size: 'compact',
        triggerWidth: 'fit-content',
        selectedPresentation: 'icon-only',
        focusRingOwner: 'group',
        labelMaxWidth: 120,
        maxTriggerWidth: rem(10),
        minTriggerWidth: rem(5),
        renderSelected: (choice) => <strong>{choice.label}</strong>,
      }),
    );
    expect(grouped).toContain(
      'kui-select--custom-selected kui-select--fit-menu',
    );
    expect(grouped).toContain(
      'data-presentation="toolbar-borderless" data-size="compact" data-trigger-width="fit-content" data-trigger-max="" data-trigger-min="" data-selected-presentation="icon-only" data-focus-ring-owner="group"',
    );
    expect(grouped).toContain(
      'style="--kui-select-label-max-width:120px;--_kui-select-trigger-max:10rem;--_kui-select-trigger-min:5rem"',
    );
    expect(grouped).toContain('role="group" aria-label="Recommended"');
    const roundIcon = asHtml(
      Select({
        name: 'round-icon',
        value: 'quiet',
        ariaLabel: 'Workspace Sort',
        selectedPresentation: 'icon-only',
        caret: false,
        choices: [{ value: 'quiet', label: 'Quiet', icon: Check }],
      }),
    );
    expect(roundIcon).toContain('data-caret="false"');
    const customRoundIcon = asHtml(
      Select({
        name: 'custom-round-icon',
        value: 'quiet',
        ariaLabel: 'Workspace Sort',
        selectedPresentation: 'icon-only',
        caret: false,
        renderSelected: () => <strong>Sort icon</strong>,
        choices: [{ value: 'quiet', label: 'Quiet', icon: Check }],
      }),
    );
    expect(customRoundIcon).toContain('kui-select--custom-selected');
    expect(customRoundIcon).toContain('data-caret="false"');
    expect(customRoundIcon).toContain('kui-select__custom-selected');
    // "Manual" opens the separated "Other" group, whose border is already the
    // separator, so its separatorBefore must not add a second divider.
    expect(grouped).not.toContain('kui-select__separator');
    const divided = asHtml(
      Select({
        name: 'divided',
        value: 'a',
        label: 'Divided',
        choices: [
          { value: 'first', label: 'First', separatorBefore: true },
          { value: 'a', label: 'A', group: 'Group' },
          { value: 'b', label: 'B', group: 'Group', separatorBefore: true },
        ],
      }),
    );
    // Only the within-group divider renders: before "B", not before the
    // menu's first choice.
    expect(divided.match(/class="kui-select__separator"/g)).toHaveLength(1);
    expect(divided).toMatch(
      /<div class="kui-select__separator" role="separator"><\/div><div class="kui-select__option" role="option" tabindex="-1" data-value="b"/,
    );
    // The root is the form-associated kui-select element, not wa-select.
    expect(divided).toMatch(/^<kui-select class="kui-select" /);
    expect(divided).not.toContain('<wa-');
    expect(grouped).toContain('<strong>Balanced</strong>');
    expect(grouped).toContain('class="kui-select__custom-selected-content"');
    expect(grouped).toContain(
      '<span class="kui-select__icon" style="color:var(--kui-color-success-on-quiet)" aria-hidden="true">',
    );
    const plain = asHtml(
      Select({
        name: 'plain',
        value: 'one',
        ariaLabel: 'Plain',
        placeholderText: 'Choose',
        hint: 'Choose the primary option.',
        disabled: true,
        choices: [{ value: 'one', label: 'One', icon: Plus }],
      }),
    );
    expect(plain).toContain(
      'aria-label="Plain" aria-description="Choose the primary option." disabled',
    );
    expect(plain).toContain('<kui-select class="kui-select"');
    expect(plain).toMatch(/ disabled><button/);
    const invalid = asHtml(
      Select({
        name: 'project',
        label: 'Project',
        value: '',
        choices: [],
        hint: 'Optional until published.',
        error: 'Choose a project.',
      }),
    );
    expect(invalid).toContain('data-invalid=""');
    expect(invalid).toContain('aria-invalid="true"');
    expect(invalid).toContain(
      'aria-description="Optional until published. Choose a project."',
    );
    expect(invalid).toContain(
      'class="kui-select__error">Choose a project.</span>',
    );
    const title = asHtml(
      Select({
        name: 'view',
        value: 'queue',
        ariaLabel: 'Ticket View',
        presentation: 'title',
        focusRingInset: true,
        choices: [{ value: 'queue', label: 'Queue' }],
      }),
    );
    expect(title).toContain('data-presentation="title"');
    expect(title).toContain('data-focus-ring-inset="true"');
    // The chosen choice's icon leads the trigger; every option keeps its own.
    expect(
      plain.match(/class="kui-select__icon kui-select__icon--selected"/g),
    ).toHaveLength(1);
    expect(plain.match(/class="kui-select__icon"/g)).toHaveLength(1);
    expect(plain).toContain('data-lucide="one"');
    expect(
      asHtml(
        Select({
          name: 'none',
          value: 'missing',
          ariaLabel: 'No selected choice',
          choices: [{ value: 'one', label: 'One' }] as SelectChoice[],
        }),
      ),
    ).not.toContain('kui-select__icon');
    const onlyGrouped = asHtml(
      Select({
        name: 'grouped',
        value: 'plain',
        ariaLabel: 'Grouped choices',
        choices: [{ value: 'plain', label: 'Plain', group: 'Only' }],
      }),
    );
    expect(onlyGrouped).toContain('class="kui-select__group" role="group"');
    expect(
      asHtml(
        Select({
          name: 'loading',
          value: 'one',
          ariaLabel: 'Loading choice',
          choices: [{ value: 'one', label: 'One' }],
          placeholder: true,
          presentation: 'title',
          focusRingInset: true,
          triggerWidth: 'fill',
        }),
      ),
    ).toContain(
      'data-presentation="title" data-size="default" data-trigger-width="fill"',
    );
  });

  it('publishes an inline Select trigger around custom selected content', () => {
    const html = asHtml(
      Select({
        name: 'status',
        value: 'open',
        ariaLabel: 'Status',
        presentation: 'inline',
        caret: false,
        choices: [{ value: 'open', label: 'Open' }],
        renderSelected: (choice) => <strong>{choice.label}</strong>,
      }),
    );
    expect(html).toContain('data-presentation="inline"');
    expect(html).toContain('data-caret="false"');
    expect(html).toContain('kui-select--custom-selected');
    expect(html).toContain('<strong>Open</strong>');
    expect(html).toContain('role="option"');
  });

  it('renders disabled Select choices and opt-in multiple actions', () => {
    const multiple = asHtml(
      Select({
        name: 'types',
        multiple: true,
        value: ['files'],
        label: 'Item Types',
        choices: [
          { value: 'files', label: 'Files' },
          {
            value: 'browsers',
            label: 'Web Browsers',
            disabled: true,
            disabledReason: 'Not yet supported',
          },
        ],
        selectAllLabel: 'Select all',
        clearLabel: 'Clear',
      }),
    );
    expect(multiple).toContain(
      'data-value="browsers" aria-selected="false" aria-disabled="true" title="Not yet supported"',
    );
    expect(multiple).toContain('aria-multiselectable="true"');
    expect(multiple).toContain('data-select-action="all"');
    expect(multiple).toContain('data-select-action="clear"');
    expect(multiple).toContain('role="group" aria-label="Item Types"');
    const single = asHtml(
      Select({
        name: 'type',
        value: 'files',
        label: 'Item type',
        choices: [{ value: 'files', label: 'Files' }],
      }),
    );
    expect(single).not.toContain('kui-select__actions');
  });

  it('renders one-sided Select footers, derived icon names, and a caretless placeholder', () => {
    const footer = (props: { selectAllLabel?: string; clearLabel?: string }) =>
      asHtml(
        Select({
          name: 'types',
          multiple: true,
          value: [],
          ariaLabel: 'Types',
          choices: [{ value: 'a', label: 'Big Files', icon: Plus }],
          ...props,
        }),
      );
    const all = footer({ selectAllLabel: 'All' });
    expect(all).toContain('data-select-action="all"');
    expect(all).not.toContain('data-select-action="clear"');
    expect(all).toContain('data-lucide="big-files"');
    const clear = footer({ clearLabel: 'Clear' });
    expect(clear).toContain('data-select-action="clear"');
    expect(clear).not.toContain('data-select-action="all"');
    const loading = asHtml(
      Select({
        name: 'loading',
        value: 'a',
        ariaLabel: 'Loading',
        caret: false,
        placeholder: true,
        choices: [{ value: 'a', label: 'A' }],
      }),
    );
    expect(loading).toContain('kui-select__placeholder-box');
    expect(loading).not.toContain('kui-select__caret');
  });

  it('renders a multiple Select as selected options without a single value or selected icon', () => {
    const host = document.createElement('div');
    host.innerHTML = asHtml(
      Select<'bug' | 'docs' | 'design'>({
        name: 'labels',
        multiple: true,
        value: ['design', 'bug'],
        label: 'Labels',
        placeholderText: 'No labels',
        choices: [
          { value: 'bug', label: 'Bug', icon: Circle },
          { value: 'docs', label: 'Docs' },
          { value: 'design', label: 'Design' },
        ],
      }),
    );
    const select = host.querySelector('kui-select')!;
    expect(select.hasAttribute('multiple')).toBe(true);
    // The value attribute holds one string; the options carry the value.
    expect(select.hasAttribute('value')).toBe(false);
    expect(select.getAttribute('name')).toBe('labels');
    const chosen = (root: Element) =>
      [...root.querySelectorAll('[role="option"][aria-selected="true"]')].map(
        (option) => option.getAttribute('data-value'),
      );
    expect(chosen(select)).toEqual(['bug', 'design']);
    expect(select.querySelector('.kui-select__value')!.textContent).toBe(
      'Bug, Design',
    );
    // Only option icons; no leading selected-choice icon on the trigger.
    expect(select.querySelector('.kui-select__icon--selected')).toBe(null);
    expect(select.getAttribute('data-selected-presentation')).toBe('label');

    const empty = document.createElement('div');
    empty.innerHTML = asHtml(
      Select({
        name: 'labels',
        multiple: true,
        value: [],
        ariaLabel: 'Labels',
        placeholderText: 'No labels',
        choices: [{ value: 'bug', label: 'Bug' }],
      }),
    );
    expect(chosen(empty)).toEqual([]);
    const emptyValue = empty.querySelector('.kui-select__value')!;
    expect(emptyValue.getAttribute('data-placeholder')).toBe('true');
    expect(emptyValue.textContent).toBe('No labels');

    const single = document.createElement('div');
    single.innerHTML = asHtml(
      Select({
        name: 'state',
        value: 'bug',
        ariaLabel: 'State',
        choices: [{ value: 'bug', label: 'Bug' }],
      }),
    );
    const singleSelect = single.querySelector('kui-select')!;
    expect(singleSelect.hasAttribute('multiple')).toBe(false);
    expect(singleSelect.getAttribute('value')).toBe('bug');
    expect(chosen(singleSelect)).toEqual(['bug']);
  });

  it('renders a multiple icon-only Select as a fixed trigger icon, a count badge, and a name that ends with the summary', () => {
    const render = (value: readonly ('bug' | 'docs' | 'design')[]) => {
      const host = document.createElement('div');
      host.innerHTML = asHtml(
        Select<'bug' | 'docs' | 'design'>({
          name: 'label-filter',
          multiple: true,
          value,
          ariaLabel: 'Filter by Label',
          presentation: 'toolbar-borderless',
          selectedPresentation: 'icon-only',
          triggerIcon: <LucideIcon icon={Circle} name="funnel" />,
          choices: [
            { value: 'bug', label: 'Bug', icon: Check },
            { value: 'docs', label: 'Docs' },
            { value: 'design', label: 'Design' },
          ],
        }),
      );
      return host.querySelector('kui-select')!;
    };
    const select = render(['design', 'bug']);
    expect(select.getAttribute('data-selected-presentation')).toBe('icon-only');
    expect(select.hasAttribute('multiple')).toBe(true);
    const trigger = select.querySelector('.kui-select__trigger')!;
    // The trigger icon names the menu; no chosen option's icon leads.
    const icons = trigger.querySelectorAll('.kui-select__icon');
    expect(icons).toHaveLength(1);
    expect(icons[0]!.classList.contains('kui-select__trigger-icon')).toBe(true);
    expect(icons[0]!.querySelector('svg')!.getAttribute('data-lucide')).toBe(
      'funnel',
    );
    // The count is decorative; the accessible name carries the summary.
    const count = trigger.querySelector('[data-component="badge"]')!;
    expect(count.getAttribute('aria-hidden')).toBe('true');
    expect(count.textContent).toBe('2');
    expect(trigger.getAttribute('aria-label')).toBe(
      'Filter by Label: Bug, Design',
    );
    expect(trigger.querySelector('.kui-select__value')!.textContent).toBe('');
    expect(select.querySelector('.kui-select__label')).toBe(null);

    // Nothing chosen: no count badge, and the bare name.
    const none = render([]);
    expect(none.querySelector('[data-component="badge"]')).toBe(null);
    expect(
      none.querySelector('.kui-select__trigger')!.getAttribute('aria-label'),
    ).toBe('Filter by Label');
    // The count ignores values that match no choice.
    expect(
      render(['bug', 'missing' as 'bug']).querySelector(
        '[data-component="badge"]',
      )!.textContent,
    ).toBe('1');
  });

  it('forwards Select names to the internal label contract without showing ariaLabel-only labels', () => {
    const render = (
      name: { label: string; ariaLabel?: string } | { ariaLabel: string },
      custom = false,
    ) => {
      const host = document.createElement('div');
      host.innerHTML = asHtml(
        Select({
          name: 'named',
          value: 'one',
          choices: [{ value: 'one', label: 'One' }],
          ...name,
          ...(custom
            ? {
                renderSelected: (choice: SelectChoice) => (
                  <strong>{choice.label}</strong>
                ),
              }
            : {}),
        }),
      );
      return host.querySelector('kui-select')!;
    };
    const name = (select: Element) =>
      select.querySelector('.kui-select__trigger')!.getAttribute('aria-label');
    const shown = (select: Element) =>
      select.querySelector('.kui-select__label')?.textContent ?? null;
    for (const custom of [false, true]) {
      const hidden = render({ ariaLabel: 'Project' }, custom);
      expect(name(hidden)).toBe('Project');
      expect(shown(hidden)).toBe(null);
      expect(hidden.getAttribute('value')).toBe('one');
      const visible = render({ label: 'Visible project' }, custom);
      expect(name(visible)).toBe('Visible project');
      expect(shown(visible)).toBe('Visible project');
      const both = render(
        { label: 'Visible project', ariaLabel: 'Fallback' },
        custom,
      );
      expect(name(both)).toBe('Visible project');
      expect(shown(both)).toBe('Visible project');
      const empty = render({ label: '', ariaLabel: 'Fallback' }, custom);
      expect(name(empty)).toBe('Fallback');
      expect(shown(empty)).toBe(null);
    }
  });

  it('renders controlled segmented choices with stable action and presentation hooks', () => {
    const control = asHtml(
      SegmentedControl({
        id: 'inspector-section',
        label: 'Inspector Section',
        value: 'activity',
        action: 'choose-section',
        appearance: 'outlined',
        shape: 'pill',
        size: 'small',
        layout: 'equal',
        className: 'scoped-palette',
        choices: [
          { value: 'summary', label: 'Summary' },
          {
            value: 'activity',
            label: 'Activity',
            content: <strong>Recent Activity</strong>,
            title: 'Show recent activity',
          },
          { value: 'files', label: 'Files', disabled: true },
        ],
      }),
    );
    expect(control).toContain('class="kui-segmented-control scoped-palette"');
    expect(control).toContain(
      'data-segmented-control-id="inspector-section" data-value="activity" data-appearance="outlined" data-shape="pill" data-size="compact" data-layout="equal" role="group" aria-label="Inspector Section"',
    );
    expect(control).toContain(
      'data-action="choose-section" data-segment-value="summary" data-selected="false" aria-label="Summary" aria-pressed="false"',
    );
    expect(control).toContain(
      'data-segment-value="activity" data-selected="true" aria-label="Activity" aria-pressed="true" title="Show recent activity"',
    );
    expect(control).toContain('<strong>Recent Activity</strong>');
    expect(control).toContain(
      'data-segment-value="files" data-selected="false" aria-label="Files" aria-pressed="false" disabled tabindex="0"',
    );
    const defaults = asHtml(
      SegmentedControl({
        id: 'mode',
        label: 'Mode',
        value: 'one',
        choices: [{ value: 'one', label: 'One' }],
      }),
    );
    expect(defaults).toContain('data-action="select-segment"');
    expect(defaults).toContain(
      'data-appearance="filled" data-shape="rounded" data-size="default" data-layout="content"',
    );
    expect(defaults).toContain('<span>One</span>');
    expect(defaults).not.toContain('aria-disabled');
    expect(defaults).not.toContain('data-kui-disabled');
  });

  it('pins a decorative corner badge on a SegmentedControl choice, hidden at 0 and capped at badgeMax (KF-170258)', () => {
    const icon = LucideIcon({ icon: Check, name: 'check' });
    const render = (
      choice: Partial<
        Parameters<typeof SegmentedControl>[0]['choices'][number]
      >,
      extra: { placeholder?: boolean; disabled?: boolean } = {},
    ) => {
      const host = document.createElement('div');
      host.innerHTML = asHtml(
        SegmentedControl({
          id: 'view',
          label: 'View Mode',
          value: 'list',
          appearance: 'toolbar',
          ...extra,
          choices: [
            { value: 'list', label: 'List View', content: icon },
            {
              value: 'workers',
              label: 'Workers View, 2 live',
              content: icon,
              ...choice,
            },
          ],
        }),
      );
      const items = host.querySelectorAll<HTMLButtonElement>(
        '.kui-segmented-control__item',
      );
      return {
        item: items[1]!,
        badge: items[1]!.querySelector<HTMLElement>(':scope > .kui-badge'),
        others: items[0]!.querySelectorAll('.kui-badge').length,
      };
    };
    const two = render({ badge: 2 });
    expect(two.badge?.textContent).toBe('2');
    expect(two.badge?.dataset).toMatchObject({
      tone: 'danger',
      appearance: 'solid',
      size: 'compact',
      placement: 'corner',
    });
    expect(two.badge?.getAttribute('aria-hidden')).toBe('true');
    expect(two.others).toBe(0);
    // The badge stays out of the caller's accessible name.
    expect(two.item.getAttribute('aria-label')).toBe('Workers View, 2 live');
    expect(render({ badge: 2, badgeTone: 'info' }).badge?.dataset.tone).toBe(
      'info',
    );
    const badgePalette = {
      fill: fillColor('#ffcc00'),
      foreground: foregroundColor('#1a1a1a'),
    };
    expect(
      render({
        badge: 2,
        badgeTone: 'warning',
        badgePalette,
      }).badge?.getAttribute('style'),
    ).toBe('--_kui-badge-fill-solid:#ffcc00;--_kui-badge-on-solid:#1a1a1a');
    expect(render({ badge: 0, badgePalette }).badge).toBeNull();
    // 0 (or less) and empty text render no badge at all.
    expect(render({ badge: 0 }).badge).toBeNull();
    expect(render({ badge: -1 }).badge).toBeNull();
    expect(render({ badge: '' }).badge).toBeNull();
    expect(render({}).badge).toBeNull();
    // A count past badgeMax (default 99) collapses to "{max}+".
    expect(render({ badge: 99 }).badge?.textContent).toBe('99');
    expect(render({ badge: 128 }).badge?.textContent).toBe('99+');
    expect(render({ badge: 12, badgeMax: 9 }).badge?.textContent).toBe('9+');
    // Short text is shown as given.
    expect(render({ badge: 'New', badgeMax: 1 }).badge?.textContent).toBe(
      'New',
    );
    // `true` is a decorative dot.
    const dot = render({
      badge: true,
      badgeTone: 'warning',
      badgePalette,
    }).badge;
    expect(dot?.hasAttribute('style')).toBe(false);
    expect(dot?.dataset).toMatchObject({
      size: 'dot',
      tone: 'warning',
      placement: 'corner',
    });
    expect(dot?.textContent).toBe('');
    // A disabled choice keeps its count; a loading placeholder shows none,
    // since the count is live data it does not have yet.
    expect(render({ badge: 2 }, { disabled: true }).badge?.textContent).toBe(
      '2',
    );
    expect(render({ badge: 2 }, { placeholder: true }).badge).toBeNull();
  });

  it('disables a whole SegmentedControl while keeping its selection visible', () => {
    const host = document.createElement('div');
    const render = (extra: { placeholder?: boolean } = {}) => {
      host.innerHTML = asHtml(
        SegmentedControl({
          id: 'range',
          label: 'Range',
          value: 'week',
          disabled: true,
          ...extra,
          choices: [
            { value: 'day', label: 'Day' },
            { value: 'week', label: 'Week' },
            { value: 'month', label: 'Month', disabled: true },
          ],
        }),
      );
      return {
        root: host.querySelector<HTMLElement>('.kui-segmented-control')!,
        items: [
          ...host.querySelectorAll<HTMLButtonElement>(
            '.kui-segmented-control__item',
          ),
        ],
      };
    };
    const { root, items } = render();
    expect(root.getAttribute('aria-disabled')).toBe('true');
    expect(root.dataset.disabled).toBe('true');
    // Every segment is disabled and carries the dimmed author-disabled tone.
    expect(items.map((item) => item.disabled)).toEqual([true, true, true]);
    expect(items.map((item) => item.dataset.kuiDisabled)).toEqual([
      'true',
      'true',
      'true',
    ]);
    // Unlike a placeholder, the selection stays visible.
    expect(items.map((item) => item.getAttribute('aria-pressed'))).toEqual([
      'false',
      'true',
      'false',
    ]);
    // A loading placeholder of a disabled control selects nothing and stays
    // dimmed, as a disabled ListItem's placeholder does.
    const loading = render({ placeholder: true });
    expect(
      loading.items.map((item) => item.getAttribute('aria-pressed')),
    ).toEqual(['false', 'false', 'false']);
    expect(
      loading.items.every((item) => item.dataset.kuiDisabled === 'true'),
    ).toBe(true);
  });

  it('clamps and describes horizontal, vertical, and collapsed resizable regions', () => {
    expect(clampRegionSize(10.6, 20, 50)).toBe(20);
    expect(clampRegionSize(80, 20, 50)).toBe(50);
    expect(clampRegionSize(31.7, 20, 50)).toBe(32);
    expect(resizeRegionFromPointer(100, 12, 'end')).toBe(112);
    expect(resizeRegionFromPointer(100, 12, 'start')).toBe(88);
    const horizontal = asHtml(
      ResizableRegion({
        id: 'sidebar',
        label: 'Sidebar',
        size: 240,
        min: 180,
        max: 400,
        responsiveFillAt: 'narrow',
        handleIcon: <span data-custom-handle-icon>⋮</span>,
        children: icon,
      }),
    );
    expect(horizontal).toContain(
      'data-axis="horizontal" data-edge="end" data-collapsed="false"',
    );
    expect(horizontal).toContain('data-responsive-fill-at="narrow"');
    expect(horizontal).toContain(
      'aria-orientation="vertical" aria-valuemin="180" aria-valuemax="400" aria-valuenow="240"',
    );
    const host = document.createElement('div');
    host.innerHTML = horizontal;
    const handleIcon = host.querySelector<HTMLElement>(
      '.kui-resizable-region__handle-icon',
    )!;
    expect(handleIcon.getAttribute('aria-hidden')).toBe('true');
    expect(
      handleIcon.querySelector('[data-custom-handle-icon]')?.textContent,
    ).toBe('⋮');
    const vertical = asHtml(
      ResizableRegion({
        id: 'drawer',
        label: 'Drawer',
        size: 220,
        min: 120,
        max: 500,
        axis: 'vertical',
        edge: 'start',
        collapsed: true,
        transitioning: true,
        separator: 'hidden',
        collapseMotion: 'fade-slide',
        contentOverflow: 'visible',
        presentation: 'overlay',
        restoreControl: <button>Show drawer</button>,
        children: icon,
      }),
    );
    expect(vertical).toContain(
      'data-axis="vertical" data-edge="start" data-collapsed="true" data-transitioning="true"',
    );
    expect(vertical).toContain('aria-orientation="horizontal"');
    expect(vertical).toContain('aria-valuemin="0"');
    expect(vertical).toContain('aria-valuenow="0"');
    expect(vertical).toContain('data-separator="hidden"');
    expect(vertical).toContain('data-collapse-motion="fade-slide"');
    expect(vertical).toContain('data-content-overflow="visible"');
    expect(vertical).toContain('data-presentation="overlay"');
    expect(vertical).toContain(
      'class="kui-resizable-region__restore" data-region-restore="drawer" data-position="bottom-end" data-placement="corner"',
    );
    expect(
      asHtml(
        ResizableRegion({
          id: 'inline-drawer',
          label: 'Inline drawer',
          size: 220,
          min: 120,
          max: 500,
          collapsed: true,
          restoreControl: <button>Restore</button>,
          restorePlacement: 'inline',
          restorePosition: 'top-end',
          children: icon,
        }),
      ),
    ).toContain('data-position="top-end" data-placement="inline"');
    expect(vertical).toContain('tabindex="-1"');
    // A collapsed region leaves the accessibility tree whole: the labeled
    // region is inert and aria-hidden (no empty landmark stays behind), its
    // content stays inert as before, and the restore control sits outside.
    const collapsedHost = document.createElement('div');
    collapsedHost.innerHTML = vertical;
    const collapsedRegion = collapsedHost.querySelector<HTMLElement>(
      '[data-component="resizable-region"]',
    )!;
    const collapsedContent = collapsedHost.querySelector<HTMLElement>(
      '.kui-resizable-region__content',
    )!;
    expect(collapsedRegion.hasAttribute('inert')).toBe(true);
    expect(collapsedRegion.getAttribute('aria-hidden')).toBe('true');
    expect(collapsedContent.hasAttribute('inert')).toBe(true);
    expect(
      collapsedHost
        .querySelector('[data-region-restore="drawer"]')!
        .closest('[inert], [aria-hidden="true"]'),
    ).toBe(null);
    expect(host.querySelector('[inert]')).toBe(null);
    const hidden = asHtml(
      ResizableRegion({
        id: 'replacement',
        label: 'Responsive replacement',
        size: 200,
        min: 100,
        max: 300,
        presentation: 'hidden',
        restoreControl: <button>Suppressed</button>,
        children: icon,
      }),
    );
    expect(hidden).toContain('data-presentation="hidden"');
    expect(hidden).toContain('aria-hidden="true"');
    expect(hidden).not.toContain('Suppressed');
  });

  it('clamps fixed-size overlay content to the responsive panel bounds', () => {
    const resizableRegionCss = readFileSync(
      resolve(
        import.meta.dirname,
        '../../src/components/layout/resizable-region/resizable-region.css',
      ),
      'utf8',
    );
    expect(resizableRegionCss).toMatch(
      /data-presentation="overlay"\]\[data-axis="horizontal"\][\s\S]*--kui-resizable-region-overlay-max-width, 85vw/,
    );
    expect(resizableRegionCss).toMatch(
      /data-presentation="overlay"\]\[data-axis="vertical"\][\s\S]*--kui-resizable-region-overlay-max-height, 85vh/,
    );
    expect(resizableRegionCss).toMatch(
      /max-width: remify\(704px\)[\s\S]*data-responsive-fill-at="narrow"[\s\S]*flex: 1 1 auto/,
    );
    expect(resizableRegionCss).toMatch(
      /max-width: remify\(448px\)[\s\S]*data-responsive-fill-at="compact"[\s\S]*flex: 1 1 auto/,
    );
  });

  it('releases both clipping ancestors for an open dropdown without changing props', () => {
    // KF-Z2K3RR: only a raw Web Awesome dropdown needs the release (a
    // PopupMenu opens in the top layer), so the rules live in the optional
    // bridge rather than in the components' own stylesheets.
    const bridge = readFileSync(
      resolve(import.meta.dirname, '../../src/webawesome.css'),
      'utf8',
    ).replace(/\s+/g, ' ');
    const region = bridge;
    const workbench = bridge;
    expect(region).toContain(
      '.kui-resizable-region:has(wa-dropdown[open]) { z-index: var(--kui-resizable-region-popup-z, 5); overflow: visible;',
    );
    expect(region).toContain(
      '.kui-resizable-region:has(wa-dropdown[open]) > .kui-resizable-region__content { overflow: visible;',
    );
    expect(workbench).toMatch(
      /\.kui-workbench__rail:not\(\s*\[data-collapsed="true"\]\s*\):has\(wa-dropdown\[open\]\)/,
    );
    expect(workbench).toMatch(
      /\.kui-workbench__drawer:not\(\s*\[data-collapsed="true"\]\s*\):has\(wa-dropdown\[open\]\)/,
    );
    expect(workbench).toContain('overflow: visible; clip-path: none;');
    expect(workbench).toContain(
      ':has(wa-dropdown[open]) > .kui-workbench__panel-content',
    );
  });

  it('anchors the restore control to the region container, inset once even around a FloatingToolbar', () => {
    const css = readFileSync(
      resolve(
        import.meta.dirname,
        '../../src/components/layout/resizable-region/resizable-region.css',
      ),
      'utf8',
    ).replace(/\s+/g, ' ');
    const rule = (selector: string) => {
      const start = css.indexOf(`${selector} {`);
      if (start < 0) throw new Error(`Missing ${selector}`);
      return css.slice(start, css.indexOf('}', start));
    };
    // The restore control's container, not the viewport, is its containing
    // block while it is shown, at zero specificity so an app's own
    // positioning of that container wins.
    const host = rule(':where(:has(> .kui-resizable-region__restore))');
    expect(host).toContain('position: relative;');
    expect(host).toContain('isolation: isolate;');
    const corner = rule('.kui-resizable-region__restore');
    expect(corner).toContain('position: absolute;');
    expect(corner).not.toContain('position: fixed');
    expect(corner).not.toContain('--kui-floating-toolbar-inset');
    expect(corner).toContain(
      'var(--_kui-resizable-region-restore-inset) + var( --kui-edge-inset-block-end,',
    );
    expect(
      rule('.kui-resizable-region__restore[data-position="bottom-start"]'),
    ).toContain('--kui-edge-inset-inline-start');
    expect(
      rule('.kui-resizable-region__restore[data-position="bottom-end"]'),
    ).toContain('--kui-edge-inset-inline-end');
  });

  it('stacks the region restore control beneath open overlays, tied to the overlay z-index', () => {
    const css = readFileSync(
      resolve(
        import.meta.dirname,
        '../../src/components/layout/resizable-region/resizable-region.css',
      ),
      'utf8',
    ).replace(/\s+/g, ' ');
    const rule = (selector: string) => {
      const start = css.indexOf(`${selector} {`);
      if (start < 0) throw new Error(`Missing ${selector}`);
      return css.slice(start, css.indexOf('}', start));
    };
    // An open overlay is the top layer (the Workbench rule): the restore
    // control sits two below the overlay z-index, so it follows an app's
    // override and never floats over an open overlay region.
    expect(
      rule('.kui-resizable-region[data-presentation="overlay"]'),
    ).toContain('z-index: var(--kui-resizable-region-overlay-z, 41);');
    expect(rule('.kui-resizable-region__restore')).toContain(
      'z-index: var( --kui-resizable-region-restore-z, calc(var(--kui-resizable-region-overlay-z, 41) - 2) );',
    );
    // A collapsed overlay passes pointer events through to the control.
    expect(
      rule(
        '.kui-resizable-region[data-presentation="overlay"][data-collapsed="true"]',
      ),
    ).toContain('pointer-events: none;');
  });

  it('hides floating controls under an open side overlay in every layout', () => {
    const componentStyles: Record<string, string> = {
      'workbench.css': 'components/layout/workbench/workbench.css',
      'collapsible-panel.css':
        'components/layout/collapsible-panel/collapsible-panel.css',
      'resizable-region.css':
        'components/layout/resizable-region/resizable-region.css',
      'floating-toolbar.css':
        'components/actions/floating-toolbar/floating-toolbar.css',
    };
    const source = (file: string) =>
      readFileSync(
        resolve(import.meta.dirname, `../../src/${componentStyles[file]}`),
        'utf8',
      )
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\s+/g, ' ');
    // The rules that raise a layout's covered context, by the selector text
    // leading up to each `--_kui-<layout>-covered: hidden;` declaration. Each
    // layout names the context after itself.
    const flags = (css: string, layout: string) =>
      [
        ...css.matchAll(
          new RegExp(`([^{}]+)\\{\\s*--_kui-${layout}-covered: hidden;`, 'g'),
        ),
      ].map((match) => match[1]!.trim());
    const READ =
      'visibility: var( --_kui-workbench-covered, var( --_kui-collapsible-panel-covered, var(--_kui-resizable-region-covered, inherit) ) );';
    for (const file of [
      'workbench.css',
      'collapsible-panel.css',
      'resizable-region.css',
      'floating-toolbar.css',
    ])
      expect(source(file)).not.toContain('--_kui-floating-covered');

    // The floating toolbar and every restore corner read every layout's
    // covered context, and fall back to plain inheritance when none is raised.
    expect(source('floating-toolbar.css')).toContain(READ);
    for (const [file, corner] of [
      ['workbench.css', '.kui-workbench__restore {'],
      ['collapsible-panel.css', '.kui-collapsible-panel__restore {'],
      ['resizable-region.css', '.kui-resizable-region__restore {'],
    ] as const) {
      const css = source(file);
      const start = css.indexOf(corner);
      expect(start).toBeGreaterThanOrEqual(0);
      expect(css.slice(start, css.indexOf('}', start))).toContain(READ);
    }

    // Workbench: an open static rail overlay, or an open inline rail whose
    // responsive breakpoint applies (each inside its container query), flags
    // the rail's siblings only: the work area and the restore corners.
    const workbench = flags(source('workbench.css'), 'workbench');
    expect(workbench).toHaveLength(4);
    expect(workbench[0]).toContain('[data-rail-overlay-expanded="true"]');
    expect(workbench[1]).toContain('[data-numeric-overlays~="rail-open"]');
    expect(workbench[2]).toContain('[data-left-responsive-expanded="narrow"]');
    expect(workbench[2]).toContain('[data-right-responsive-expanded="narrow"]');
    expect(workbench[3]).toContain('[data-left-responsive-expanded="compact"]');
    expect(workbench[3]).toContain(
      '[data-right-responsive-expanded="compact"]',
    );
    for (const selector of workbench)
      expect(selector).toMatch(
        /> :is\(\.kui-workbench__center, \.kui-workbench__restore\)$/,
      );
    const container = source('workbench.css');
    for (const [query, at] of [
      ['@container kui-workbench (max-width: remify(704px))', 'narrow'],
      ['@container kui-workbench (max-width: remify(448px))', 'compact'],
    ]) {
      const flagged = container.indexOf(
        `[data-right-responsive-expanded="${at}"] ) > :is(`,
      );
      expect(flagged).toBeGreaterThan(0);
      // The nearest enclosing at-rule is that breakpoint's container query.
      const atRule = container.lastIndexOf('@container', flagged);
      expect(container.startsWith(query, atRule)).toBe(true);
    }

    // CollapsiblePanel: the wireSidebar compact host with an open side panel
    // (its panels reset the flag), and a static overlay's siblings. Bottom
    // panels are not side overlays.
    const panel = source('collapsible-panel.css');
    const panelFlags = flags(panel, 'collapsible-panel');
    expect(panelFlags).toHaveLength(2);
    expect(panelFlags[0]).toMatch(/^\[data-collapsible-overlay="true"\]:has\(/);
    // The static overlay flags its container and its overlay panels clear
    // the flag again, never through a universal `:has(…) > :not(…)` child
    // selector, which restyles every child of every ancestor of a DOM change
    // in Chromium.
    expect(panelFlags[1]).toMatch(
      /^:where\( :has\( > \.kui-collapsible-panel:is\(/,
    );
    expect(panelFlags[1]).toMatch(/\) \)$/);
    expect(panel).toMatch(
      /\) \) > \.kui-collapsible-panel\[data-presentation="overlay"\] \{ --_kui-collapsible-panel-covered: initial; \}/,
    );
    for (const selector of panelFlags) {
      expect(selector).toContain('.kui-collapsible-panel--left');
      expect(selector).toContain('.kui-collapsible-panel--right');
      expect(selector).not.toContain('--bottom');
    }
    expect(panel).toContain(
      '[data-collapsible-overlay="true"] .kui-collapsible-panel { --_kui-collapsible-panel-covered: initial; }',
    );

    // ResizableRegion: only a horizontal (side) overlay flags its siblings.
    const region = flags(source('resizable-region.css'), 'resizable-region');
    expect(region).toHaveLength(1);
    expect(region[0]).toContain(
      '.kui-resizable-region[data-presentation="overlay"][data-axis="horizontal"]:not( [data-collapsed="true"] )',
    );
    expect(region[0]).toMatch(/^:where\( :has\( > \.kui-resizable-region/);
    expect(region[0]).toMatch(/\) \)$/);
    expect(source('resizable-region.css')).toMatch(
      /\) \) > \.kui-resizable-region\[data-presentation="overlay"\] \{ --_kui-resizable-region-covered: initial; \}/,
    );
  });

  it('lifts the region restore corner above an expanded bottom drawer beside it, scoped to the container', () => {
    const css = readFileSync(
      resolve(
        import.meta.dirname,
        '../../src/components/layout/resizable-region/resizable-region.css',
      ),
      'utf8',
    ).replace(/\s+/g, ' ');
    const rule = (selector: string) => {
      const start = css.indexOf(`${selector} {`);
      if (start < 0) throw new Error(`Missing ${selector}`);
      return css.slice(start, css.indexOf('}', start));
    };
    expect(rule(':where(:has(> .kui-resizable-region__restore))')).toContain(
      'anchor-scope: --kui-restore-drawer;',
    );
    // Only an expanded, inline bottom region publishes the drawer anchor,
    // and only as a child or grandchild of a restore control's container.
    expect(
      rule(
        ':where( :has(> [data-panel-restore], > [data-region-restore]), :has(> [data-panel-restore], > [data-region-restore]) > * ) > .kui-resizable-region[data-axis="vertical"][data-edge="start"][data-presentation="inline"]:not( [data-collapsed="true"] )',
      ),
    ).toContain('anchor-name: --kui-restore-drawer;');
    const corner = rule('.kui-resizable-region__restore');
    // The container-edge declaration comes first, so an engine without
    // anchor positioning keeps it.
    expect(corner.indexOf('+ var( --kui-edge-inset-block-end,')).toBeLessThan(
      corner.indexOf('anchor( --kui-restore-drawer top,'),
    );
    expect(corner).toContain(
      'anchor( --kui-restore-drawer top, var( --kui-edge-inset-block-end,',
    );
  });
});

describe('ToolbarControlGroup icon tile tones', () => {
  it('omits the tile tone by default and projects every finite palette without adding controls', () => {
    const icon = LucideIcon({ icon: Folder, name: 'folder' });
    expect(
      asHtml(ToolbarControlGroup({ single: true, children: icon })),
    ).not.toContain('data-tile-tone');
    for (const tileTone of [
      'neutral',
      'brand',
      'success',
      'warning',
      'danger',
    ] as const) {
      const html = asHtml(
        ToolbarControlGroup({ single: true, tileTone, children: icon }),
      );
      expect(html).toContain(`data-tile-tone="${tileTone}"`);
      expect(html).toContain('aria-hidden="true"');
      expect(html).not.toContain('<button');
    }
  });
  it('leaves interactive semantics intact when a tone is supplied to an ineligible composition', () => {
    const html = asHtml(
      ToolbarControlGroup({
        single: true,
        tileTone: 'danger',
        children: (
          <button type="button" data-action="open">
            Open
          </button>
        ),
      }),
    );
    expect(html).toContain(
      '<button type="button" data-action="open">Open</button>',
    );
    expect(html).not.toContain('disabled');
    expect(html).not.toContain('tabindex');
  });
});

describe('TabBarItem description', () => {
  const tab = (props: Partial<Parameters<typeof TabBarItem>[0]> = {}) => {
    const root = document.createElement('div');
    root.innerHTML = asHtml(
      TabBarItem({ id: 'atlas', name: 'Atlas', ...props }),
    );
    return root.querySelector('[role="tab"]')!;
  };

  it('keeps the name separate from the visual and accessible description', () => {
    const button = tab({ description: '  Remote & Local  ', size: 'compact' });
    expect(button.getAttribute('aria-label')).toBe('Atlas');
    expect(button.getAttribute('aria-description')).toBe('Remote & Local');
    const description = button.querySelector('.kui-tab-bar-item__description')!;
    expect(description.getAttribute('aria-hidden')).toBe('true');
    expect(description.getAttribute('data-kui-tab-description')).toBe(
      'Remote & Local',
    );
    expect(description.textContent).toBe('Remote & Local');
    const visible = tab({
      description: 'Remote',
      nameOverflow: 'visible',
      pending: true,
    });
    expect(visible.getAttribute('aria-description')).toBe('Remote');
    expect(visible.querySelector('[data-kui-tab-description]')).toBeNull();
    expect(
      visible.querySelector('.kui-tab-bar-item__description')?.textContent,
    ).toBe('Remote');
  });

  it('omits empty and placeholder descriptions and keeps icon-only context accessible', () => {
    for (const button of [
      tab({ description: '   ' }),
      tab({ description: 'Unknown', placeholder: true }),
    ]) {
      expect(button.hasAttribute('aria-description')).toBe(false);
      expect(button.querySelector('.kui-tab-bar-item__description')).toBeNull();
    }
    const iconOnly = tab({ description: 'Remote', presentation: 'icon-only' });
    expect(iconOnly.getAttribute('aria-label')).toBe('Atlas');
    expect(iconOnly.getAttribute('aria-description')).toBe('Remote');
    expect(iconOnly.querySelector('.kui-tab-bar-item__description')).toBeNull();
  });
});

// KF-SDNA0Z: a tab name can keep its tail when it ellipsizes, so tabs whose
// names differ only at the end stay distinguishable.
describe('TabBarItem nameTruncate', () => {
  it('renders start and middle ellipses with the full name as the accessible name', () => {
    const start = asHtml(
      TabBarItem({
        id: 's',
        name: 'Release train: run Q69G5FB0',
        nameTruncate: 'start',
      }),
    );
    expect(start).toContain('data-name-truncate="start"');
    expect(start).toContain('aria-label="Release train: run Q69G5FB0"');
    expect(start).toContain(
      '<span class="kui-tab-bar-item__name">\u200ERelease train: run Q69G5FB0\u200E</span>',
    );
    // The shrinking copy is still the whole name.
    expect(start).toContain('data-kui-tab-name="Release train: run Q69G5FB0"');

    const path = asHtml(
      TabBarItem({
        id: 'p',
        name: 'src/lib/tab-bar.tsx',
        nameTruncate: 'middle',
      }),
    );
    expect(path).toContain('data-name-truncate="middle"');
    expect(path).toContain(
      '<span class="kui-tab-bar-item__name-head">src/lib</span><span class="kui-tab-bar-item__name-tail">/tab-bar.tsx</span>',
    );
    const run = asHtml(
      TabBarItem({
        id: 'r',
        name: 'Release train: run Q69G5FB0',
        nameTruncate: 'middle',
        nameTruncateKeep: 8,
      }),
    );
    expect(run).toContain(
      'name-head">Release train: run </span><span class="kui-tab-bar-item__name-tail">Q69G5FB0</span>',
    );
    const suffixFirst = asHtml(
      TabBarItem({
        id: 'suffix',
        name: 'Release train: run Q69G5FB0',
        nameTruncate: 'middle',
        nameTruncateKeep: 12,
        nameTruncatePriority: 'suffix',
      }),
    );
    expect(run).not.toContain('data-name-truncate-priority');
    expect(suffixFirst).toContain('data-name-truncate-priority="suffix"');
    expect(suffixFirst).toContain('aria-label="Release train: run Q69G5FB0"');
    // A name no longer than the kept suffix has no tail.
    expect(
      asHtml(
        TabBarItem({
          id: 'short',
          name: 'Run',
          nameTruncate: 'middle',
          nameTruncateKeep: 8,
        }),
      ),
    ).toContain('name-head">Run</span></span>');
  });

  it('keeps the end ellipsis where the name cannot truncate', () => {
    for (const props of [
      { nameOverflow: 'visible' as const },
      { presentation: 'icon-only' as const },
      { placeholder: true },
    ]) {
      const html = asHtml(
        TabBarItem({ id: 'x', name: 'a/b', nameTruncate: 'middle', ...props }),
      );
      expect(html).not.toContain('data-name-truncate');
      expect(html).not.toContain('name-head');
    }
    const plain = asHtml(
      TabBarItem({ id: 'e', name: 'Plain', nameTruncate: 'end' }),
    );
    expect(plain).not.toContain('data-name-truncate');
    expect(plain).not.toContain('aria-label="Plain"');
    expect(
      asHtml(
        TabBarItem({
          id: 'e',
          name: 'Plain',
          // @ts-expect-error The truncation position is component-owned.
          rootAttributes: { 'data-name-truncate': 'start' },
        }),
      ),
    ).not.toContain('data-name-truncate');
  });

  it('rejects an unknown position and a keep without a middle ellipsis', () => {
    expect(() =>
      TabBarItem({
        id: 'x',
        name: 'x',
        nameTruncate: 'center' as never,
      }),
    ).toThrow(RangeError);
    for (const props of [
      { nameTruncateKeep: 3 },
      { nameTruncate: 'start' as const, nameTruncateKeep: 'segment' as const },
      { nameTruncate: 'middle' as const, nameTruncateKeep: 0 },
      { nameTruncate: 'middle' as const, nameTruncateKeep: 1.5 },
    ])
      expect(() => TabBarItem({ id: 'x', name: 'x', ...props })).toThrow(
        'nameTruncateKeep requires nameTruncate="middle"',
      );
    expect(() =>
      TabBarItem({
        id: 'x',
        name: 'x',
        nameTruncate: 'middle',
        nameTruncateKeep: 'segment',
      }),
    ).not.toThrow();
    expect(() =>
      TabBarItem({
        id: 'x',
        name: 'x',
        nameTruncatePriority: 'suffix',
      }),
    ).toThrow('nameTruncatePriority requires nameTruncate="middle"');
    expect(() =>
      TabBarItem({
        id: 'x',
        name: 'x',
        nameTruncate: 'middle',
        nameTruncatePriority: 'tail' as never,
      }),
    ).toThrow('nameTruncatePriority requires nameTruncate="middle"');
  });
});
