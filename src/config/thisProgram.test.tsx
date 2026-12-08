// Checks this repo's own program.json and sample/data.json, whatever program they describe.
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import raw from '../../program.json' with { type: 'json' };
import { Header } from '../components/Header';
import { samplePayload, sampleDatasets } from '../data/sample';
import { paletteProblems } from '../lib/contrast';
import { Health } from '../pages/Health';
import { Home } from '../pages/Home';
import { OptionalTabPage } from '../pages/OptionalTab';
import { Risks } from '../pages/Risks';
import { Roadmap } from '../pages/Roadmap';
import { checkAgainstData, PROGRAM, validateProgram } from './program';

describe("this repo's program.json", () => {
  it('is valid', () => {
    const result = validateProgram(raw);
    expect(result.ok ? [] : result.errors).toEqual([]);
  });
  it('matches the columns in sample/data.json', () => {
    expect(checkAgainstData(PROGRAM, sampleDatasets())).toEqual([]);
  });
  it('has a readable palette in light and dark mode', () => {
    expect(paletteProblems(PROGRAM)).toEqual([]);
  });
  it('renders every tab from sample/data.json', () => {
    const payload = samplePayload();
    const render = (node: React.ReactNode) => renderToStaticMarkup(<MemoryRouter>{node}</MemoryRouter>);
    render(<Header program={PROGRAM} payload={payload} refreshing={false} onRefresh={() => {}} />);
    for (const Page of [Home, Health, Roadmap, Risks]) render(<Page payload={payload} program={PROGRAM} />);
    for (const tab of PROGRAM.tabs.optional) render(<OptionalTabPage payload={payload} tab={tab} />);
  });
});
