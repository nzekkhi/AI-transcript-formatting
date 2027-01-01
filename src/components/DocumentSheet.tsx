import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import {
  FormattingOptions,
  ParsedTranscript,
  REPLACEMENT_RULES,
  ReplacementOccurrence,
} from '../lib/transcriptTypes';
import { applyReplacementsToBody, formatSpeakerLabel } from '../lib/docxEngine';

export type PreviewMode = 'formatted' | 'compare';

interface DocumentSheetProps {
  sourceDoc: ParsedTranscript;
  options: FormattingOptions;
  occurrences: ReplacementOccurrence[];
  previewMode: PreviewMode;
}

function getPreviewFontCss(fontFamily: FormattingOptions['fontFamily']): string {
  switch (fontFamily) {
    case 'Calibri':
      return 'Calibri, "Carlito", "DM Sans", sans-serif';
    case 'Times New Roman':
      return '"Times New Roman", Times, Georgia, serif';
    case 'Georgia':
      return 'Georgia, "Times New Roman", serif';
    default:
      return 'Arial, Helvetica, sans-serif';
  }
}

export function DocumentSheet({
  sourceDoc,
  options,
  occurrences,
  previewMode,
}: DocumentSheetProps) {
  const [showDetails, setShowDetails] = useState(false);

  const occByUtterance = useMemo(() => {
    const map = new Map<string, ReplacementOccurrence[]>();
    for (const occ of occurrences) {
      const list = map.get(occ.utteranceId) ?? [];
      list.push(occ);
      map.set(occ.utteranceId, list);
    }
    map.forEach((list) => list.sort((a, b) => a.startOffset - b.startOffset));
    return map;
  }, [occurrences]);

  const ruleBreakdown = useMemo(() => {
    return REPLACEMENT_RULES.map((rule) => ({
      ...rule,
      count: occurrences.filter((o) => o.ruleId === rule.id).length,
    })).filter((r) => r.count > 0);
  }, [occurrences]);

  const docFontStyle = {
    fontFamily: getPreviewFontCss(options.fontFamily),
    fontSize: `${options.fontSize}pt`,
    lineHeight: 1.5,
  };

  const hasDetails = sourceDoc.strippedSections.length > 0 || ruleBreakdown.length > 0;

  return (
    <div className="space-y-4">
      {/* Collapsible summary of automatic edits */}
      {hasDetails && (
        <div className="mx-auto max-w-[820px] bg-surface border border-rule rounded-md">
          <button
            type="button"
            onClick={() => setShowDetails((v) => !v)}
            className="w-full min-h-[44px] px-4 py-2.5 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-canvas/60 transition-colors rounded-md"
          >
            <span className="text-xs font-medium text-ink-secondary">
              View automatic changes applied ({sourceDoc.strippedSections.length} headers/footers
              removed · {occurrences.length} text replacements)
            </span>
            {showDetails ? (
              <ChevronUp className="w-4 h-4 text-ink-muted shrink-0" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4 text-ink-muted shrink-0" aria-hidden="true" />
            )}
          </button>

          {showDetails && (
            <div className="border-t border-rule px-4 py-3.5 space-y-4 text-xs">
              {ruleBreakdown.length > 0 && (
                <div>
                  <div className="font-medium text-ink mb-2">Automatic text replacements</div>
                  <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-ink-secondary">
                    {ruleBreakdown.map((rule) => (
                      <span key={rule.id} className="tabular-nums">
                        <span className="font-mono text-ink">
                          {rule.find} → {rule.replace}
                        </span>{' '}
                        ({rule.count})
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {sourceDoc.strippedSections.length > 0 && (
                <div>
                  <div className="font-medium text-ink mb-2">Removed headers &amp; footers</div>
                  <ul className="space-y-1">
                    {sourceDoc.strippedSections.map((sec) => (
                      <li key={sec.id} className="text-ink-secondary break-words">
                        <span className="font-medium text-ink mr-1.5">{sec.sourceName}:</span>
                        <span className="font-mono line-through text-ink-muted">{sec.text}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {previewMode === 'compare' ? (
        <div className="mx-auto max-w-[1160px] grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
          <div className="bg-surface border border-rule rounded-sm px-5 sm:px-8 py-6 sm:py-7 flex flex-col">
            <div className="pb-3 mb-4 border-b border-rule flex items-center justify-between gap-2">
              <span className="font-display text-sm font-semibold text-ink">Original</span>
              <span className="text-xs text-ink-muted truncate">{sourceDoc.fileName}</span>
            </div>
            <div className="space-y-3 text-sm text-ink-secondary flex-1">
              {sourceDoc.strippedSections
                .filter((s) => s.kind === 'inline-header' || s.kind === 'xml-header')
                .map((s) => (
                  <p
                    key={s.id}
                    className="text-xs font-mono text-rose-700 bg-rose-50 px-2.5 py-1.5 rounded line-through break-words"
                  >
                    {s.text}
                  </p>
                ))}
              {sourceDoc.utterances.slice(0, 60).map((utt) => (
                <div key={utt.id}>
                  {utt.rawSpeakerLine && (
                    <div className="text-ink font-medium">{utt.rawSpeakerLine}</div>
                  )}
                  <p className="leading-relaxed">{utt.body}</p>
                </div>
              ))}
              {sourceDoc.utterances.length > 60 && (
                <p className="text-xs text-ink-muted pt-2">
                  Showing first 60 turns in comparison view. Full document exports in .docx.
                </p>
              )}
              {sourceDoc.strippedSections
                .filter((s) => s.kind === 'inline-footer' || s.kind === 'xml-footer')
                .map((s) => (
                  <p
                    key={s.id}
                    className="text-xs font-mono text-rose-700 bg-rose-50 px-2.5 py-1.5 rounded line-through break-words"
                  >
                    {s.text}
                  </p>
                ))}
            </div>
          </div>

          <div className="bg-surface border border-rule rounded-sm px-5 sm:px-8 py-6 sm:py-7 flex flex-col">
            <div className="pb-3 mb-4 border-b border-rule flex items-center justify-between gap-2">
              <span className="font-display text-sm font-semibold text-ink">Formatted output</span>
              <span className="text-xs text-ink-muted">No headers or footers</span>
            </div>
            <div className="space-y-3 text-ink flex-1" style={docFontStyle}>
              {sourceDoc.utterances.slice(0, 60).map((utt) => {
                if (utt.kind === 'note') {
                  return (
                    <p key={utt.id} className="italic text-ink-secondary">
                      {utt.body}
                    </p>
                  );
                }
                const cleanedBody = applyReplacementsToBody(
                  utt.body,
                  occByUtterance.get(utt.id) ?? []
                );
                if (utt.kind === 'speaker' && utt.speakerName) {
                  const label = formatSpeakerLabel(utt, options);
                  return (
                    <p key={utt.id}>
                      <span className="font-bold">{label}</span> {cleanedBody}
                    </p>
                  );
                }
                return <p key={utt.id}>{cleanedBody}</p>;
              })}
              {sourceDoc.utterances.length > 60 && (
                <p className="text-xs text-ink-muted pt-2 font-sans">
                  Showing first 60 turns in comparison view. Full document exports in .docx.
                </p>
              )}
            </div>
          </div>
        </div>
      ) : (
        <article className="mx-auto max-w-[820px] bg-surface border border-rule rounded-sm shadow-xs px-6 sm:px-14 py-8 sm:py-12 min-h-[420px]">
          <div className="space-y-3 text-ink" style={docFontStyle}>
            {sourceDoc.utterances.map((utt) => {
              if (utt.kind === 'note') {
                return (
                  <p key={utt.id} className="italic text-ink-secondary">
                    {utt.body}
                  </p>
                );
              }
              const cleanedBody = applyReplacementsToBody(
                utt.body,
                occByUtterance.get(utt.id) ?? []
              );
              if (utt.kind === 'speaker' && utt.speakerName) {
                const label = formatSpeakerLabel(utt, options);
                return (
                  <p key={utt.id}>
                    <span className="font-bold">{label}</span> {cleanedBody}
                  </p>
                );
              }
              return <p key={utt.id}>{cleanedBody}</p>;
            })}
          </div>
        </article>
      )}
    </div>
  );
}
