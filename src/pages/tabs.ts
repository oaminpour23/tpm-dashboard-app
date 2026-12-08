import type { ProgramConfig, StandardTab } from '../config/program';

const STANDARD: { id: StandardTab; path: string; label: string }[] = [
  { id: 'home', path: '/', label: 'Program Home' },
  { id: 'health', path: '/health', label: 'Health' },
  { id: 'roadmap', path: '/roadmap', label: 'Roadmap' },
  { id: 'risks', path: '/risks', label: 'Risks' },
];

/** Standard tabs first (labels can be renamed in program.json), then the optional tabs. */
export function tabsFor(program: ProgramConfig): { id: string; path: string; label: string }[] {
  return [
    ...STANDARD.map((t) => ({ ...t, label: program.tabs.labels?.[t.id] ?? t.label })),
    ...program.tabs.optional.map((t) => ({ id: t.id, path: `/${t.id}`, label: t.label })),
  ];
}
