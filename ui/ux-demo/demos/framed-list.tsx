import '@awesome.me/webawesome/dist/components/button/button.js';

import { Button } from '@kerfjs/ui/button';
import { CatalogExample, CatalogExampleStack } from '@kerfjs/ui/catalog';
import { FramedList, FramedListRow } from '@kerfjs/ui/framed-list';
import { List } from '@kerfjs/ui/list';
import { LucideIcon } from '@kerfjs/ui/lucide-icon';
import { Row } from '@kerfjs/ui/row';
import { Switch } from '@kerfjs/ui/switch';
import { Text } from '@kerfjs/ui/text';
import { Pencil, RotateCcw } from 'lucide';

import { reorderRules } from './state.js';

const shortcuts = [
  {
    id: 'new-ticket',
    name: 'New Ticket',
    detail: 'Create a ticket in the current project.',
    keys: 'N',
  },
  {
    id: 'search',
    name: 'Search',
    detail: 'Focus the search field.',
    keys: '/',
  },
  {
    id: 'complete',
    name: 'Complete Ticket',
    detail: 'Mark the selected ticket done.',
    keys: '⌘ ↵',
  },
] as const;

export function FramedListDemo() {
  return (
    <CatalogExampleStack rootAttributes={{ 'data-demo': 'framed-list' }}>
      <CatalogExample
        label="Settings Rows"
        note="One rounded frame with dividers between rows of arbitrary content; the highlighted row is the one being edited."
        viewport={{ width: 'medium' }}
      >
        <FramedList label="Keyboard Shortcuts">
          {shortcuts.map((shortcut) => (
            <FramedListRow highlighted={shortcut.id === 'search'}>
              <Row gap="s" vAlign="middle">
                <List flex>
                  <Text variant="span">{shortcut.name}</Text>
                  <Text variant="span" tone="quiet" size="compact">
                    {shortcut.detail}
                  </Text>
                </List>
                <Text variant="span" font="monospace" wrap="nowrap">
                  {shortcut.keys}
                </Text>
                <Button
                  icon={<LucideIcon icon={Pencil} name="pencil" />}
                  ariaLabel={`Edit ${shortcut.name} Shortcut`}
                  emphasis="plain"
                  action="log-edit-shortcut"
                />
                <Button
                  icon={<LucideIcon icon={RotateCcw} name="rotate-ccw" />}
                  ariaLabel={`Reset ${shortcut.name} Shortcut`}
                  emphasis="plain"
                  action="log-reset-shortcut"
                />
              </Row>
            </FramedListRow>
          ))}
        </FramedList>
      </CatalogExample>
      <CatalogExample
        label="Reorderable Settings"
        note="Drag a row or focus it and press Alt+Shift+Up or Down. Each switch remains independently operable."
        viewport={{ width: 'medium' }}
      >
        <FramedList id="demo-reorder-rules" label="Automation order">
          {reorderRules.value.map((rule) => (
            <FramedListRow
              itemId={rule.id}
              draggable
              rootAttributes={{ 'data-key': rule.id }}
            >
              <Switch label={rule.label} labelPlacement="start" />
            </FramedListRow>
          ))}
        </FramedList>
      </CatalogExample>
      <CatalogExample
        label="Base Surface"
        align="none"
        viewport={{ width: 'medium', surface: 'lowered', frame: 'solid' }}
      >
        <List controlInsets="tb">
          <FramedList label="Accounts" surface="base">
            <FramedListRow>
              <Text variant="span">GitHub · connected</Text>
            </FramedListRow>
            <FramedListRow>
              <Text variant="span">Linear · not connected</Text>
            </FramedListRow>
          </FramedList>
        </List>
      </CatalogExample>
    </CatalogExampleStack>
  );
}
