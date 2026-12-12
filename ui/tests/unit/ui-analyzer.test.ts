import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  analyzeUiProject,
  formatUiAnalysisSarif,
  formatUiAnalysisText,
} from '../../analyzer/index.mjs';
import {
  contrastRatio,
  DEFAULT_ON_LOUD,
  literalSchemeColors,
  loudPairContrast,
} from '../../analyzer/loud-pairs.mjs';
import { makeTestTempRoot } from '../helpers/test-temp-root.js';

async function fixture() {
  const root = await makeTestTempRoot('kerf-ui-analyzer-');
  await mkdir(join(root, 'src'));
  await writeFile(
    join(root, '.kerf-ui-profile.json'),
    JSON.stringify({
      schemaVersion: 1,
      scope: 'workspace',
      exceptions: [],
    }),
  );
  await writeFile(
    join(root, 'src/app.css'),
    `.kui-toolbar__private { color: var(--kui-does-not-exist); }
.kui-state-banner .kui-state-banner__private { color: red; }
wa-dialog::part(body) { color: red; }
.app { --kui-private-setting: red; padding: 7px; }
.kui-state-banner { width: 320px; }
.scroll-a, .scroll-b { overflow: auto; }
.inset-a, .inset-b { padding: 8px; }
`,
  );
  await writeFile(
    join(root, 'src/app.tsx'),
    `import './app.css';
import { StateBanner } from '@kerfjs/ui/state-banner';
export const App = ({ dynamic }: { dynamic: string }) => (
  <div class="scroll-a inset-a">
    <div class="scroll-b inset-b">
      <StateBanner className="kui-state-banner kui-value-table" title="Ready" />
      <div className={dynamic} />
    </div>
  </div>
);
`,
  );
  return root;
}

describe('Kerf UI static analyzer', () => {
  const packageProfile = resolve(
    import.meta.dirname,
    '../../ai/application-ui-profile.defaults.json',
  );

  it('reports deprecated vocabulary literals on imported JSX and component calls', async () => {
    const root = await fixture();
    await writeFile(
      join(root, 'src/app.tsx'),
      `import { SegmentedControl } from '@kerfjs/ui/segmented-control';
import { PopupMenu } from '@kerfjs/ui/popup-menu';
import { ToolbarControlGroup } from '@kerfjs/ui/toolbar-control-group';
import { PopupSurface, DialogSurface } from '@kerfjs/ui/surface-scaffold';
import { EditorFrame } from '@kerfjs/ui/editor-frame';
const dynamic = 'small';
export const app = [
  <SegmentedControl size="small" />,
  <SegmentedControl size={dynamic} />,
  <ToolbarControlGroup density={'tight'} menuInset="list-zero" />,
  <PopupSurface inset="standard" />,
  <DialogSurface bodyInset="compact" />,
  <EditorFrame inset="flush" />,
  PopupMenu({ size: 'standard' }),
];
`,
    );
    const report = await analyzeUiProject({ root, profile: packageProfile });
    const warnings = report.diagnostics.filter(
      ({ ruleId }) => ruleId === 'KUI-L026',
    );
    expect(warnings.map(({ message }) => message)).toEqual(
      expect.arrayContaining([
        expect.stringContaining('use "compact"'),
        expect.stringContaining('use "none"'),
        expect.stringContaining('use "default"'),
      ]),
    );
    expect(warnings).toHaveLength(7);
  });

  it('loads workspace and package profiles while analyzing only the selected package', async () => {
    const workspace = await makeTestTempRoot('kerf-ui-analyzer-workspace-');
    const packageRoot = join(workspace, 'packages/web');
    await mkdir(join(packageRoot, 'src'), { recursive: true });
    await mkdir(join(workspace, 'packages/other/src'), { recursive: true });
    await writeFile(
      join(workspace, '.kerf-ui-profile.json'),
      JSON.stringify({
        schemaVersion: 1,
        scope: 'workspace',
        exceptions: [
          {
            id: 'reviewed-spacing',
            rules: ['KUI-L006'],
            target: 'packages/web/src/app.css',
            rationale: 'Existing spacing was reviewed for this package.',
          },
        ],
      }),
    );
    await writeFile(
      join(packageRoot, '.kerf-ui-profile.json'),
      JSON.stringify({ schemaVersion: 1, scope: 'directory' }),
    );
    await writeFile(
      join(packageRoot, 'src/app.css'),
      '.app { padding: 7px; }\n',
    );
    await writeFile(
      join(workspace, 'packages/other/src/app.css'),
      '.other { padding: 7px; }\n',
    );

    const report = await analyzeUiProject({
      root: packageRoot,
      workspaceRoot: workspace,
      profile: packageProfile,
    });
    expect(report.files).toEqual(['src/app.css']);
    expect(report.profile.diagnostics).toEqual([]);
    expect(report.summary.suppressed).toBeGreaterThan(0);
    expect(report.diagnostics.some(({ ruleId }) => ruleId === 'KUI-L006')).toBe(
      false,
    );
    expect(
      report.profile.files?.some((file) =>
        file.endsWith('.kerf-ui-profile.json'),
      ),
    ).toBe(true);
  });

  it('separates definite failures from review findings with ownership evidence', async () => {
    const report = await analyzeUiProject({
      root: await fixture(),
      profile: packageProfile,
    });
    const codes = report.diagnostics.map(({ ruleId }) => ruleId);

    expect(codes).toEqual(
      expect.arrayContaining([
        'KUI-L001',
        'KUI-L002',
        'KUI-L003',
        'KUI-L004',
        'KUI-L006',
        'KUI-L007',
        'KUI-L008',
        'KUI-L010',
        'KUI-L011',
        'KUI-L012',
        'KUI-L019',
      ]),
    );
    expect(report.summary.errors).toBeGreaterThanOrEqual(4);
    // `.kui-state-banner { width }` is a KUI-L019 error, not a review finding.
    expect(report.summary.review).toBeGreaterThanOrEqual(3);
    expect(report.root).toBe('.');
    expect(JSON.stringify(report)).not.toContain(tmpdir());
    expect(
      report.diagnostics.find(({ ruleId }) => ruleId === 'KUI-L003')?.chain,
    ).toEqual(
      expect.arrayContaining([
        '@kerfjs/ui:state-banner',
        '@kerfjs/ui:value-table',
      ]),
    );
  });

  it('applies only exact profile exceptions and stays deterministic', async () => {
    const root = await makeTestTempRoot('kerf-ui-analyzer-exact-exception-');
    await mkdir(join(root, 'src'));
    const css = '.app { padding: 7px; }';
    await writeFile(join(root, 'src/reviewed.css'), css);
    await writeFile(join(root, 'src/unreviewed.css'), css);
    await writeFile(
      join(root, '.kerf-ui-profile.json'),
      JSON.stringify({
        schemaVersion: 1,
        scope: 'workspace',
        exceptions: [
          {
            id: 'legacy-spacing',
            rules: ['KUI-L006'],
            target: 'src/reviewed.css',
            rationale: 'Legacy spacing is isolated until the next redesign.',
          },
        ],
      }),
    );
    const first = await analyzeUiProject({ root, profile: packageProfile });
    const second = await analyzeUiProject({ root, profile: packageProfile });

    expect(first).toEqual(second);
    expect(first.diagnostics).toEqual([
      expect.objectContaining({
        ruleId: 'KUI-L006',
        location: expect.objectContaining({ file: 'src/unreviewed.css' }),
      }),
    ]);
    expect(first.suppressed).toEqual([
      expect.objectContaining({
        ruleId: 'KUI-L006',
        exceptionId: 'legacy-spacing',
        location: expect.objectContaining({ file: 'src/reviewed.css' }),
      }),
    ]);
    expect(first.summary.suppressed).toBe(1);
  });

  it('identifies suppressed findings and warns only for missing or analyzed unused exceptions', async () => {
    const root = await makeTestTempRoot('kerf-ui-analyzer-exceptions-');
    await mkdir(join(root, 'src'));
    await writeFile(join(root, 'src/app.css'), '.app { padding: 7px; }');
    await writeFile(
      join(root, 'src/app.tsx'),
      'export const App = () => <div />;',
    );
    await writeFile(
      join(root, '.kerf-ui-profile.json'),
      JSON.stringify({
        schemaVersion: 1,
        scope: 'workspace',
        exceptions: [
          {
            id: 'used',
            rules: ['KUI-L006'],
            target: 'src/app.css',
            rationale: 'Reviewed legacy spacing.',
          },
          {
            id: 'unused',
            rules: ['KUI-L006'],
            target: 'src/app.tsx',
            rationale: 'Reviewed legacy spacing.',
          },
          {
            id: 'missing',
            rules: ['KUI-L006'],
            target: 'src/gone.css',
            rationale: 'Reviewed legacy spacing.',
          },
        ],
      }),
    );
    const full = await analyzeUiProject({ root });
    expect(full.suppressed).toEqual([
      expect.objectContaining({
        ruleId: 'KUI-L006',
        exceptionId: 'used',
        consumer: 'src',
        location: expect.objectContaining({ file: 'src/app.css' }),
      }),
    ]);
    expect(full.summary).toMatchObject({
      errors: 0,
      warnings: 2,
      suppressed: 1,
    });
    expect(
      full.profile.diagnostics.map(({ code, severity }) => [code, severity]),
    ).toEqual([
      ['KUI-P032', 'warning'],
      ['KUI-P031', 'warning'],
    ]);
    expect(formatUiAnalysisText(full)).toContain('warning KUI-P031');
    expect(
      (formatUiAnalysisSarif(full) as { runs: Array<{ results: unknown[] }> })
        .runs[0].results,
    ).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ ruleId: 'KUI-P032', level: 'warning' }),
      ]),
    );

    const partial = await analyzeUiProject({ root, paths: ['src/app.tsx'] });
    expect(partial.profile.diagnostics.map(({ code }) => code)).toEqual([
      'KUI-P032',
      'KUI-P031',
    ]);
    const cssOnly = await analyzeUiProject({ root, paths: ['src/app.css'] });
    expect(cssOnly.profile.diagnostics.map(({ code }) => code)).toEqual([
      'KUI-P031',
    ]);
  });

  it('classifies finite app class branches and keeps unconstrained values under review', async () => {
    const root = await makeTestTempRoot('kerf-ui-analyzer-classes-');
    await mkdir(join(root, 'src'));
    await writeFile(
      join(root, 'src/app.tsx'),
      `type Role = 'user' | 'assistant';
export const App = ({ role, editing, unknown }: { role: Role; editing: boolean; unknown: string }) => <>
  <div class={editing ? 'note-card note-card--editing' : 'note-card'} />
  <div class={\`note-card\${editing ? ' note-card--editing' : ''}\`} />
  <div class={\`message message--\${role}\`} />
  <div class={\`message message--\${unknown}\`} />
  <div class={unknown} />
  <div class={editing ? 'note-card' : 'kui-toolbar'} />
</>;
`,
    );
    const report = await analyzeUiProject({ root });
    expect(
      report.diagnostics.filter(({ ruleId }) => ruleId === 'KUI-L008'),
    ).toHaveLength(3);
  });

  it('classifies forwarded literal unions and nullish fallbacks under strict null checks', async () => {
    const root = await makeTestTempRoot('kerf-ui-analyzer-forwarded-');
    await mkdir(join(root, 'src'));
    await writeFile(
      join(root, 'tsconfig.json'),
      JSON.stringify({ compilerOptions: { strict: true, jsx: 'preserve' } }),
    );
    await writeFile(
      join(root, 'src/app.tsx'),
      `import { Pane } from '@kerfjs/ui/pane';
type RootClass = 'alpha-panel' | 'beta-panel';
export function Wrapper({ className }: { className?: RootClass }) {
  return <Pane className={className} />;
}
export function Examples(props: { name?: RootClass | null; mixed: RootClass | number; unknown?: string }) {
  return <>
    <Pane className={(props.name)} />
    <Pane className={props.name ?? 'fallback-panel'} />
    <Pane className={props.mixed} />
    <Pane className={props.unknown} />
  </>;
}
`,
    );
    const report = await analyzeUiProject({ root });
    expect(
      report.diagnostics
        .filter(({ ruleId }) => ruleId === 'KUI-L008')
        .map(({ location }) => location.line),
    ).toEqual([10, 11]);
  });

  it('attributes scroll and inset declarations only to selector subjects', async () => {
    const root = await makeTestTempRoot('kerf-ui-analyzer-subjects-');
    await mkdir(join(root, 'src'));
    await writeFile(
      join(root, 'src/app.css'),
      `.chat-composer .chat-input { overflow-y: auto; padding: 8px; }
.panel .actual-scroll { overflow: auto; }
.panel .actual-inset { padding: 8px; }
.other, .alternate .extra-scroll { overflow: auto; }
`,
    );
    await writeFile(
      join(root, 'src/app.tsx'),
      `import './app.css';
export const App = () => <>
  <div class="chat-composer"><div class="chat-input" /></div>
  <div class="panel actual-scroll actual-inset">
    <div class="actual-scroll actual-inset" />
  </div>
  <div class="alternate"><div class="extra-scroll" /></div>
</>;
`,
    );

    const report = await analyzeUiProject({ root });
    const nested = report.diagnostics.filter(({ ruleId }) =>
      ['KUI-L004', 'KUI-L007'].includes(ruleId),
    );
    expect(nested.map(({ ruleId }) => ruleId)).toEqual([
      'KUI-L004',
      'KUI-L007',
    ]);
    expect(JSON.stringify(nested)).not.toContain('chat-composer');
    expect(JSON.stringify(nested)).not.toContain('alternate');
  });

  it('restarts the inset chain at absolute and fixed children', async () => {
    const root = await makeTestTempRoot('kerf-ui-analyzer-position-');
    await mkdir(join(root, 'src'));
    await writeFile(
      join(root, 'src/app.css'),
      `.frame, .abs, .fixed, .inner, .sticky { padding: 8px; }
.frame { position: relative; }
.frame > .abs { position: absolute; }
.fixed { position: Fixed; }
.plain-layer { position: absolute; }
.sticky { position: sticky; }
`,
    );
    await writeFile(
      join(root, 'src/app.tsx'),
      `import './app.css';
export const App = () => <div class="frame">
  <div class="abs"><div class="inner" /></div>
  <div class="fixed"><div class="inner" /></div>
  <div class="plain-layer"><div class="inner" /></div>
  <div class="sticky" />
</div>;`,
    );
    const report = await analyzeUiProject({ root });
    expect(
      report.diagnostics
        .filter(({ ruleId }) => ruleId === 'KUI-L004')
        .map(({ evidence }) => (evidence as { classes: string[] }).classes),
    ).toEqual([['inner'], ['inner'], ['sticky']]);
  });

  it('distinguishes nested inset surfaces from repeated padding', async () => {
    const root = await makeTestTempRoot('kerf-ui-analyzer-surfaces-');
    await mkdir(join(root, 'src'));
    await writeFile(
      join(root, 'component-composition.json'),
      JSON.stringify({
        schemaVersion: 1,
        package: '@acme/ui',
        entries: [
          {
            key: '@acme/ui:preview',
            package: '@acme/ui',
            id: 'preview',
            name: 'Preview',
            boundaries: {
              rootClass: 'declared-surface',
              publicClasses: ['declared-surface'],
            },
            layout: {
              roles: ['content'],
              geometry: {
                margin: 'none',
                border: 'none',
                padding: 'self',
                role: 'surface',
              },
            },
          },
        ],
      }),
    );
    await writeFile(
      join(root, '.kerf-ui-profile.json'),
      JSON.stringify({
        schemaVersion: 1,
        scope: 'workspace',
        catalogs: [
          {
            package: '@acme/ui',
            composition: {
              path: './component-composition.json',
              schemaVersion: 1,
            },
          },
        ],
      }),
    );
    await writeFile(
      join(root, 'src/app.css'),
      `.outer, .plain, .background, .border, .zero-border, .transparent, .outline, .field, .declared-surface { padding: 8px; }
.background { background: #fff; }
.border { border: 1px solid black; }
.zero-border { border: 0; }
.transparent { background: transparent; }
.outline { outline: 1px solid black; }
`,
    );
    await writeFile(
      join(root, 'src/app.tsx'),
      `import './app.css';
export const App = () => <div class="outer">
  <div class="plain" /><div class="background" /><div class="border" />
  <div class="zero-border" /><div class="transparent" /><div class="outline" />
  <textarea class="field" /><div class="declared-surface" />
</div>;
`,
    );
    const report = await analyzeUiProject({ root });
    const repeated = report.diagnostics.filter(
      ({ ruleId }) => ruleId === 'KUI-L004',
    );
    expect(report.profile.diagnostics).toEqual([]);
    expect(
      repeated.map(
        ({ evidence }) => (evidence as { classes: string[] }).classes,
      ),
    ).toEqual([['plain'], ['zero-border'], ['transparent']]);
  });

  it('supports staged adoption and cataloged shadow-part extension points', async () => {
    const root = await makeTestTempRoot('kerf-ui-analyzer-parts-');
    await mkdir(join(root, 'src'));
    await writeFile(
      join(root, 'component-composition.json'),
      JSON.stringify({
        schemaVersion: 1,
        package: '@acme/ui',
        entries: [
          {
            key: '@acme/ui:widget',
            package: '@acme/ui',
            id: 'widget',
            name: 'Widget',
            boundaries: {
              rootClass: 'acme-widget',
              publicClasses: ['acme-widget'],
              publicTokens: [],
              publicParts: ['label'],
            },
            cssValueProps: [
              {
                path: 'gap',
                grammar: 'length',
                helpers: ['rem'],
                shorthands: ['tight'],
                canonicalShorthands: ['tight'],
                exceptionalShorthands: [],
                rawPolicy: 'forbid',
                examples: ['gap="tight"'],
              },
            ],
          },
        ],
      }),
    );
    await writeFile(
      join(root, '.kerf-ui-profile.json'),
      JSON.stringify({
        schemaVersion: 1,
        scope: 'workspace',
        catalogs: [
          {
            package: '@acme/ui',
            composition: {
              path: './component-composition.json',
              schemaVersion: 1,
            },
          },
        ],
      }),
    );
    await writeFile(
      join(root, 'src/app.css'),
      '.acme-widget::part(label) { color: green; }\n.other-widget::part(label) { color: red; }\n.acme-widget::part(private) { color: red; }',
    );
    await writeFile(
      join(root, 'src/app.jsx'),
      `import { Widget } from '@acme/ui'; export const App = () => <Widget gap="13px" />;`,
    );

    const report = await analyzeUiProject({ root, adoption: true });

    expect(report.diagnostics).toEqual([
      expect.objectContaining({
        ruleId: 'KUI-L011',
        severity: 'review',
        evidence: expect.objectContaining({ part: 'label' }),
      }),
      expect.objectContaining({
        ruleId: 'KUI-L011',
        severity: 'review',
        evidence: expect.objectContaining({ part: 'private' }),
      }),
      expect.objectContaining({
        ruleId: 'KUI-L013',
        severity: 'error',
        evidence: expect.objectContaining({ component: '@acme/ui:widget' }),
      }),
    ]);
    expect(report.summary).toMatchObject({ errors: 1, review: 2 });
  });

  it('enforces cataloged CSS value grammars in JavaScript, TSX, and nested values', async () => {
    const root = await makeTestTempRoot('kerf-ui-analyzer-values-');
    await mkdir(join(root, 'src'));
    await writeFile(
      join(root, 'src/values.js'),
      `import { List, flex, plus, rem, px } from '@kerfjs/ui';
List({ gap: '11px' });
List({ gap: flex(1) });
List({ gap: plus(rem(1), px(2)) });
List({ gap: 'xl' });
`,
    );
    await writeFile(
      join(root, 'src/values.tsx'),
      `import { ListItem, Select } from '@kerfjs/ui';
export const Values = () => <><ListItem style="color: red" /><Select choices={[{ label: 'A', value: 'a', color: '#fff' }]} /></>;
`,
    );
    await writeFile(
      join(root, 'src/dynamic.tsx'),
      `import { ListItem } from '@kerfjs/ui'; const declarations = getStyle(); export const Dynamic = () => <ListItem style={declarations} />;`,
    );

    const report = await analyzeUiProject({ root, profile: packageProfile });
    expect(report.diagnostics.map(({ ruleId }) => ruleId)).toEqual(
      expect.arrayContaining([
        'KUI-L013',
        'KUI-L014',
        'KUI-L015',
        'KUI-L016',
        'KUI-L017',
      ]),
    );
    expect(
      report.diagnostics.find(({ ruleId }) => ruleId === 'KUI-L014')?.message,
    ).toContain('`rem()`');
    expect(report.files).toEqual([
      'src/dynamic.tsx',
      'src/values.js',
      'src/values.tsx',
    ]);
    expect(
      report.diagnostics.filter(({ ruleId }) => ruleId === 'KUI-L016'),
    ).toHaveLength(2);
  });

  it('resolves same-named catalog entries to the importable Kerf component', async () => {
    // The composition catalog names both the Kerf Select and the Web Awesome
    // wa-select "Select" (likewise Skeleton / wa-skeleton, Badge / wa-badge).
    // Only the Kerf entries carry CSS-value contracts, so a name-keyed lookup
    // that let the Web Awesome entry win silently skipped them.
    const root = await makeTestTempRoot('kerf-ui-analyzer-collide-');
    await mkdir(join(root, 'src'));
    await writeFile(
      join(root, 'src/barrel.tsx'),
      `import { Select, colorVar } from '@kerfjs/ui';
export const A = () => <Select choices={[{ label: 'A', value: 'a', color: colorVar('--app-color') }]} />;
`,
    );
    await writeFile(
      join(root, 'src/subpath.tsx'),
      `import { Select } from '@kerfjs/ui/select';
import { Skeleton } from '@kerfjs/ui/skeleton';
export const B = () => <><Select choices={[{ label: 'B', value: 'b', color: '#fff' }]} /><Skeleton width="13px" /></>;
`,
    );
    await writeFile(
      join(root, 'src/namespace.ts'),
      `import * as ui from '@kerfjs/ui';
ui.Select({ choices: [{ label: 'C', value: 'c', color: ui.colorVar('--app-color') }] });
`,
    );

    const report = await analyzeUiProject({ root, profile: packageProfile });
    const found = report.diagnostics.map(({ ruleId, location, evidence }) => ({
      ruleId,
      file: location.file,
      component: (evidence as { component?: string } | undefined)?.component,
    }));
    expect(found).toEqual(
      expect.arrayContaining([
        {
          ruleId: 'KUI-L014',
          file: 'src/barrel.tsx',
          component: '@kerfjs/ui:select',
        },
        {
          ruleId: 'KUI-L013',
          file: 'src/subpath.tsx',
          component: '@kerfjs/ui:select',
        },
        {
          ruleId: 'KUI-L013',
          file: 'src/subpath.tsx',
          component: '@kerfjs/ui:skeleton',
        },
        {
          ruleId: 'KUI-L014',
          file: 'src/namespace.ts',
          component: '@kerfjs/ui:select',
        },
      ]),
    );
    expect(
      report.diagnostics.find(
        ({ ruleId, location }) =>
          ruleId === 'KUI-L014' && location.file === 'src/barrel.tsx',
      )?.message,
    ).toBe(
      '`colorVar()` produces the wrong grammar for `Select.choices[].color`; use `uiColor()` or `foregroundColorVar()` or `foregroundColor()`.',
    );
  });

  it('flags a foreground color helper passed to a ChoiceChips swatch fill', async () => {
    // A swatch is a fill: `fillColor()` is the literal builder for it.
    // `foregroundColor()` still type-checks there (a CssForegroundColor is a
    // CssColor), so the analyzer is what points the author at the fill twin.
    const root = await makeTestTempRoot('kerf-ui-analyzer-swatch-');
    await mkdir(join(root, 'src'));
    await writeFile(
      join(root, 'src/swatch.tsx'),
      `import { ChoiceChips } from '@kerfjs/ui/choice-chips';
import { fillColor, foregroundColor, uiColor } from '@kerfjs/ui/css-values';
export const A = () => <ChoiceChips name="c" label="C" value="a" choices={[
  { value: 'a', label: 'A', swatch: foregroundColor('#3b82f6') },
  { value: 'b', label: 'B', swatch: fillColor('#22c55e') },
  { value: 'c', label: 'C', swatch: uiColor('brand-fill-loud') },
  { value: 'd', label: 'D', swatch: 'transparent' },
]} />;
`,
    );

    const report = await analyzeUiProject({ root, profile: packageProfile });
    const swatch = report.diagnostics.filter(
      ({ evidence }) =>
        (evidence as { path?: string } | undefined)?.path ===
        'choices[].swatch',
    );
    expect(swatch.map(({ ruleId }) => ruleId)).toEqual(['KUI-L014']);
    expect(swatch[0]?.message).toBe(
      '`foregroundColor()` produces the wrong grammar for `ChoiceChips.choices[].swatch`; use `transparent` or `fillColor()` or `uiColor()` or `colorVar()`.',
    );
  });

  it('flags a foreground color helper passed to a row iconTile fill through object-member paths', async () => {
    // `iconTile` is a tone string or `{ color, foreground? }`. The catalog path
    // `iconTile.color` walks into the object literal; a tone string has no
    // members and is skipped. `foreground` keeps accepting foreground helpers.
    const root = await makeTestTempRoot('kerf-ui-analyzer-icon-tile-');
    await mkdir(join(root, 'src'));
    await writeFile(
      join(root, 'src/rows.tsx'),
      `import { ListItem, ListItemLink } from '@kerfjs/ui/list-item';
import { ListActionRow } from '@kerfjs/ui/list-action-row';
import * as css from '@kerfjs/ui/css-values';
import { colorVar, fillColor, foregroundColor, foregroundColorVar, uiColor } from '@kerfjs/ui/css-values';
export const A = () => <ListItem label="A" iconTile={{ color: foregroundColor('#e5484d') }} />;
export const B = () => <ListItemLink href="/b" label="B" iconTile={{ color: css.foregroundColor('#e5484d'), foreground: foregroundColor('white') }} />;
export const C = () => <ListActionRow label="C" iconTile={{ color: foregroundColorVar('--app-ink') }} />;
export const D = () => <ListItem label="D" iconTile={{ color: fillColor('#e5484d'), foreground: foregroundColor('white') }} />;
export const E = () => <ListItem label="E" iconTile={{ color: uiColor('brand-fill-loud'), foreground: uiColor('brand-on-loud') }} />;
export const F = () => <ListItemLink href="/f" label="F" iconTile={{ color: colorVar('--app-tile'), foreground: foregroundColorVar('--app-tile-ink') }} />;
export const G = () => <ListActionRow label="G" iconTile="brand" />;
export const H = () => <ListItem label="H" iconTile={'success'} />;
export const I = () => <ListItem label="I" iconTile={{ color: fillColor('#22c55e'), foreground: fillColor('#ffffff') }} />;
export const J = () => <ListItem label="J" iconTile={{ color: '#e5484d' }} />;
export const K = () => ListItem({ label: 'K', iconTile: { color: foregroundColor('#000000') } });
`,
    );

    const report = await analyzeUiProject({ root, profile: packageProfile });
    const tile = report.diagnostics
      .filter(({ evidence }) =>
        (evidence as { path?: string } | undefined)?.path?.startsWith(
          'iconTile.',
        ),
      )
      .map(({ ruleId, location, evidence }) => ({
        ruleId,
        line: location.line,
        path: (evidence as { path: string }).path,
        helper: (evidence as { helper?: string }).helper,
      }));
    expect(tile).toEqual([
      {
        ruleId: 'KUI-L014',
        line: 5,
        path: 'iconTile.color',
        helper: 'foregroundColor',
      },
      {
        ruleId: 'KUI-L014',
        line: 6,
        path: 'iconTile.color',
        helper: 'foregroundColor',
      },
      {
        ruleId: 'KUI-L014',
        line: 7,
        path: 'iconTile.color',
        helper: 'foregroundColorVar',
      },
      {
        ruleId: 'KUI-L014',
        line: 13,
        path: 'iconTile.foreground',
        helper: 'fillColor',
      },
      {
        ruleId: 'KUI-L013',
        line: 14,
        path: 'iconTile.color',
        helper: undefined,
      },
      {
        ruleId: 'KUI-L014',
        line: 15,
        path: 'iconTile.color',
        helper: 'foregroundColor',
      },
    ]);
    const first = report.diagnostics.find(
      ({ evidence }) =>
        (evidence as { path?: string } | undefined)?.path === 'iconTile.color',
    );
    expect(first?.message).toBe(
      '`foregroundColor()` produces the wrong grammar for `ListItem.iconTile.color`; use `fillColor()` or `uiColor()` or `colorVar()`.',
    );
  });

  it('never treats a helper export as the component its entry describes', async () => {
    // The selection catalog lists helpers beside the render function
    // (`Select` ships `uiColor`/`colorVar`, `List` ships `flex`/`rem`). A
    // helper called with an object whose keys match a contract path is not
    // that component and must not inherit its CSS-value contracts.
    const root = await makeTestTempRoot('kerf-ui-analyzer-helpers-');
    await mkdir(join(root, 'src'));
    await writeFile(
      join(root, 'src/helpers.ts'),
      `import * as ui from '@kerfjs/ui';
import { List, Select, flex, uiColor } from '@kerfjs/ui';
uiColor({ choices: [{ label: 'A', value: 'a', color: '#fff' }] });
ui.colorVar({ choices: [{ label: 'B', value: 'b', color: 'red' }] });
flex({ gap: '12px', flex: 'grow' });
Select({ choices: [{ label: 'C', value: 'c', color: '#000' }] });
List({ gap: '13px' });
`,
    );

    const report = await analyzeUiProject({ root, profile: packageProfile });
    const found = report.diagnostics
      .filter(({ ruleId }) => ['KUI-L013', 'KUI-L014'].includes(ruleId))
      .map(({ ruleId, location, evidence }) => ({
        ruleId,
        line: location.line,
        component: (evidence as { component?: string } | undefined)?.component,
      }));
    expect(found).toEqual([
      { ruleId: 'KUI-L013', line: 6, component: '@kerfjs/ui:select' },
      { ruleId: 'KUI-L013', line: 7, component: '@kerfjs/ui:list' },
    ]);
  });

  it('emits portable text and SARIF contracts', async () => {
    const report = await analyzeUiProject({
      root: await fixture(),
      profile: packageProfile,
    });
    const text = formatUiAnalysisText(report);
    const sarif = formatUiAnalysisSarif(report);

    expect(text).toContain('KUI-L001');
    expect(text).toContain('Kerf UI analysis:');
    expect(sarif).toMatchObject({
      version: '2.1.0',
      runs: [
        {
          tool: { driver: { name: '@kerfjs/ui analyzer' } },
          results: expect.arrayContaining([
            expect.objectContaining({ ruleId: 'KUI-L001', level: 'error' }),
          ]),
        },
      ],
    });
  });

  it('reports CSS parser edges without throwing and does not invent TSX failures', async () => {
    const root = await makeTestTempRoot('kerf-ui-analyzer-edge-');
    await mkdir(join(root, 'src'));
    await writeFile(join(root, 'src/broken.css'), '.broken { padding: ;');
    await writeFile(
      join(root, 'src/dynamic.tsx'),
      'export const Dynamic = ({ c }: { c: string }) => <div class={c} />;',
    );

    const report = await analyzeUiProject({ root });
    expect(report.diagnostics).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ ruleId: 'KUI-L009', severity: 'error' }),
        expect.objectContaining({ ruleId: 'KUI-L008', severity: 'review' }),
      ]),
    );
    expect(
      report.diagnostics.filter(({ ruleId }) => ruleId === 'KUI-L001'),
    ).toHaveLength(0);
  });

  it('keeps the known-good monorepo fixture within a zero-false-positive budget', async () => {
    const root = await makeTestTempRoot('kerf-ui-analyzer-clean-');
    await mkdir(join(root, 'packages/app/src'), { recursive: true });
    await writeFile(
      join(root, 'packages/app/src/app.css'),
      '.app-shell { padding: var(--kui-layout-item-padding); }',
    );
    await writeFile(
      join(root, 'packages/app/src/app.tsx'),
      `import { StateBanner } from '@kerfjs/ui/state-banner';
export const App = () => <StateBanner title="Ready" />;`,
    );

    const report = await analyzeUiProject({ root });
    expect(report.summary).toMatchObject({ errors: 0, review: 0 });
    expect(report.files).toEqual([
      'packages/app/src/app.css',
      'packages/app/src/app.tsx',
    ]);
  });

  it('excludes nested Claude worktrees from recursive source discovery', async () => {
    const root = await makeTestTempRoot('kerf-ui-analyzer-worktrees-');
    await mkdir(join(root, 'src'), { recursive: true });
    await mkdir(join(root, 'tools/.claude/worktrees/generated/src'), {
      recursive: true,
    });
    await mkdir(join(root, 'tools/worktrees'), { recursive: true });
    await writeFile(
      join(root, 'src/app.css'),
      '.app { padding: var(--kui-layout-item-padding); }',
    );
    await writeFile(
      join(root, 'tools/.claude/worktrees/generated/src/copied.css'),
      '.copied { color: var(--kui-not-public); padding: 7px; }',
    );
    await writeFile(
      join(root, 'tools/worktrees/kept.css'),
      '.kept { padding: var(--kui-layout-item-padding); }',
    );

    const report = await analyzeUiProject({ root });

    expect(report.files).toEqual(['src/app.css', 'tools/worktrees/kept.css']);
    expect(report.diagnostics).toEqual([]);
    const explicitlyTargeted = await analyzeUiProject({
      root,
      paths: ['tools/.claude/worktrees/generated/src/copied.css'],
    });
    expect(explicitlyTargeted.files).toEqual([]);
    expect(explicitlyTargeted.diagnostics).toEqual([]);
  });

  it('excludes gitignored and Playwright-generated output from recursive source discovery', async () => {
    const root = await makeTestTempRoot('kerf-ui-analyzer-gitignore-');
    execFileSync('git', ['init', '--quiet'], { cwd: root });
    await mkdir(join(root, 'src'), { recursive: true });
    await mkdir(join(root, 'generated-report/trace'), { recursive: true });
    await mkdir(join(root, 'playwright-report/trace'), { recursive: true });
    await writeFile(
      join(root, '.gitignore'),
      'generated-report/\n*.local.css\n',
    );
    await writeFile(
      join(root, 'src/app.css'),
      '.app { padding: var(--kui-layout-item-padding); }',
    );
    const offending = '.copied { color: var(--kui-not-public); padding: 7px; }';
    await writeFile(join(root, 'generated-report/trace/module.css'), offending);
    await writeFile(join(root, 'src/scratch.local.css'), offending);
    // Not gitignored here: the Playwright report directory name alone
    // excludes it, which also covers projects outside a Git work tree.
    await writeFile(
      join(root, 'playwright-report/trace/module.css'),
      offending,
    );

    const report = await analyzeUiProject({ root });

    expect(report.files).toEqual(['src/app.css']);
    expect(report.diagnostics).toEqual([]);
  });

  it('accepts an individual source path and enforces the five-step spacing scale', async () => {
    const root = await makeTestTempRoot('kerf-ui-analyzer-file-');
    await mkdir(join(root, 'src'));
    await writeFile(join(root, 'src/app.css'), '.app { gap: 12px; }');

    const report = await analyzeUiProject({
      root,
      paths: ['src/app.css'],
      profile: packageProfile,
    });

    expect(report.files).toEqual(['src/app.css']);
    expect(report.diagnostics).toEqual([
      expect.objectContaining({
        ruleId: 'KUI-L006',
        evidence: expect.objectContaining({ pixels: 12 }),
      }),
    ]);
  });

  it('surfaces invalid profile configuration as a failing portable diagnostic', async () => {
    const root = await makeTestTempRoot('kerf-ui-analyzer-profile-');
    const profile = join(root, 'invalid-profile.json');
    await writeFile(profile, '{');

    const report = await analyzeUiProject({ root, profile });

    expect(report.summary.errors).toBe(1);
    expect(report.profile.diagnostics).toEqual([
      expect.objectContaining({
        code: 'KUI-P019',
        source: 'invalid-profile.json',
      }),
    ]);
    expect(formatUiAnalysisText(report)).toContain('error KUI-P019');
    const sarif = formatUiAnalysisSarif(report) as {
      runs: Array<{ results: unknown[] }>;
    };
    expect(sarif.runs[0].results).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ ruleId: 'KUI-P019', level: 'error' }),
      ]),
    );
  });

  it('isolates imported styles and directory policy across monorepo siblings', async () => {
    const root = await makeTestTempRoot('kerf-ui-analyzer-scopes-');
    await mkdir(join(root, 'packages/a/src'), { recursive: true });
    await mkdir(join(root, 'packages/b/src'), { recursive: true });
    await mkdir(join(root, 'shared'));
    await writeFile(
      join(root, 'packages/a/.kerf-ui-profile.json'),
      JSON.stringify({
        schemaVersion: 1,
        scope: 'directory',
        exceptions: [
          {
            id: 'package-a-spacing',
            rules: ['KUI-L006'],
            target: 'shared/shared.css',
            rationale: 'Package A retains its measured legacy inset.',
          },
        ],
      }),
    );
    await writeFile(
      join(root, 'packages/a/src/app.css'),
      '.same-name { overflow: auto; }',
    );
    await writeFile(
      join(root, 'shared/shared.css'),
      '.shared-policy { padding: 7px; }',
    );
    await writeFile(
      join(root, 'packages/a/src/app.tsx'),
      "import './app.css'; import '../../../shared/shared.css'; export const A = () => <div class=\"same-name shared-policy\" />;",
    );
    await writeFile(
      join(root, 'packages/b/src/app.css'),
      '@import url(./child.css); .same-name { color: red; }',
    );
    await writeFile(
      join(root, 'packages/b/src/child.css'),
      '.child { overflow: auto; }',
    );
    await writeFile(
      join(root, 'packages/b/src/app.tsx'),
      'import \'./app.css\'; import \'../../../shared/shared.css\'; export const B = () => <div class="same-name shared-policy"><div class="child" /></div>;',
    );

    const packageA = await analyzeUiProject({
      root,
      paths: ['packages/a/src/app.tsx'],
    });
    expect(
      packageA.diagnostics.filter(({ ruleId }) => ruleId === 'KUI-L006'),
    ).toHaveLength(0);
    expect(packageA.summary.suppressed).toBe(1);

    const report = await analyzeUiProject({
      root,
      paths: ['packages/a/src/app.tsx', 'packages/b/src/app.tsx'],
    });

    expect(
      report.diagnostics.filter(({ ruleId }) => ruleId === 'KUI-L006'),
    ).toEqual([
      expect.objectContaining({
        location: expect.objectContaining({ file: 'shared/shared.css' }),
        evidence: expect.objectContaining({
          consumers: {
            active: ['packages/b/src'],
            suppressed: ['packages/a/src'],
          },
        }),
      }),
    ]);
    expect(
      report.diagnostics.filter(({ ruleId }) => ruleId === 'KUI-L007'),
    ).toHaveLength(0);
    expect(report.summary.suppressed).toBe(0);
    expect(report.suppressed).toEqual([
      expect.objectContaining({
        ruleId: 'KUI-L006',
        exceptionId: 'package-a-spacing',
        consumer: 'packages/a/src',
        location: expect.objectContaining({ file: 'shared/shared.css' }),
      }),
    ]);
    expect(report.files).toContain('packages/b/src/child.css');
    expect(report.profile.files).toContain('packages/a/.kerf-ui-profile.json');
  });
});

// KF-J0MCPN: Web Awesome scope classes and token writes in application CSS.
describe('KUI-L024 / KUI-L025 Web Awesome names in application CSS', () => {
  async function analyze(css: string, dependencies: Record<string, string>) {
    const root = await makeTestTempRoot('kerf-ui-analyzer-wa-');
    await mkdir(join(root, 'src'));
    await writeFile(
      join(root, 'package.json'),
      JSON.stringify({ name: 'wa-app', dependencies }),
    );
    await writeFile(join(root, 'src/theme.css'), css);
    const report = await analyzeUiProject({ root, paths: ['src/theme.css'] });
    return report.diagnostics
      .filter(({ ruleId }) => ruleId === 'KUI-L024' || ruleId === 'KUI-L025')
      .map(({ ruleId, severity, location }) => ({
        ruleId,
        severity,
        line: location.line,
      }));
  }

  it('reports a Web Awesome scope class in a selector, with or without Web Awesome', async () => {
    const css =
      '.wa-dark .panel { color: red; }\n.wa-darkish { color: red; }\n.card.wa-invert { color: red; }\n.kui-dark .panel { color: red; }';
    const variants: Record<string, string>[] = [
      {},
      { '@awesome.me/webawesome': '^3.14.0' },
    ];
    for (const dependencies of variants)
      expect(await analyze(css, dependencies)).toEqual([
        { ruleId: 'KUI-L024', severity: 'review', line: 1 },
        { ruleId: 'KUI-L024', severity: 'review', line: 3 },
      ]);
  });

  it('reports a Web Awesome token write that nothing reads without Web Awesome', async () => {
    const css =
      ':root {\n  --wa-form-control-height: 3rem;\n  --wa-font-size-m: 17px;\n}';
    // foundation.css reads --wa-font-size-m into --kui-font-m, so that write
    // themes Kerf; --wa-form-control-height feeds nothing without Web Awesome.
    expect(await analyze(css, {})).toEqual([
      { ruleId: 'KUI-L025', severity: 'review', line: 2 },
    ]);
    expect(await analyze(css, { '@awesome.me/webawesome': '^3.14.0' })).toEqual(
      [],
    );
  });
});

describe('KUI-L018 loud fill / on-loud pairing', () => {
  const tones = ['neutral', 'brand', 'success', 'warning', 'danger', 'pop'];

  async function analyzeCss(css: string) {
    const root = await makeTestTempRoot('kerf-ui-analyzer-loud-');
    await mkdir(join(root, 'src'));
    await writeFile(join(root, 'src/theme.css'), css);
    const report = await analyzeUiProject({ root, paths: ['src/theme.css'] });
    return report.diagnostics
      .filter(({ ruleId }) => ruleId === 'KUI-L018')
      .map((item) => ({
        ...item,
        evidence: item.evidence as {
          tone: string;
          pairProperty: string;
          selectors: string[];
        },
      }));
  }

  it.each(tones)('accepts a paired %s override in one rule', async (tone) => {
    expect(
      await analyzeCss(
        `:root { --wa-color-${tone}-fill-loud: #123456; --wa-color-${tone}-on-loud: #fff; }`,
      ),
    ).toEqual([]);
  });

  it.each(tones)(
    'flags a %s fill override without its on-loud',
    async (tone) => {
      const findings = await analyzeCss(
        `.app {\n  --wa-color-${tone}-fill-loud: #123456;\n}`,
      );
      expect(findings).toEqual([
        expect.objectContaining({
          ruleId: 'KUI-L018',
          severity: 'review',
          location: expect.objectContaining({ line: 2 }),
          evidence: expect.objectContaining({
            tone,
            pairProperty: `--wa-color-${tone}-on-loud`,
            selectors: ['.app'],
          }),
        }),
      ]);
    },
  );

  it("does not let a different tone's on-loud satisfy the pair", async () => {
    const findings = await analyzeCss(
      `:root { --wa-color-brand-fill-loud: #7540a8; --wa-color-success-on-loud: #fff; }`,
    );
    expect(findings).toHaveLength(1);
    expect(findings[0].evidence).toMatchObject({ tone: 'brand' });
  });

  it('pairs across separate rules with the same selector and at-rule scope', async () => {
    expect(
      await analyzeCss(`
:root { --wa-color-brand-fill-loud: #7540a8; }
.billing { --wa-color-danger-fill-loud: #b00020; }
:root { --wa-color-brand-on-loud: #fff; }
.billing { --wa-color-danger-on-loud: #fff; }
@media (prefers-color-scheme: dark) {
  :root { --wa-color-brand-fill-loud: #c9a3f0; }
  :root { --wa-color-brand-on-loud: #1a1a1a; }
}
`),
    ).toEqual([]);
  });

  it('reaches a fill from an unconditional scope, never from a narrower at-rule', async () => {
    // An unconditional on-loud applies inside @media, so the pair is measured.
    expect(
      await analyzeCss(`
.billing { --wa-color-warning-on-loud: #000; }
@media (prefers-color-scheme: dark) {
  .billing { --wa-color-warning-fill-loud: #f5a524; }
}
`),
    ).toEqual([]);
    // An on-loud under @media cannot be proven to apply to an unconditional fill.
    // (pop has no literal theme default, so an unpaired fill stays a finding.)
    const findings = await analyzeCss(`
@media (prefers-color-scheme: dark) {
  .billing { --wa-color-pop-on-loud: #000; }
}
.billing { --wa-color-pop-fill-loud: #0af; }
@supports (color: red) {
  .billing { --wa-color-pop-fill-loud: #0af; }
}
`);
    expect(findings.map(({ evidence }) => evidence.selectors)).toEqual([
      ['.billing'],
      ['@supports (color: red) .billing'],
    ]);
  });

  it('checks each selector of a selector list independently', async () => {
    expect(
      await analyzeCss(`
.theme-b, .theme-a { --wa-color-pop-fill-loud: #0af; }
.theme-a,
.theme-b { --wa-color-pop-on-loud: #000; }
`),
    ).toEqual([]);
    const findings = await analyzeCss(`
.theme-a, .theme-b, .theme-c { --wa-color-pop-fill-loud: #0af; }
.theme-a { --wa-color-pop-on-loud: #000; }
`);
    expect(findings).toHaveLength(1);
    expect(findings[0].evidence.selectors).toEqual(['.theme-b', '.theme-c']);
  });

  it('resolves nested rules and nested at-rules to their full scope', async () => {
    expect(
      await analyzeCss(`
.shell {
  .panel { --wa-color-warning-fill-loud: #f5a524; }
  &.dense { --wa-color-warning-fill-loud: #d08700; --wa-color-warning-on-loud: #000; }
  @media (prefers-color-scheme: dark) { --wa-color-danger-fill-loud: #ff6b6b; }
}
.shell .panel { --wa-color-warning-on-loud: #000; }
@media (prefers-color-scheme: dark) { .shell { --wa-color-danger-on-loud: #000; } }
`),
    ).toEqual([]);
    // A sibling scope is not an ancestor.
    const findings = await analyzeCss(`
.shell {
  .toolbar { --wa-color-neutral-on-loud: #fff; }
  .panel { --wa-color-neutral-fill-loud: #333; }
}
`);
    expect(findings).toHaveLength(1);
    expect(findings[0].evidence.selectors).toEqual(['.shell .panel']);
  });

  it('accepts an on-loud set in an ancestor theme scope', async () => {
    expect(
      await analyzeCss(`
:root { --wa-color-neutral-on-loud: #fff; }
.app .panel { --wa-color-neutral-fill-loud: #333; }
.shell {
  --wa-color-pop-on-loud: #000;
  .panel { --wa-color-pop-fill-loud: #0af; }
}
.frame > .tile { --wa-color-danger-fill-loud: #b00020; }
.frame { --wa-color-danger-on-loud: #fff; }
`),
    ).toEqual([]);
    // A selector that merely shares a prefix is not an ancestor.
    const findings = await analyzeCss(`
.shell { --wa-color-pop-on-loud: #000; }
.shell-alt .panel { --wa-color-pop-fill-loud: #0af; }
.shell.dense { --wa-color-pop-fill-loud: #0af; }
`);
    expect(findings.map(({ evidence }) => evidence.selectors)).toEqual([
      ['.shell-alt .panel'],
      ['.shell.dense'],
    ]);
  });

  it('measures the nearest governing on-loud: same scope before an ancestor', async () => {
    // The same-scope #000 governs, not the failing ancestor #fff.
    expect(
      await analyzeCss(`
:root { --wa-color-pop-on-loud: #fff; }
.panel { --wa-color-pop-fill-loud: #0af; --wa-color-pop-on-loud: #000; }
`),
    ).toEqual([]);
    const findings = await analyzeCss(`
:root { --wa-color-pop-on-loud: #000; }
.panel { --wa-color-pop-on-loud: #fff; }
.panel .cell { --wa-color-pop-fill-loud: #0af; }
`);
    expect(findings).toEqual([
      expect.objectContaining({
        evidence: expect.objectContaining({ pairValue: '#fff' }),
      }),
    ]);
  });

  it('ignores comments, whitespace, and unrelated tokens', async () => {
    expect(
      await analyzeCss(`
/* brand identity */
:root   /* scope */ ,
  .a  >  .b {
  /* --wa-color-brand-fill-loud: #000; */
  --wa-color-brand-fill-loud :   #7540a8 ;
  --wa-color-brand-fill-quiet: #eee;
  --wa-color-brand-on-quiet: #333;
}
.a > .b ,:root{--wa-color-brand-on-loud:#fff}
`),
    ).toEqual([]);
    expect(
      await analyzeCss(
        ':root { --wa-color-brand-fill-quiet: #eee; --wa-color-brand-fill-normal: #ccc; }',
      ),
    ).toEqual([]);
  });
});

describe('KUI-L018 literal contrast', () => {
  async function analyze(files: Record<string, string>, paths?: string[]) {
    const root = await makeTestTempRoot('kerf-ui-analyzer-contrast-');
    for (const [path, source] of Object.entries(files)) {
      await mkdir(dirname(join(root, path)), { recursive: true });
      await writeFile(join(root, path), source);
    }
    const report = await analyzeUiProject({ root, paths });
    return report.diagnostics
      .filter(({ ruleId }) => ruleId === 'KUI-L018')
      .map((item) => ({
        file: item.location.file,
        line: item.location.line,
        message: item.message,
        evidence: item.evidence as Record<string, unknown>,
      }));
  }

  it('flags a literal pair that is present but below 4.5:1', async () => {
    const findings = await analyze({
      'src/theme.css':
        '.billing {\n  --wa-color-brand-fill-loud: #7fb3ff;\n  --wa-color-brand-on-loud: #fff;\n}\n',
    });
    expect(findings).toEqual([
      expect.objectContaining({
        line: 2,
        evidence: expect.objectContaining({
          tone: 'brand',
          pairValue: '#fff',
          pairLocation: expect.objectContaining({ line: 3 }),
          contrast: 2.14,
          scheme: 'light',
          selectors: ['.billing'],
        }),
      }),
    ]);
    expect(findings[0].message).toContain('2.14:1');
  });

  it('measures each color scheme of light-dark() pairs', async () => {
    expect(
      await analyze({
        'src/theme.css':
          ':root { --wa-color-danger-fill-loud: light-dark(#b00020, #ff8a8a); --wa-color-danger-on-loud: light-dark(#fff, #1a1a1a); }',
      }),
    ).toEqual([]);
    const findings = await analyze({
      'src/theme.css':
        ':root { --wa-color-danger-fill-loud: light-dark(#b00020, #ff8a8a); --wa-color-danger-on-loud: #fff; }',
    });
    expect(findings).toEqual([
      expect.objectContaining({
        evidence: expect.objectContaining({ scheme: 'dark' }),
      }),
    ]);
  });

  it('parses the literal color syntaxes it measures', async () => {
    for (const [fill, onLoud] of [
      ['#35c', 'white'],
      ['#3355ccff', 'rgb(255 255 255)'],
      ['rgb(51, 85, 204)', 'rgba(100%, 100%, 100%, 1)'],
      ['hsl(226deg 60% 50%)', 'hsla(0, 0%, 100%, 100%)'],
      ['#3355CC !important', '#FFF'],
    ])
      expect(
        await analyze({
          'src/theme.css': `.a { --wa-color-brand-fill-loud: ${fill}; --wa-color-brand-on-loud: ${onLoud}; }`,
        }),
        `${fill} on ${onLoud}`,
      ).toEqual([]);
    const failing = await analyze({
      'src/theme.css':
        '.a { --wa-color-brand-fill-loud: hsl(210 100% 75%); --wa-color-brand-on-loud: rgb(255 255 255 / 100%); }',
    });
    expect(failing).toHaveLength(1);
  });

  it('does not measure a pair it cannot prove, nor flag a present one', async () => {
    for (const [fill, onLoud] of [
      ['var(--brand)', '#fff'],
      ['#7fb3ff', 'var(--text)'],
      ['color-mix(in srgb, #7fb3ff 50%, white)', '#fff'],
      ['#7fb3ff80', '#fff'],
      ['rgb(127 179 255 / 0.5)', '#fff'],
      ['light-dark(#7fb3ff)', '#fff'],
      ['light-dark(#7fb3ff, var(--x))', '#fff'],
      ['currentColor', '#fff'],
      ['rgb(1 2)', '#fff'],
    ])
      expect(
        await analyze({
          'src/theme.css': `.a { --wa-color-brand-fill-loud: ${fill}; --wa-color-brand-on-loud: ${onLoud}; }`,
        }),
        `${fill} on ${onLoud}`,
      ).toEqual([]);
  });

  it("passes an unpaired fill that clears 4.5:1 against the theme's default on-loud", async () => {
    // success and warning default to #1d1d1f in both schemes.
    expect(
      await analyze({
        'src/theme.css':
          '.a { --wa-color-success-fill-loud: #30d158; --wa-color-warning-fill-loud: light-dark(#ffd60a, #ffcc00); }',
      }),
    ).toEqual([]);
    // brand and danger default to light-dark(#fff, #111113).
    expect(
      await analyze({
        'src/theme.css':
          '.a { --wa-color-brand-fill-loud: light-dark(#0060c0, #64d2ff); --wa-color-danger-fill-loud: light-dark(#c00010, #ff8080); }',
      }),
    ).toEqual([]);
  });

  it('keeps flagging an unpaired fill that fails, or that has no literal default', async () => {
    const findings = await analyze({
      'src/theme.css': [
        '.a { --wa-color-success-fill-loud: #0a5c2a; }',
        '.b { --wa-color-brand-fill-loud: #0060c0; }',
        '.c { --wa-color-neutral-fill-loud: #111; }',
        '.d { --wa-color-pop-fill-loud: #fff; }',
        '.e { --wa-color-warning-fill-loud: var(--app-yellow); }',
      ].join('\n'),
    });
    expect(
      findings.map(({ evidence }) => [
        evidence.tone,
        evidence.contrast,
        evidence.scheme,
      ]),
    ).toEqual([
      ['success', 2.06, 'light'],
      ['brand', 3.08, 'dark'],
      ['neutral', undefined, undefined],
      ['pop', undefined, undefined],
      ['warning', undefined, undefined],
    ]);
    expect(findings[0].message).toContain(
      "measures 2.06:1 against the theme's default --wa-color-success-on-loud",
    );
  });

  it('keeps the default on-loud table equal to the shipped Web Awesome theme', async () => {
    const theme = await readFile(
      resolve(import.meta.dirname, '../../src/webawesome.css'),
      'utf8',
    );
    const shipped = Object.fromEntries(
      [...theme.matchAll(/--wa-color-(\w+)-on-loud:\s*([^;]+);/g)]
        .filter(([, , value]) => !value.includes('var('))
        .map(([, tone, value]) => [tone, value.trim()]),
    );
    expect(shipped).toEqual(DEFAULT_ON_LOUD);
    expect(literalSchemeColors('light-dark(#fff, #111113)')).toEqual({
      light: [255, 255, 255],
      dark: [17, 17, 19],
    });
    expect(contrastRatio([255, 255, 255], [0, 0, 0])).toBeCloseTo(21);
    expect(loudPairContrast('#fff', 'var(--x)')).toBeUndefined();
  });

  it('accepts an on-loud from another stylesheet the same entry imports', async () => {
    const files = {
      'src/main.ts':
        "import './theme.css';\nimport './billing.css';\nexport {};\n",
      'src/theme.css': ':root { --wa-color-brand-on-loud: #fff; }\n',
      'src/billing.css': '.billing { --wa-color-brand-fill-loud: #7540a8; }\n',
    };
    expect(await analyze(files)).toEqual([]);
    // The measured pair still has to clear AA.
    expect(
      await analyze({
        ...files,
        'src/billing.css':
          '.billing { --wa-color-brand-fill-loud: #7fb3ff; }\n',
      }),
    ).toEqual([
      expect.objectContaining({
        file: 'src/billing.css',
        evidence: expect.objectContaining({
          pairLocation: expect.objectContaining({
            file: expect.stringContaining('theme.css'),
          }),
        }),
      }),
    ]);
  });

  it('accepts an on-loud from a stylesheet reached through @import', async () => {
    expect(
      await analyze({
        'src/app.css': "@import './tokens.css';\n@import './billing.css';\n",
        'src/tokens.css': ':root { --wa-color-danger-on-loud: #fff; }\n',
        'src/billing.css':
          '.billing { --wa-color-danger-fill-loud: #b00020; }\n',
      }),
    ).toEqual([]);
  });

  it('does not borrow an on-loud from a stylesheet no entry loads with it', async () => {
    const findings = await analyze({
      'src/admin.ts': "import './admin-theme.css';\nexport {};\n",
      'src/main.ts': "import './billing.css';\nexport {};\n",
      'src/admin-theme.css': ':root { --wa-color-brand-on-loud: #fff; }\n',
      'src/billing.css': '.billing { --wa-color-brand-fill-loud: #7540a8; }\n',
      'src/orphan.css': '.orphan { --wa-color-pop-fill-loud: #0af; }\n',
      'src/unparseable.css': '.broken { --wa-color-pop-on-loud: #000;\n',
    });
    expect(findings.map(({ file }) => file)).toEqual([
      'src/billing.css',
      'src/orphan.css',
    ]);
  });
});
