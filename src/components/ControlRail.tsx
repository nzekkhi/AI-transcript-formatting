import { useRef, useState } from 'react';
import { Upload, CheckSquare, Square } from 'lucide-react';
import {
  ExportFont,
  ExportFontSize,
  FormattingOptions,
  ParsedTranscript,
  REPLACEMENT_RULES,
  ReplacementOccurrence,
  ReplacementRuleId,
} from '../lib/transcriptTypes';
import { AndroidInstallCard } from './AndroidInstallCard';

interface ControlRailProps {
  sourceDoc: ParsedTranscript | null;
  referenceDoc: ParsedTranscript | null;
  options: FormattingOptions;
  occurrences: ReplacementOccurrence[];
  activeOccurrenceId: string | null;
  onUploadSource: (file: File) => void;
  onUploadReference: (file: File) => void;
  onUpdateOptions: (patch: Partial<FormattingOptions>) => void;
  onToggleOccurrence: (id: string) => void;
  onToggleRuleGroup: (ruleId: ReplacementRuleId, enabled: boolean) => void;
  onToggleAllOccurrences: (enabled: boolean) => void;
  onJumpToOccurrence: (occ: ReplacementOccurrence) => void;
  onOpenFilesTab: () => void;
}

const FONT_OPTIONS: ExportFont[] = ['Arial', 'Calibri', 'Times New Roman', 'Georgia'];
const SIZE_OPTIONS: ExportFontSize[] = [10, 11, 12];

export function ControlRail({
  sourceDoc,
  referenceDoc,
  options,
  occurrences,
  activeOccurrenceId,
  onUploadSource,
  onUploadReference,
  onUpdateOptions,
  onToggleOccurrence,
  onToggleRuleGroup,
  onToggleAllOccurrences,
  onJumpToOccurrence,
  onOpenFilesTab,
}: ControlRailProps) {
  const sourceInputRef = useRef<HTMLInputElement>(null);
  const refInputRef = useRef<HTMLInputElement>(null);
  const [ruleFilter, setRuleFilter] = useState<'all' | ReplacementRuleId>('all');

  const filteredOccurrences =
    ruleFilter === 'all' ? occurrences : occurrences.filter((o) => o.ruleId === ruleFilter);

  const enabledCount = occurrences.filter((o) => o.enabled).length;
  const totalCount = occurrences.length;

  return (
    <aside className="w-full lg:w-[372px] shrink-0 bg-surface border-b lg:border-b-0 lg:border-r border-rule flex flex-col lg:h-[calc(100vh-3.5rem)] lg:sticky lg:top-14">
      <div className="overflow-y-auto doc-scroll flex-1 divide-y divide-rule">
        {/* Section 1: Documents */}
        <section className="p-5 space-y-3">
          <AndroidInstallCard variant="inline" />
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-semibold text-ink">Documents</h2>
            <button
              type="button"
              onClick={onOpenFilesTab}
              className="text-xs font-medium text-accent hover:text-accent-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Manage both
            </button>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3 py-2 border-b border-rule/70">
              <div className="min-w-0">
                <div className="text-xs font-medium text-ink-secondary">Source transcript</div>
                <div className="text-sm font-medium text-ink truncate">
                  {sourceDoc ? sourceDoc.fileName : 'None uploaded'}
                </div>
                {sourceDoc && (
                  <div className="text-xs text-ink-muted tabular-nums mt-0.5">
                    {sourceDoc.profile.speakerCount} turns
                    {sourceDoc.profile.timestampCount > 0
                      ? ` · ${sourceDoc.profile.timestampCount} timestamps`
                      : ''}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => sourceInputRef.current?.click()}
                className="min-h-[40px] lg:min-h-0 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-ink bg-surface border border-rule-strong rounded-md hover:bg-surface-muted transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Replace</span>
              </button>
              <input
                ref={sourceInputRef}
                type="file"
                accept=".docx,.doc,.txt,.rtf,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onUploadSource(f);
                  e.target.value = '';
                }}
              />
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <div className="min-w-0">
                <div className="text-xs font-medium text-ink-secondary">Target format reference</div>
                <div className="text-sm font-medium text-ink truncate">
                  {referenceDoc ? referenceDoc.fileName : 'None uploaded'}
                </div>
                {referenceDoc && (
                  <div className="text-xs text-ink-muted mt-0.5">
                    {referenceDoc.profile.hasBoldSpeakerLabels ? 'Bold labels' : 'Plain labels'} ·{' '}
                    {referenceDoc.profile.sameLineSpeaker ? 'Same line' : 'Separate line'}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => refInputRef.current?.click()}
                className="min-h-[40px] lg:min-h-0 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-ink bg-surface border border-rule-strong rounded-md hover:bg-surface-muted transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Replace</span>
              </button>
              <input
                ref={refInputRef}
                type="file"
                accept=".docx,.doc,.txt,.rtf,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onUploadReference(f);
                  e.target.value = '';
                }}
              />
            </div>
          </div>
        </section>

        {/* Section 2: Formatting */}
        <section className="p-5 space-y-3">
          <h2 className="font-display text-sm font-semibold text-ink">Formatting</h2>

          <div className="space-y-2.5">
            <label className="flex items-start gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={options.stripTimestamps}
                onChange={(e) => onUpdateOptions({ stripTimestamps: e.target.checked })}
                className="mt-0.5 h-4 w-4 rounded border-rule-strong accent-accent cursor-pointer shrink-0"
              />
              <span className="text-sm text-ink leading-snug">
                Remove speaker timestamps
                <span className="block text-xs text-ink-muted font-mono">
                  Speaker 1 (00:12): → Speaker 1:
                </span>
              </span>
            </label>

            <label className="flex items-start gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={options.boldSpeakerLabels}
                onChange={(e) => onUpdateOptions({ boldSpeakerLabels: e.target.checked })}
                className="mt-0.5 h-4 w-4 rounded border-rule-strong accent-accent cursor-pointer shrink-0"
              />
              <span className="text-sm text-ink leading-snug">Bold speaker labels</span>
            </label>

            <label className="flex items-start gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={options.sameLineSpeaker}
                onChange={(e) => onUpdateOptions({ sameLineSpeaker: e.target.checked })}
                className="mt-0.5 h-4 w-4 rounded border-rule-strong accent-accent cursor-pointer shrink-0"
              />
              <span className="text-sm text-ink leading-snug">Keep text on same line as speaker</span>
            </label>

            <label className="flex items-start gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={options.removeXmlHeadersFooters}
                onChange={(e) => onUpdateOptions({ removeXmlHeadersFooters: e.target.checked })}
                className="mt-0.5 h-4 w-4 rounded border-rule-strong accent-accent cursor-pointer shrink-0"
              />
              <span className="text-sm text-ink leading-snug">Remove Word headers &amp; footers</span>
            </label>

            <label className="flex items-start gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={options.removeInlineBoilerplate}
                onChange={(e) => onUpdateOptions({ removeInlineBoilerplate: e.target.checked })}
                className="mt-0.5 h-4 w-4 rounded border-rule-strong accent-accent cursor-pointer shrink-0"
              />
              <span className="text-sm text-ink leading-snug">
                Remove export banners &amp; page footers
              </span>
            </label>
          </div>

          <div className="pt-2 grid grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-xs font-medium text-ink-secondary mb-1">Font</span>
              <select
                value={options.fontFamily}
                onChange={(e) => onUpdateOptions({ fontFamily: e.target.value as ExportFont })}
                className="w-full h-9 px-2.5 text-sm bg-surface border border-rule-strong rounded-md text-ink cursor-pointer"
              >
                {FONT_OPTIONS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-ink-secondary mb-1">Size</span>
              <select
                value={options.fontSize}
                onChange={(e) =>
                  onUpdateOptions({ fontSize: Number(e.target.value) as ExportFontSize })
                }
                className="w-full h-9 px-2.5 text-sm bg-surface border border-rule-strong rounded-md text-ink tabular-nums cursor-pointer"
              >
                {SIZE_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s} pt
                  </option>
                ))}
              </select>
            </label>
          </div>
        </section>

        {/* Section 3: Exact Case-Sensitive Replacements */}
        <section className="p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-semibold text-ink">Word &amp; comma checks</h2>
              <p className="text-xs text-ink-muted tabular-nums mt-0.5">
                {enabledCount} of {totalCount} selected
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onToggleAllOccurrences(true)}
                disabled={totalCount === 0}
                className="inline-flex items-center gap-1 text-xs font-medium text-ink-secondary hover:text-ink disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                <CheckSquare className="w-3.5 h-3.5" aria-hidden="true" />
                <span>All</span>
              </button>
              <span aria-hidden="true" className="text-rule-strong">
                ·
              </span>
              <button
                type="button"
                onClick={() => onToggleAllOccurrences(false)}
                disabled={totalCount === 0}
                className="inline-flex items-center gap-1 text-xs font-medium text-ink-secondary hover:text-ink disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                <Square className="w-3.5 h-3.5" aria-hidden="true" />
                <span>None</span>
              </button>
            </div>
          </div>

          {/* 5 Exact Rule Group Toggles */}
          <div className="space-y-1.5">
            {REPLACEMENT_RULES.map((rule) => {
              const items = occurrences.filter((o) => o.ruleId === rule.id);
              const checkedItems = items.filter((o) => o.enabled).length;
              const allChecked = items.length > 0 && checkedItems === items.length;
              const someChecked = checkedItems > 0 && checkedItems < items.length;
              const isFocused = ruleFilter === rule.id;

              return (
                <div
                  key={rule.id}
                  className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md transition-colors ${
                    isFocused ? 'bg-accent-soft' : 'hover:bg-canvas'
                  }`}
                >
                  <label className="flex items-center gap-2.5 cursor-pointer min-w-0 flex-1">
                    <input
                      type="checkbox"
                      checked={allChecked}
                      ref={(el) => {
                        if (el) el.indeterminate = someChecked;
                      }}
                      disabled={items.length === 0}
                      onChange={(e) => onToggleRuleGroup(rule.id, e.target.checked)}
                      className="h-4 w-4 rounded border-rule-strong accent-accent cursor-pointer disabled:opacity-40 shrink-0"
                    />
                    <span className="font-mono text-xs text-ink truncate">
                      {rule.find} <span className="text-ink-muted">→</span> {rule.replace}
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setRuleFilter(isFocused ? 'all' : rule.id)}
                    className={`font-mono text-xs tabular-nums px-1.5 py-0.5 rounded transition-colors cursor-pointer shrink-0 ${
                      isFocused
                        ? 'text-accent font-medium'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                    title={`Filter occurrences for ${rule.find}`}
                  >
                    {checkedItems}/{items.length}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Individual occurrence checkboxes */}
          <div className="pt-2 border-t border-rule/70">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-ink-secondary">
                {ruleFilter === 'all'
                  ? 'All occurrences'
                  : `Showing ${REPLACEMENT_RULES.find((r) => r.id === ruleFilter)?.find ?? ''}`}
              </span>
              {ruleFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setRuleFilter('all')}
                  className="text-xs text-accent hover:text-accent-hover cursor-pointer"
                >
                  Show all
                </button>
              )}
            </div>

            {filteredOccurrences.length === 0 ? (
              <p className="text-xs text-ink-muted py-3">
                No case-sensitive matches found for this filter.
              </p>
            ) : (
              <div className="space-y-1 max-h-[300px] overflow-y-auto doc-scroll pr-1">
                {filteredOccurrences.map((occ) => {
                  const isCurrent = activeOccurrenceId === occ.id;
                  return (
                    <div
                      key={occ.id}
                      className={`flex items-start gap-2.5 px-2.5 py-2 rounded-md border transition-colors ${
                        isCurrent
                          ? 'border-accent/40 bg-accent-soft/60'
                          : 'border-transparent hover:bg-canvas'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={occ.enabled}
                        onChange={() => onToggleOccurrence(occ.id)}
                        aria-label={`Replace "${occ.matchText}" with "${occ.replacementText}" in ${occ.speakerDisplay}`}
                        className="mt-0.5 h-4 w-4 rounded border-rule-strong accent-accent cursor-pointer shrink-0"
                      />
                      <button
                        type="button"
                        onClick={() => onJumpToOccurrence(occ)}
                        className="text-left min-w-0 flex-1 cursor-pointer"
                      >
                        <div className="flex items-center gap-1.5 text-xs text-ink-secondary">
                          <span className="font-semibold text-ink">{occ.speakerDisplay}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono text-ink-muted">
                            {occ.matchText} → {occ.replacementText}
                          </span>
                        </div>
                        <p className="text-xs text-ink-muted leading-relaxed mt-0.5 line-clamp-2">
                          {occ.contextBefore}
                          <span
                            className={`font-medium ${
                              occ.enabled
                                ? 'text-accent bg-accent-soft px-0.5 rounded'
                                : 'line-through text-ink-secondary'
                            }`}
                          >
                            {occ.enabled ? occ.replacementText : occ.matchText}
                          </span>
                          {occ.contextAfter}
                        </p>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </aside>
  );
}
