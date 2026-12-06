import { Button } from '@kerfjs/ui/button';
import { CatalogExample, CatalogExampleStack } from '@kerfjs/ui/catalog';
import { Checkbox } from '@kerfjs/ui/checkbox';
import { Chip } from '@kerfjs/ui/chip';
import { Form } from '@kerfjs/ui/form';
import { List } from '@kerfjs/ui/list';
import { RadioGroup } from '@kerfjs/ui/radio-group';
import { Row } from '@kerfjs/ui/row';
import { Select } from '@kerfjs/ui/select';
import { Spacer } from '@kerfjs/ui/spacer';
import { Switch } from '@kerfjs/ui/switch';
import { TextField } from '@kerfjs/ui/text-field';

function ScopeChip({ scope }: { scope: string }) {
  return (
    <Chip
      action="log-more"
      actionLabel={`Change scope: ${scope}`}
      size="compact"
    >
      {scope}
    </Chip>
  );
}

export function FormDemo() {
  return (
    <CatalogExampleStack
      label="Form Variants"
      rootAttributes={{ 'data-demo': 'form' }}
    >
      <CatalogExample
        label="Native Validation"
        note="Save or Enter in the field submits the form; the browser checks the required field first, and the page never navigates. The submit handler reads the field with FormData."
        viewport={{ width: 'compact', surface: 'default' }}
      >
        <Form id="form-demo-native" action="form-demo">
          <List gap="s">
            <List controlInsets="rl">
              <TextField
                name="project"
                label="Project Name"
                hint="Required. Press Enter or Save."
                required
              />
            </List>
            <List gap="xs" textInsets="rl">
              <RadioGroup
                ariaLabel="Project Visibility"
                name="visibility"
                value="private"
                choices={[
                  { value: 'private', label: 'Private Project' },
                  { value: 'shared', label: 'Shared Project' },
                ]}
              />
              <Checkbox name="summary" label="Include in weekly summary" />
            </List>
            <Row gap="xs" controlInsets="rl">
              <Spacer flex />
              <Button type="submit" tone="brand">
                Save
              </Button>
            </Row>
          </List>
        </Form>
      </CatalogExample>
      <CatalogExample
        label="Application Validation"
        note="noValidate skips the browser's checks, so the submit handler validates the value and reports the result itself."
        viewport={{ width: 'compact' }}
      >
        <Form id="form-demo-app" action="form-demo" noValidate>
          <List gap="xs" controlInsets="rl">
            <TextField name="project" label="Project Name" required />
            <Row gap="xs">
              <Spacer flex />
              <Button type="submit" tone="brand">
                Save
              </Button>
            </Row>
          </List>
        </Form>
      </CatalogExample>
      <CatalogExample
        label="Field Label Accessories"
        viewport={{ width: 'compact' }}
        rootAttributes={{ 'data-demo-field-accessories': '' }}
      >
        <List gap="s" controlInsets="rl">
          <Select
            name="visibility"
            label="Visibility"
            choices={[{ value: 'project', label: 'Project' }]}
            value="project"
            labelAccessory={<ScopeChip scope="Shared with project" />}
          />
          <Switch
            label="Email Notifications"
            hint="Send a message when a review is ready."
            labelAccessory={<ScopeChip scope="Only on this Mac" />}
          />
          <Switch
            label="Compact Layout"
            labelPlacement="start"
            labelAccessory={<ScopeChip scope="Only this session" />}
          />
          <Checkbox
            label="Subscribe to Summaries"
            labelAccessory={<ScopeChip scope="This account" />}
          />
          <TextField
            label="Display Name"
            shape="pill"
            labelAccessory={<ScopeChip scope="This browser" />}
          />
          <TextField
            label="Project Notes"
            multiline
            labelAccessory={<ScopeChip scope="Only in this project" />}
          />
        </List>
      </CatalogExample>
    </CatalogExampleStack>
  );
}
