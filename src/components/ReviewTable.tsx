import { useMemo, useState } from 'react';
import { Search, ArrowUpRight } from 'lucide-react';
import {
  REPLACEMENT_RULES,
  ReplacementOccurrence,
  ReplacementRuleId,
} from '../lib/transcriptTypes';

interface ReviewTableProps {
  occurrences: ReplacementOccurrence[];
  onToggleOccurrence: (id: string) => void;
  onToggleRuleGroup: (ruleId: ReplacementRuleId, enabled: boolean) => void;
  onToggleAllOccurrences: (enabled: boolean) => void;
  onInspectInEditor: (occ: ReplacementOccurrence) => void;
}

export function ReviewTable({
  occurrences,
  onToggleOccurrence,
  onToggleRuleGroup,
  onToggleAllOccurrences,
  onInspectInEditor,
}: ReviewTableProps) {
  const [selectedRule, setSelectedRule] = useState<'all' | ReplacementRuleId>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return occurrences.filter((occ) => {
      if (selectedRule !== 'all' && occ.ruleId !== selectedRule) return false;
      if (!q) return true;
      return (
        occ.speakerDisplay.toLowerCase().includes(q) ||
        occ.contextBefore.toLowerCase().includes(q) ||
        occ.contextAfter.toLowerCase().includes(q) ||
        occ.matchText.toLowerCase().includes(q)
      );
    });
  }, [occurrences, selectedRule, query]);

  const appliedCount = occurrences.filter((o) => o.enabled).length;

  return (
    <main className="max-w-[1180px] mx-auto px-5 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
            Replacement checkboxes
          </h1>
          <p className="text-sm text-ink-secondary mt-1 tabular-nums">
            {appliedCount} of {occurrences.length} exact case-sensitive replacements selected for export.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleAllOccurrences(true)}
            disabled={occurrences.length === 0}
            className="px-3.5 py-2 text-xs font-medium text-ink bg-surface border border-rule-strong rounded-md hover:bg-surface-muted transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40"
          >
            Select all
          </button>
          <button
            type="button"
            onClick={() => onToggleAllOccurrences(false)}
            disabled={occurrences.length === 0}
            className="px-3.5 py-2 text-xs font-medium text-ink bg-surface border border-rule-strong rounded-md hover:bg-surface-muted transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40"
          >
            Clear all
          </button>
        </div>
      </div>

      {/* Rule filter bar + search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-surface-muted rounded-md">
          <button
            type="button"
            onClick={() => setSelectedRule('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
              selectedRule === 'all'
                ? 'bg-surface text-ink shadow-xs'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            All ({occurrences.length})
          </button>
          {REPLACEMENT_RULES.map((rule) => {
            const count = occurrences.filter((o) => o.ruleId === rule.id).length;
            return (
              <button
                key={rule.id}
                type="button"
                onClick={() => setSelectedRule(rule.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                  selectedRule === rule.id
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                <span className="font-mono">{rule.find}</span> ({count})
              </button>
            );
          })}
        </div>

        <label className="relative flex items-center w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 pointer-events-none" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by speaker or phrase…"
            className="w-full h-9 pl-8 pr-3 text-sm bg-surface border border-rule-strong rounded-md text-ink placeholder:text-ink-muted"
          />
        </label>
      </div>

      {/* Group toggle helper when filtered to a single rule */}
      {selectedRule !== 'all' && (
        <div className="flex items-center justify-between gap-4 px-4 py-2.5 bg-surface border border-rule rounded-md text-xs">
          <span className="text-ink-secondary">
            Rule:{' '}
            <span className="font-mono text-ink font-medium">
              {REPLACEMENT_RULES.find((r) => r.id === selectedRule)?.label}
            </span>{' '}
            ({REPLACEMENT_RULES.find((r) => r.id === selectedRule)?.description})
          </span>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onToggleRuleGroup(selectedRule, true)}
              className="font-medium text-accent hover:text-accent-hover cursor-pointer whitespace-nowrap"
            >
              Check group
            </button>
            <button
              type="button"
              onClick={() => onToggleRuleGroup(selectedRule, false)}
              className="font-medium text-ink-secondary hover:text-ink cursor-pointer whitespace-nowrap"
            >
              Uncheck group
            </button>
          </div>
        </div>
      )}

      {/* High-density review table */}
      <div className="bg-surface border border-rule rounded-md overflow-x-auto">
        {filtered.length === 0 ? (
          <div className="py-16 text-center px-6">
            <p className="text-sm font-medium text-ink">No matching occurrences</p>
            <p className="text-xs text-ink-muted mt-1">
              Try a different rule filter or clear the search query.
            </p>
          </div>
        ) : (
          <table className="w-full border-collapse text-left min-w-[680px]">
            <thead>
              <tr className="border-b border-rule text-xs font-medium text-ink-secondary">
                <th className="py-3 pl-4 pr-2 w-12">Apply</th>
                <th className="py-3 px-3 w-36">Speaker</th>
                <th className="py-3 px-3 w-36">Change</th>
                <th className="py-3 px-3">Sentence context</th>
                <th className="py-3 pl-2 pr-4 w-20 text-right">Locate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule text-sm">
              {filtered.map((occ) => (
                <tr
                  key={occ.id}
                  className="hover:bg-canvas/70 transition-colors"
                >
                  <td className="py-3 pl-4 pr-2 align-top">
                    <input
                      type="checkbox"
                      checked={occ.enabled}
                      onChange={() => onToggleOccurrence(occ.id)}
                      aria-label={`Apply replacement for ${occ.matchText} in turn ${occ.utteranceIndex + 1}`}
                      className="mt-0.5 h-4 w-4 rounded border-rule-strong accent-accent cursor-pointer"
                    />
                  </td>
                  <td className="py-3 px-3 align-top">
                    <div className="font-semibold text-ink text-xs">{occ.speakerDisplay}</div>
                    <div className="text-xs text-ink-muted tabular-nums">
                      Turn {occ.utteranceIndex + 1}
                    </div>
                  </td>
                  <td className="py-3 px-3 align-top whitespace-nowrap">
                    <span className="font-mono text-xs text-ink">
                      {occ.matchText} <span className="text-ink-muted">→</span>{' '}
                      <span className={occ.enabled ? 'text-accent font-medium' : 'text-ink-muted'}>
                        {occ.replacementText}
                      </span>
                    </span>
                  </td>
                  <td className="py-3 px-3 align-top text-xs leading-relaxed text-ink-secondary">
                    {occ.contextBefore}
                    {occ.enabled ? (
                      <span className="bg-accent-soft text-accent font-medium px-1 rounded underline decoration-accent/50 underline-offset-2">
                        {occ.replacementText}
                      </span>
                    ) : (
                      <span className="bg-surface-muted text-ink-secondary line-through px-1 rounded">
                        {occ.matchText}
                      </span>
                    )}
                    {occ.contextAfter}
                  </td>
                  <td className="py-3 pl-2 pr-4 align-top text-right">
                    <button
                      type="button"
                      onClick={() => onInspectInEditor(occ)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:text-accent-hover cursor-pointer whitespace-nowrap"
                    >
                      <span>View</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </main>
  );
}
