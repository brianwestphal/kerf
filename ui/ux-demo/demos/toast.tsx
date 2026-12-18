import { Button } from '@kerfjs/ui/button';
import { CatalogExample, CatalogExampleStack } from '@kerfjs/ui/catalog';
import { List } from '@kerfjs/ui/list';
import { ListInsetText } from '@kerfjs/ui/list-inset-text';
import { Row } from '@kerfjs/ui/row';
import { StateBanner } from '@kerfjs/ui/state-banner';
import { DialogSurface } from '@kerfjs/ui/surface-scaffold';
import { Switch } from '@kerfjs/ui/switch';
import { Text } from '@kerfjs/ui/text';
import { effect, signal } from 'kerfjs';
import { toast, type ToastOptions } from 'kerfjs/overlay';

/** The delegated action every Show button in this demo uses. */
export const SHOW_TOAST_DEMO_ACTION = 'show-toast-demo';

/** The delegated `change` action of the Clear the Footer switch. */
export const TOAST_CLEAR_FOOTER_ACTION = 'toast-clear-footer';

/** The public token that lifts the toast region above a bottom strip. */
const OFFSET_TOKEN = '--kui-overlay-toast-offset-block-end';

/** Whether toasts rise above the catalog's bottom toolbar. */
const clearFooter = signal(false);

/** Return the Clear the Footer example to its documented default. */
export function resetToastDemo(): void {
  clearFooter.value = false;
}

/** Record the Clear the Footer switch's state. */
export function setToastClearFooter(on: boolean): void {
  clearFooter.value = on;
}

/**
 * While the switch is on, keep the offset token at the height the main pane's
 * footer covers at the bottom of the viewport, as an app does for a gallery's
 * zoom controls, and clear it when the switch goes off or the viewer leaves.
 */
export function wireToastDemo(canvas: HTMLElement): () => void {
  const root = document.documentElement;
  const footer = canvas
    .closest('[data-component="pane"]')
    ?.querySelector<HTMLElement>(':scope > [data-pane-footer]');
  const sync = () => {
    if (!clearFooter.value || !footer) {
      root.style.removeProperty(OFFSET_TOKEN);
      return;
    }
    const covered = window.innerHeight - footer.getBoundingClientRect().top;
    root.style.setProperty(
      OFFSET_TOKEN,
      `${Math.max(0, Math.ceil(covered))}px`,
    );
  };
  const resize = new ResizeObserver(sync);
  if (footer) resize.observe(footer);
  window.addEventListener('resize', sync);
  const stop = effect(sync);
  return () => {
    stop();
    resize.disconnect();
    window.removeEventListener('resize', sync);
    root.style.removeProperty(OFFSET_TOKEN);
  };
}

/** The exit every demo toast takes, as `@kerfjs/ui/overlay-toast.css` names it. */
const EXIT: ToastOptions = {
  exitClass: 'kui-toast-exit',
  exitDuration: 200,
};

/** Show the toast a demo button names in its `data-toast` attribute. */
export function showToastDemo(kind: string): void {
  switch (kind) {
    case 'plain':
      toast('Draft saved.', EXIT);
      return;
    case 'success':
      toast('Project published.', { ...EXIT, variant: 'success' });
      return;
    case 'warning':
      toast('Sync paused: you are offline.', { ...EXIT, variant: 'warning' });
      return;
    case 'banner':
      toast(
        () => (
          <StateBanner
            title="Export Finished"
            detail="report.csv is in your Downloads folder."
            tone="success"
          />
        ),
        { ...EXIT, duration: 6000 },
      );
      return;
    case 'undo': {
      // A sticky toast with its own action: over an open modal it moves into
      // the dialog and the top layer, so Undo stays usable.
      const handle = toast(
        () => (
          <Row gap="s">
            <Text>Ticket archived.</Text>
            <Button size="compact" emphasis="secondary">
              Undo
            </Button>
          </Row>
        ),
        { ...EXIT, duration: 0 },
      );
      handle.el
        .querySelector('button')
        ?.addEventListener('click', () => handle.dismiss(), { once: true });
      return;
    }
    case 'replace':
      toast(`Copied at ${new Date().toLocaleTimeString()}.`, {
        ...EXIT,
        mode: 'replace',
      });
      return;
  }
}

function showButton(kind: string, label: string) {
  return (
    <Button
      action={SHOW_TOAST_DEMO_ACTION}
      rootAttributes={{ 'data-toast': kind }}
    >
      {label}
    </Button>
  );
}

export function ToastDemo() {
  return (
    <CatalogExampleStack
      label="Toast Variants"
      rootAttributes={{ 'data-demo': 'toast' }}
    >
      <CatalogExample
        label="Plain and Toned Toasts"
        note="kerfjs/overlay's toast() with @kerfjs/ui/overlay-toast.css imported: toasts stack above the bottom edge on the raised surface and fade in; the variant option tones them. Each dismisses after four seconds, fading out through exitClass 'kui-toast-exit'."
        align="inline-control"
      >
        <Row gap="xs" wrap>
          {showButton('plain', 'Show Toast')}
          {showButton('success', 'Show Success')}
          {showButton('warning', 'Show Warning')}
        </Row>
      </CatalogExample>
      <CatalogExample
        label="StateBanner Content"
        note="A toast whose only content is a StateBanner takes the banner's tone, border, and inset, keeping the toast's elevation."
        align="inline-control"
      >
        {showButton('banner', 'Show Export Result')}
      </CatalogExample>
      <CatalogExample
        label="Replace the Current Toast"
        note="mode: 'replace' dismisses the toast already showing, so a rapid sequence collapses to the latest message."
        align="inline-control"
      >
        {showButton('replace', 'Copy Link')}
      </CatalogExample>
      <CatalogExample
        label="Clear a Bottom Strip"
        note="This page's bottom toolbar is a strip toasts would cover. Turned on, the switch sets --kui-overlay-toast-offset-block-end to the height the toolbar covers and keeps it current as the toolbar resizes, so new and shown toasts rise above it; turned off, or when you leave this demo, it clears the token."
        align="inline-control"
      >
        <Switch
          label="Keep Toasts Above the Toolbar"
          checked={clearFooter.value}
          action={TOAST_CLEAR_FOOTER_ACTION}
        />
      </CatalogExample>
      <CatalogExample
        label="Over a Modal Dialog"
        note="A modal dialog makes the page inert, so while one is open the toast region moves into it and the top layer: toasts paint above the backdrop and their buttons take clicks and focus. Toasts already showing follow a dialog that opens later, and return when it closes."
        align="inline-control"
      >
        <Row gap="xs" wrap>
          {showButton('undo', 'Show Undo Toast')}
          <Button
            action="show-dialog"
            rootAttributes={{ 'data-dialog-id': 'catalog-toast-dialog' }}
          >
            Open Dialog
          </Button>
        </Row>
        <DialogSurface
          id="catalog-toast-dialog"
          label="Archive Ticket"
          size="medium"
          presentation="modal"
          footer={
            <>
              <Button rootAttributes={{ 'data-dialog-close': '' }}>Done</Button>
              <Button
                tone="brand"
                action={SHOW_TOAST_DEMO_ACTION}
                rootAttributes={{ 'data-toast': 'undo' }}
              >
                Archive
              </Button>
            </>
          }
        >
          <List>
            <ListInsetText>
              Archive shows a toast with an Undo button above this dialog.
            </ListInsetText>
          </List>
        </DialogSurface>
      </CatalogExample>
    </CatalogExampleStack>
  );
}
