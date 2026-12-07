import { Badge } from '@kerfjs/ui/badge';
import { CatalogExample, CatalogExampleStack } from '@kerfjs/ui/catalog';
import { List } from '@kerfjs/ui/list';
import { ListItem, ListItemLink } from '@kerfjs/ui/list-item';
import { LucideIcon } from '@kerfjs/ui/lucide-icon';
import { Text } from '@kerfjs/ui/text';
import {
  Bell,
  CircleQuestionMark,
  Folder,
  GripVertical,
  HardDrive,
  Inbox,
  Settings,
  ShieldCheck,
  Trash,
  Wrench,
} from 'lucide';

import { iconTileCurrent, reorderCommands, reorderSelection } from './state.js';

const iconTileSettings = [
  {
    id: 'tile-general',
    label: 'General',
    icon: <LucideIcon icon={Settings} name="settings" />,
    tone: 'neutral',
  },
  {
    id: 'tile-notifications',
    label: 'Notifications',
    icon: <LucideIcon icon={Bell} name="bell" />,
    tone: 'brand',
  },
  {
    id: 'tile-backups',
    label: 'Backups',
    icon: <LucideIcon icon={ShieldCheck} name="shield-check" />,
    tone: 'success',
  },
  {
    id: 'tile-storage',
    label: 'Storage',
    icon: <LucideIcon icon={HardDrive} name="hard-drive" />,
    tone: 'warning',
  },
  {
    id: 'tile-reset',
    label: 'Reset Workspace',
    icon: <LucideIcon icon={Trash} name="trash" />,
    tone: 'danger',
  },
] as const;

export function ListItemDemo() {
  return (
    <CatalogExampleStack rootAttributes={{ 'data-demo': 'list-item' }}>
      <CatalogExample align="none">
        <ListItem
          action="log-projects"
          itemId="status"
          label="Build Checks"
          description="Updated a moment ago"
          status="Passing"
          density="compact"
          divider="before"
        />
      </CatalogExample>
      <CatalogExample
        label="Divided List"
        note="Every row but the last divides after itself, so lines sit only between rows. Corners round only on the outer edges of the group, so a hovered or selected first, middle, or last row keeps the right shape."
        align="none"
        viewport={{ width: 'medium' }}
      >
        <List rootAttributes={{ 'data-demo-divided-list': '' }}>
          {['Ana Ruiz', 'Ben Okafor', 'Chen Wei', 'Dana Holt'].map(
            (name, index, names) => (
              <ListItem
                action="log-projects"
                itemId={`member-${index}`}
                label={name}
                description="Member"
                selected={index === 1}
                divider={index < names.length - 1 ? 'after' : 'none'}
              />
            ),
          )}
        </List>
      </CatalogExample>
      <CatalogExample
        label="Filled Command Rows"
        note="Public color, fill, and border tokens let a list carry its own resting, hover, and selected tones without a wrapper."
        align="none"
        viewport={{
          width: 'medium',
          tokens: {
            '--kui-list-item-background': 'var(--kui-color-neutral-fill-quiet)',
            '--kui-list-item-color': 'var(--kui-color-brand-on-quiet)',
            '--kui-list-item-border': 'var(--kui-color-neutral-border-quiet)',
            '--kui-list-item-hover-background':
              'var(--kui-color-brand-fill-quiet)',
            '--kui-list-item-hover-border':
              'var(--kui-color-brand-border-normal)',
            '--kui-list-item-selected-background':
              'var(--kui-color-brand-fill-quiet)',
            '--kui-list-item-selected-color': 'var(--kui-color-brand-on-quiet)',
            '--kui-list-item-selected-border':
              'var(--kui-color-brand-border-normal)',
          },
        }}
      >
        <List>
          <ListItem
            action="log-projects"
            itemId="tone-rest"
            label="New Project"
          />
          <ListItem
            action="log-projects"
            itemId="tone-selected"
            label="Current Project"
            selected
          />
        </List>
      </CatalogExample>
      <CatalogExample
        label="Tone Icon Tiles"
        note="Tone presets fill the tile with the quiet palette of a toolbar icon tile; selecting or hovering a row leaves the tile's colors alone."
        align="none"
        viewport={{ width: 'medium' }}
      >
        <List rootAttributes={{ 'data-demo-icon-tiles': 'list-item' }}>
          {iconTileSettings.map((setting) => (
            <ListItem
              action="select-icon-tile-row"
              itemId={setting.id}
              label={setting.label}
              icon={setting.icon}
              iconTile={setting.tone}
              selected={iconTileCurrent.value === setting.id}
            />
          ))}
        </List>
      </CatalogExample>
      <CatalogExample align="none">
        <ListItem
          action="log-projects"
          itemId="busy"
          label="Refreshing Results"
          description="Keeping the current result visible"
          busy
        />
      </CatalogExample>
      <CatalogExample align="none">
        <ListItem
          action="log-inbox"
          itemId="selected"
          label="Selected Item"
          icon={<LucideIcon icon={Inbox} name="inbox" />}
          trailing={<Text variant="span">12</Text>}
          selected
          rootAttributes={{ 'data-demo-drop-status': 'ready' }}
        />
      </CatalogExample>
      <CatalogExample label="Native Navigation Link" align="none">
        <ListItemLink
          href="#list-item-link-target"
          itemId="link"
          label="Jump to List Destination"
          icon={<LucideIcon icon={Folder} name="folder" />}
          trailing={<Text variant="span">Link</Text>}
        />
        <Text variant="span" id="list-item-link-target">
          List destination
        </Text>
      </CatalogExample>
      <CatalogExample label="External Navigation Link" align="none">
        <ListItemLink
          href="https://example.com"
          itemId="external-link"
          label="Open External Example"
          external
        />
      </CatalogExample>
      <CatalogExample align="none">
        <ListItem
          action="log-projects"
          itemId="default"
          label="Default Item"
          icon={<LucideIcon icon={Folder} name="folder" />}
        />
      </CatalogExample>
      <CatalogExample align="none">
        <ListItem
          action="log-settings"
          itemId="multiline"
          label="A multiline item demonstrates content that wraps without clipping"
          description="Its description keeps its own line below the label and wraps as well"
          icon={<LucideIcon icon={Wrench} name="wrench" />}
          multiline
        />
      </CatalogExample>
      <CatalogExample label="Spacious Option and Centered Icon" align="none">
        <ListItem
          action="log-settings"
          itemId="spacious"
          label="Create a Project from an Existing Repository with a Longer Name"
          icon={<LucideIcon icon={Wrench} name="wrench" />}
          trailing={<Text variant="span">Open</Text>}
          density="spacious"
          divider="after"
          multiline
          multilineIconAlign="center"
        />
      </CatalogExample>
      <CatalogExample label="Drop Target" align="none">
        <ListItem
          action="log-projects"
          itemId="drag-target"
          label="Move Ticket Here"
          state="drag-target"
        />
      </CatalogExample>
      <CatalogExample
        label="Drag to Reorder"
        note="Drag a row, or focus it and press Alt+Shift+Up or Down. Press several rows to move them together."
        align="none"
      >
        <List rootAttributes={{ 'data-list-id': 'demo-reorder-commands' }}>
          {reorderCommands.value.map((command) => (
            <ListItem
              action="toggle-reorder-row"
              itemId={command.id}
              label={command.label}
              icon={<LucideIcon icon={GripVertical} name="grip-vertical" />}
              pressed={reorderSelection.value.includes(command.id)}
              draggable
            />
          ))}
        </List>
      </CatalogExample>
      <CatalogExample label="Dragging and Insertion States" align="none">
        <List>
          <ListItem
            action="log-projects"
            itemId="reorder-before"
            label="Drops Above This Row"
            draggable
            dropPosition="before"
          />
          <ListItem
            action="log-projects"
            itemId="reorder-dragging"
            label="Row Being Dragged"
            draggable
            dragging
          />
          <ListItem
            action="log-projects"
            itemId="reorder-after"
            label="Drops Below This Row"
            draggable
            dropPosition="after"
          />
        </List>
      </CatalogExample>
      <CatalogExample align="none">
        <ListItem
          action="disabled"
          itemId="disabled"
          label="Unavailable Item"
          icon={
            <LucideIcon icon={CircleQuestionMark} name="circle-question-mark" />
          }
          disabled
        />
      </CatalogExample>
      <CatalogExample
        label="Display Row"
        viewport={{ width: 'compact', surface: 'default' }}
      >
        <ListItem
          itemId="triage-summary"
          label="Triage Summary"
          description="Unassigned tickets"
          icon={<LucideIcon icon={Inbox} name="inbox" />}
          status={
            <Badge tone="warning" size="compact">
              Needs Review
            </Badge>
          }
          trailing={<Text variant="span">3</Text>}
        />
      </CatalogExample>
      <CatalogExample align="none">
        <ListItem
          action="log-projects"
          itemId="placeholder"
          label="Loading Item"
          description="Loading description"
          icon={<LucideIcon icon={Folder} name="folder" />}
          trailing={<Text variant="span">0</Text>}
          placeholder
        />
      </CatalogExample>
      <CatalogExample align="none">
        <ListItem
          action="log-projects"
          itemId="busy-placeholder"
          label="Refreshing Results"
          status="Updating"
          busy
          placeholder
        />
      </CatalogExample>
      <CatalogExample align="none">
        <ListItem
          action="disabled"
          itemId="disabled-placeholder"
          label="Unavailable Item"
          icon={
            <LucideIcon icon={CircleQuestionMark} name="circle-question-mark" />
          }
          disabled
          placeholder
        />
      </CatalogExample>
    </CatalogExampleStack>
  );
}
