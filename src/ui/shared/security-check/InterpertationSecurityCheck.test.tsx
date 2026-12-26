import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type {
  InterpretResponse,
  Warning,
  WarningSeverity,
} from 'src/modules/zerion-api/requests/wallet-simulate-transaction';
import { InterpretationSecurityCheck } from './InterpertationSecurityCheck';
import { WarningList } from './WarningList';
import { getSecurityCheckView, getWarningKind } from './warningPresentation';

vi.mock('src/ui/components/PortalToRootNode', () => ({ PortalToRootNode: () => null }));
// The dialogs need a DOM, which unit tests do not have
vi.mock('src/ui/ui-kit/ModalDialogs/BottomSheetDialog', () => ({ BottomSheetDialog: () => null }));

function warning(
  severity: WarningSeverity,
  title: string,
  description = `${title} description`,
): Warning {
  return { severity, title, description, details: '' };
}

function render(warnings: Warning[]) {
  return renderToStaticMarkup(<WarningList warnings={warnings} />);
}

describe('getWarningKind', () => {
  test.each([
    ['Red', 'danger'],
    ['Orange', 'danger'],
    ['Yellow', 'warning'],
    ['Gray', 'info'],
  ] as const)('%s maps to %s', (severity, kind) => {
    expect(getWarningKind(severity)).toBe(kind);
  });
});

describe('getSecurityCheckView', () => {
  test('a Gray-only successful simulation is not Unverified and has no error dialog', () => {
    expect(getSecurityCheckView('success', 'Gray')).toEqual({
      kind: 'ok',
      title: 'No Risks Found',
      dialog: 'success',
    });
  });

  test('an actual query error keeps the Unverified copy and the error dialog', () => {
    expect(getSecurityCheckView('error', 'Gray')).toEqual({
      kind: 'unknown',
      title: 'Unverified',
      dialog: 'error',
    });
  });

  test.each([
    ['Red', 'danger'],
    ['Orange', 'danger'],
    ['Yellow', 'warning'],
  ] as const)('%s keeps the Risks Found treatment', (severity, kind) => {
    expect(getSecurityCheckView('success', severity)).toEqual({
      kind,
      title: 'Risks Found',
      dialog: null,
    });
  });

  test('no warnings is a successful check', () => {
    expect(getSecurityCheckView('success')).toEqual({
      kind: 'ok',
      title: 'No Risks Found',
      dialog: 'success',
    });
  });

  test('loading wins over warnings', () => {
    expect(getSecurityCheckView('loading', 'Red')).toEqual({
      kind: 'loading',
      title: 'Simulating...',
      dialog: 'loading',
    });
  });
});

describe('WarningList', () => {
  test('renders a Gray-only warning as a neutral info card', () => {
    const markup = render([
      warning('Gray', 'Safe transaction', 'Balance changes shown are for Safe'),
    ]);
    expect(markup).toContain('Safe transaction');
    expect(markup).toContain('Balance changes shown are for Safe');
    expect(markup).toContain('var(--neutral-600)');
    expect(markup).not.toContain('var(--negative-500)');
  });

  test('colors each card by its own severity', () => {
    const markup = render([
      warning('Orange', 'This transaction will fail'),
      warning('Gray', 'Safe transaction'),
    ]);
    expect(markup).toContain('This transaction will fail');
    expect(markup).toContain('Safe transaction');
    expect(markup).toContain('var(--negative-500)');
    expect(markup).toContain('var(--neutral-600)');
  });

  test('produces unique keys when titles repeat', () => {
    const first = warning('Red', 'Safe settings change', 'First change');
    const second = warning('Red', 'Safe settings change', 'Second change');
    // Call the component to inspect the children it really creates. The
    // server renderer does not validate keys, so a markup-only assertion
    // cannot catch `key={warning.title}`.
    const list = WarningList({ warnings: [first, second] });
    const children = list.props.children as React.ReactElement[];
    expect(children).toHaveLength(2);
    const keys = children.map((child) => child.key);
    expect(keys.every(Boolean)).toBe(true);
    expect(new Set(keys).size).toBe(keys.length);
    expect(render([first, second]).match(/Safe settings change/g)).toHaveLength(2);
  });
});

const idle = { isInitialLoading: false, isFetching: false, isError: false };
const result = (warnings: Warning[] = []): InterpretResponse => ({
  data: { action: null, warnings },
});

function renderCheck(
  interpretation: InterpretResponse | null | undefined,
  interpretQuery: Partial<typeof idle> = {},
) {
  return renderToStaticMarkup(
    <InterpretationSecurityCheck
      interpretation={interpretation}
      interpretQuery={{ ...idle, ...interpretQuery }}
    />,
  );
}

describe('InterpretationSecurityCheck', () => {
  test.each([
    ['the check was disabled', undefined],
    ['the network does not support simulations', null],
  ])('reads "Not checked" when %s', (_name, interpretation) => {
    const html = renderCheck(interpretation);
    expect(html).toContain('Not checked');
    expect(html).not.toContain('No Risks Found');
    expect(html).not.toContain('--positive');
  });

  test('keeps loading while there is no result yet', () => {
    expect(renderCheck(undefined, { isInitialLoading: true })).toContain('Simulating...');
    // A previous query answered with nothing and the next one is in flight
    expect(renderCheck(null, { isFetching: true })).toContain('Simulating...');
  });

  test('reads "Unverified" when the check failed', () => {
    expect(renderCheck(undefined, { isError: true })).toContain('Unverified');
  });

  test('reads "No Risks Found" only for a real result', () => {
    const html = renderCheck(result());
    expect(html).toContain('No Risks Found');
    expect(html).not.toContain('Not checked');
  });

  test('keeps showing a result while it is refreshed', () => {
    expect(renderCheck(result(), { isFetching: true })).toContain('No Risks Found');
  });
});
