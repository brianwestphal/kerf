import { CatalogExample, CatalogExampleStack } from '@kerfjs/ui/catalog';
import { ContentItem } from '@kerfjs/ui/content-item';
import { Disclosure } from '@kerfjs/ui/disclosure';
import { Grid } from '@kerfjs/ui/grid';
import { List } from '@kerfjs/ui/list';
import { Pane } from '@kerfjs/ui/pane';
import { Text } from '@kerfjs/ui/text';
import { TextField } from '@kerfjs/ui/text-field';

const FAQ = [
  {
    id: 'billing',
    title: 'When am I billed?',
    answer: 'On the first of each month, for the seats active the day before.',
  },
  {
    id: 'seats',
    title: 'Can I change the number of seats?',
    answer: 'Yes. Added seats are prorated; removed seats end with the period.',
  },
  {
    id: 'export',
    title: 'How do I export my data?',
    answer: 'Settings › Data › Export creates an archive of every project.',
  },
] as const;

export function DisclosureDemo() {
  return (
    <CatalogExampleStack
      label="Disclosure Variants"
      rootAttributes={{ 'data-demo': 'disclosure' }}
    >
      <CatalogExample
        label="Plain Disclosure"
        note="A native details element: the summary row is a button that Enter and Space toggle, and its arrow follows the live open state. The content starts on the title's text column."
      >
        <List>
          <Disclosure title="Advanced Settings" detail="3 options">
            <Text>
              Proxy, request timeout, and retry limits apply to every connection
              this workspace makes.
            </Text>
          </Disclosure>
        </List>
      </CatalogExample>
      <CatalogExample
        label="Framed and Sunken"
        note="appearance draws the standard neutral border (framed) or the lowered, textured work surface (sunken). Frame one only when it marks a real distinction."
      >
        <List gap="xs">
          <Disclosure title="Release Notes" appearance="framed" open>
            <Text>Faster sync, a new export format, and four fixes.</Text>
          </Disclosure>
          <Disclosure title="Build Log" detail="412 lines" appearance="sunken">
            <Text font="monospace">npm run build — completed in 18.4s</Text>
          </Disclosure>
          <Disclosure
            title="Time Range"
            detail="From Feb 15, 2027 at 02:00 · ends Jun 30, 2027 · max 12 runs · 5 excluded dates · UTC"
            appearance="framed"
            rootAttributes={{ 'data-demo-item': 'time-range-disclosure' }}
            open
          >
            <Grid columns={2} gap="s">
              <TextField label="Starts" type="date" value="2027-02-15" />
              <TextField
                label="Start Time"
                value="02:00"
                hint="24-hour HH:mm"
              />
              <TextField
                label="Ends On"
                type="date"
                value="2027-06-30"
                hint="Empty never ends."
              />
              <TextField label="Time Zone" value="UTC" />
              <TextField label="Max Runs" value="12" />
              <TextField
                label="Exclude Dates"
                value="2027-04-05 – 2027-04-09"
                hint="Optional dates or ranges."
              />
            </Grid>
          </Disclosure>
        </List>
      </CatalogExample>
      <CatalogExample
        label="Embedded in a Content Item"
        note={
          <>
            <code>appearance="embedded"</code> drops the Disclosure's own
            margin, border, and padding inside a ContentItem that already owns
            them, so the arrow sits on the item's content inset and the summary
            is a compact row. Give it content without an inset of its own, such
            as a <code>flush</code> Text.
          </>
        }
        align="none"
        viewport={{ width: 'medium' }}
      >
        <Pane label="Note">
          <ContentItem
            frame="framed"
            rootAttributes={{ 'data-demo-item': 'embedded-disclosure' }}
          >
            <List gap="xs">
              <Text flush>
                Move the export button into the toolbar so it sits beside Share.
              </Text>
              <Disclosure
                title="AI Feedback"
                detail="2 suggestions"
                appearance="embedded"
              >
                <Text flush tone="quiet">
                  Group Export and Share in one control group, and keep Delete
                  in the overflow menu.
                </Text>
              </Disclosure>
            </List>
          </ContentItem>
        </Pane>
      </CatalogExample>
      <CatalogExample
        label="Compact and Quiet"
        note={
          <>
            <code>size="compact"</code> draws a 14px arrow and the extra-small
            type, and its content follows the narrower arrow. With a quiet title
            it is a small gray disclosure for secondary detail inside content,
            such as a note's AI feedback.
          </>
        }
        align="none"
        viewport={{ width: 'medium' }}
      >
        <Pane label="Note">
          <ContentItem
            frame="framed"
            rootAttributes={{ 'data-demo-item': 'compact-disclosure' }}
          >
            <List gap="xs">
              <Text flush>
                Move the export button into the toolbar so it sits beside Share.
              </Text>
              <Disclosure
                title={
                  <Text variant="span" flush tone="quiet">
                    AI Feedback
                  </Text>
                }
                appearance="embedded"
                size="compact"
                open
              >
                <Text flush size="compact" tone="quiet">
                  Group Export and Share in one control group, and keep Delete
                  in the overflow menu.
                </Text>
              </Disclosure>
            </List>
          </ContentItem>
        </Pane>
      </CatalogExample>
      <CatalogExample
        label="Accordion"
        note="Disclosures that share a name form an exclusive group: opening one closes the others (the native details name attribute)."
      >
        <List gap="xs">
          {FAQ.map(({ id, title, answer }) => (
            <Disclosure
              title={title}
              name="disclosure-demo-faq"
              appearance="framed"
              rootAttributes={{ 'data-key': id }}
            >
              <Text>{answer}</Text>
            </Disclosure>
          ))}
        </List>
      </CatalogExample>
    </CatalogExampleStack>
  );
}
