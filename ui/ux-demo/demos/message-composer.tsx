import { Button } from '@kerfjs/ui/button';
import { CatalogExample, CatalogExampleStack } from '@kerfjs/ui/catalog';
import { LucideIcon } from '@kerfjs/ui/lucide-icon';
import { MessageComposer } from '@kerfjs/ui/message-composer';
import {
  ToolbarButton,
  ToolbarControlGroup,
} from '@kerfjs/ui/toolbar-control-group';
import { Paperclip } from 'lucide';

import { composerCommitted } from './state.js';

/** The delegated action every Send button in this demo uses. */
export const SEND_COMPOSER_DEMO_ACTION = 'send-composer-demo';

/** The Buffered Draft example's field id (KF-AQ4Z5K). */
export const BUFFERED_COMPOSER_DEMO_ID = 'message-composer-demo-buffered';

export function MessageComposerDemo() {
  const draft = composerCommitted.value;
  const length = draft.trim().length;
  return (
    <CatalogExampleStack
      label="MessageComposer Variants"
      rootAttributes={{ 'data-demo': 'message-composer' }}
    >
      <CatalogExample
        label="Chat Composer"
        note="The field grows with each line up to eight, then scrolls; the frame turns brand while focus is within. submitOnEnter sends on Enter; Shift+Enter adds a line."
      >
        <MessageComposer
          submitOnEnter
          id="message-composer-demo-chat"
          name="message-composer-demo-chat"
          label="Message"
          placeholder="Ask about this build"
          hint="Answers use the latest nightly build."
          trailing={
            <Button
              tone="brand"
              action={SEND_COMPOSER_DEMO_ACTION}
              rootAttributes={{
                'data-message-composer-id': 'message-composer-demo-chat',
              }}
            >
              Send
            </Button>
          }
        />
      </CatalogExample>
      <CatalogExample
        label="Buffered Draft"
        note="commitDelay keeps the draft in the field and reports it with a kui-commit event once typing pauses. It commits at once when the message turns empty or non-empty, so Send enables with the first character, and again before Send runs."
      >
        <MessageComposer
          submitOnEnter
          commitDelay={400}
          id={BUFFERED_COMPOSER_DEMO_ID}
          name={BUFFERED_COMPOSER_DEMO_ID}
          label="Reply"
          placeholder="Write a reply"
          value={draft}
          hint={
            length
              ? `Draft committed: ${String(length)} ${length === 1 ? 'character' : 'characters'}`
              : 'No draft yet'
          }
          trailing={
            <Button
              tone="brand"
              action={SEND_COMPOSER_DEMO_ACTION}
              disabled={length === 0}
              rootAttributes={{
                'data-message-composer-id': BUFFERED_COMPOSER_DEMO_ID,
              }}
            >
              Send
            </Button>
          }
        />
      </CatalogExample>
      <CatalogExample
        label="Prompt with Leading Controls"
        note="minRows and maxRows set where the field starts and where it stops growing. The action row is a compact Toolbar, so leading controls use an ordinary ToolbarControlGroup."
      >
        <MessageComposer
          id="message-composer-demo-prompt"
          name="message-composer-demo-prompt"
          label="Prompt"
          placeholder="Describe the change you want"
          minRows={3}
          maxRows={12}
          leading={
            <ToolbarControlGroup appearance="borderless" single>
              <ToolbarButton
                ariaLabel="Attach File"
                action="attach-composer-demo"
                icon={<LucideIcon icon={Paperclip} name="paperclip" />}
              />
            </ToolbarControlGroup>
          }
          trailing={
            <Button
              tone="brand"
              action={SEND_COMPOSER_DEMO_ACTION}
              rootAttributes={{
                'data-message-composer-id': 'message-composer-demo-prompt',
              }}
            >
              Generate
            </Button>
          }
        />
      </CatalogExample>
    </CatalogExampleStack>
  );
}
