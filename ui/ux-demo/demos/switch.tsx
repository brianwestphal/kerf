import { Button } from '@kerfjs/ui/button';
import { CatalogExample, CatalogExampleStack } from '@kerfjs/ui/catalog';
import { List } from '@kerfjs/ui/list';
import { LucideIcon } from '@kerfjs/ui/lucide-icon';
import { PopupMenu } from '@kerfjs/ui/popup-menu';
import { Switch } from '@kerfjs/ui/switch';
import { Ellipsis } from 'lucide';

import { switchLiveUpdates } from './state.js';

export function SwitchDemo() {
  return (
    <CatalogExampleStack rootAttributes={{ 'data-demo': 'switch' }}>
      <CatalogExample
        label="Settings"
        note="A switch applies its setting immediately; use a Checkbox for a choice a form submits later."
        align="inline-control"
      >
        <List gap="xs">
          <Switch
            label="Live updates"
            checked={switchLiveUpdates.value}
            hint={
              switchLiveUpdates.value
                ? 'The list refreshes as tickets change.'
                : 'Refresh the list by hand.'
            }
            action="switch-demo"
          />
          <Switch label="Compact navigation" action="switch-demo" />
          <Switch label="Managed setting" checked disabled />
        </List>
      </CatalogExample>
      <CatalogExample label="Compact" align="inline-control">
        <List gap="xs">
          <Switch
            size="compact"
            label="Show avatars"
            checked
            action="switch-demo"
          />
          <Switch size="compact" label="Show timestamps" action="switch-demo" />
        </List>
      </CatalogExample>
      <CatalogExample label="General Settings" viewport={{ width: 'full' }}>
        <List gap="m">
          <Switch
            label="Group new tickets automatically"
            labelPlacement="start"
            hint="Keep related tickets together as they arrive."
            action="switch-demo"
            checked
          />
          <Switch
            label="Hide Verified column"
            labelPlacement="start"
            action="switch-demo"
          />
        </List>
      </CatalogExample>
      <CatalogExample
        label="Experimental Settings"
        viewport={{ width: 'full' }}
      >
        <Switch
          id="catalog-automatic-suggestions"
          label="Automatic topic suggestions"
          labelPlacement="start"
          hint="Suggest related topics as you write."
          hintDetail="Early design concept, available for limited testing while the settings flow is refined."
          action="switch-demo"
        />
      </CatalogExample>
      <CatalogExample label="Setting Commands" viewport={{ width: 'full' }}>
        <List gap="m">
          <Switch
            label="Group Tickets"
            labelPlacement="start"
            hint="Keep related tickets together as they arrive."
            action="switch-demo"
          />
          <Switch
            label="Review Rules"
            labelPlacement="start"
            hint="Review matching tickets before the rules run."
            labelAccessory={
              <PopupMenu
                label="Rule Actions"
                icon={<LucideIcon icon={Ellipsis} name="ellipsis" />}
                caret={false}
                size="compact"
                items={[{ label: 'Inspect Rule', action: 'log-more' }]}
              />
            }
            action="switch-demo"
          />
          <Switch
            label="Remember Disk"
            labelPlacement="start"
            hint="Keep this disk listed when it is disconnected."
            labelAccessory={
              <Button size="compact" emphasis="secondary" action="log-more">
                Forget
              </Button>
            }
            action="switch-demo"
          />
        </List>
      </CatalogExample>
    </CatalogExampleStack>
  );
}
