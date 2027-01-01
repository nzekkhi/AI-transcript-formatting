import { ReactNode, useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Download, RotateCcw } from 'lucide-react';
import {
  FormattingOptions,
  ParsedTranscript,
  ReplacementOccurrence,
} from '../lib/transcriptTypes';
import { formatSpeakerLabel } from '../lib/docxEngine';

export type PreviewMode = 'formatted' | 'compare' | 'reference';

interface DocumentSheetProps {
  sourceDoc: ParsedTranscript | null;
  referenceDoc: ParsedTranscript | null;
  options: FormattingOptions;
  occurrences: ReplacementOccurrence[];
  previewMode: PreviewMode;
  onPreviewModeChange: (mode: PreviewMode) => void;
  activeOccurrenceId: string | null;
  onToggleOccurrence: (id: string) => void;
  onToggleRestoreSection: (sectionId: string) => void;
  onDownloadReference: () => void;
  isExportingRef: boolean;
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
  referenceDoc,
  options,
  occurrences,
  previewMode,
  onPreviewModeChange,
  activeOccurrenceId,
  onToggleOccurrence,
  onToggleRestoreSection,
  onDownloadReference,
  isExportingRef,
}: DocumentSheetProps) {
  const [showStripped, setShowStripped] = useState(false);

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

  useEffect(() => {
    if (!activeOccurrenceId) return;
    const el = document.getElementById(`occ-inline-${activeOccurrenceId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeOccurrenceId]);

  const activeStrippedSections = useMemo(() => {
    if (!sourceDoc) return [];
    return sourceDoc.strippedSections.filter((s) => {
      if (s.kind === 'xml-header' || s.kind === 'xml-footer') return options.removeXmlHeadersFooters;
      return options.removeInlineBoilerplate;
    });
  }, [sourceDoc, options.removeXmlHeadersFooters, options.removeInlineBoilerplate]);

  const removedCount = activeStrippedSections.filter((s) => !s.restore).length;
  const appliedReplacements = occurrences.filter((o) => o.enabled).length;

  const renderInteractiveBody = (utteranceId: string, body: string): ReactNode => {
    const list = occByUtterance.get(utteranceId);
    if (!list || list.length === 0) return body;

    const nodes: ReactNode[] = [];
    let cursor = 0;

    for (const occ of list) {
      if (occ.startOffset > cursor) {
        nodes.push(body.slice(cursor, occ.startOffset));
      }
      const isActive = activeOccurrenceId === occ.id;
      nodes.push(
        <button
          key={occ.id}
          id={`occ-inline-${occ.id}`}
          type="button"
          onClick={() => onToggleOccurrence(occ.id)}
          title={
            occ.enabled
              ? `Applied: "${occ.matchText}" → "${occ.replacementText}". Click to undo.`
              : `Skipped: "${occ.matchText}". Click to replace with "${occ.replacementText}".`
          }
          className={`inline rounded px-0.5 transition-colors cursor-pointer ${
            occ.enabled
              ? isActive
                ? 'bg-accent/20 text-accent underline decoration-accent decoration-2 underline-offset-2'
                : 'bg-accent-soft text-accent underline decoration-accent/60 decoration-1 underline-offset-2 hover:bg-accent/15'
              : isActive
                ? 'bg-amber-100 text-amber-900 line-through decoration-amber-700'
                : 'bg-surface-muted text-ink-secondary line-through decoration-ink-muted hover:bg-amber-50 hover:text-amber-900'
          }`}
        >
          {occ.enabled ? occ.replacementText : occ.matchText}
        </button>
      );
      cursor = occ.endOffset;
    }

    if (cursor < body.length) {
      nodes.push(body.slice(cursor));
    }

    return nodes;
  };

  const docFontStyle = {
    fontFamily: getPreviewFontCss(options.fontFamily),
    fontSize: `${options.fontSize}pt`,
    lineHeight: 1.5,
  };

  return (
    <section className="flex-1 min-w-0 bg-canvas flex flex-col">
      {/* Sub-toolbar */}
      <div className="px-5 lg:px-8 py-3 border-b border-rule bg-surface/80 backdrop-blur-xs flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Preview modes"
          className="inline-flex items-center gap-1 p-1 bg-surface-muted rounded-md"
        >
          {(
            [
              { id: 'formatted', label: 'Formatted preview' },
              { id: 'compare', label: 'Before & after' },
              { id: 'reference', label: 'Reference format' },
            ] as Array<{ id: PreviewMode; label: string }>
          ).map((mode) => (
            <button
              key={mode.id}
              role="tab"
              type="button"
              aria-selected={previewMode === mode.id}
              onClick={() => onPreviewModeChange(mode.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                previewMode === mode.id
                  ? 'bg-surface text-ink shadow-xs'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs text-ink-secondary tabular-nums">
          {previewMode === 'reference' ? (
            referenceDoc ? (
              <>
                <span>{referenceDoc.profile.speakerCount} turns</span>
                <span aria-hidden="true">·</span>
                <span>{referenceDoc.profile.hasBoldSpeakerLabels ? 'Bold labels' : 'Plain labels'}</span>
                <button
                  type="button"
                  onClick={onDownloadReference}
                  disabled={isExportingRef}
                  className="ml-2 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-ink bg-surface border border-rule-strong rounded-md hover:bg-surface-muted transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isExportingRef ? 'Exporting…' : 'Download reference .docx'}</span>
                </button>
              </>
            ) : (
              <span>No reference uploaded</span>
            )
          ) : sourceDoc ? (
            <>
              <span>{sourceDoc.profile.speakerCount} turns</span>
              <span aria-hidden="true">·</span>
              <span>{removedCount} headers/footers removed</span>
              <span aria-hidden="true">·</span>
              <span>{appliedReplacements} edits applied</span>
            </>
          ) : (
            <span>Upload a transcript to begin</span>
          )}
        </div>
      </div>

      {/* Scrollable Sheet Canvas */}
      <div className="flex-1 overflow-y-auto doc-scroll px-4 sm:px-8 py-6 sm:py-8">
        {previewMode === 'reference' ? (
          <div className="mx-auto max-w-[780px] bg-surface border border-rule rounded-sm shadow-xs px-8 sm:px-14 py-10 sm:py-12 min-h-[560px]">
            {referenceDoc ? (
              <>
                <div className="pb-5 mb-6 border-b border-rule flex items-center justify-between gap-4">
                  <div>
                    <div className="text-xs text-ink-muted">Reference format sample</div>
                    <h3 className="font-display text-base font-semibold text-ink">
                      {referenceDoc.fileName}
                    </h3>
                  </div>
                  <div className="text-xs text-ink-secondary">
                    MS Word &amp; Google Docs ready
                  </div>
                </div>
                <div className="space-y-3 text-ink" style={docFontStyle}>
                  {referenceDoc.utterances.map((utt) => {
                    if (utt.kind === 'note') {
                      return (
                        <p key={utt.id} className="italic text-ink-secondary">
                          {utt.body}
                        </p>
                      );
                    }
                    if (utt.kind === 'speaker' && utt.speakerName) {
                      return (
                        <p key={utt.id}>
                          <span className={referenceDoc.profile.hasBoldSpeakerLabels ? 'font-bold' : ''}>
                            {utt.speakerName}
                            {referenceDoc.profile.labelSeparator}
                          </span>{' '}
                          <span>{utt.body}</span>
                        </p>
                      );
                    }
                    return <p key={utt.id}>{utt.body}</p>;
                  })}
                </div>
              </>
            ) : (
              <div className="py-20 text-center">
                <p className="text-sm font-medium text-ink">No reference document uploaded</p>
                <p className="text-xs text-ink-muted mt-1">
                  Upload a formatted transcript in the sidebar to match its speaker label style.
                </p>
              </div>
            )}
          </div>
        ) : !sourceDoc ? (
          <div className="mx-auto max-w-[780px] bg-surface border border-rule rounded-sm px-8 py-24 text-center">
            <p className="font-display text-base font-semibold text-ink">No transcript loaded</p>
            <p className="text-sm text-ink-secondary mt-1">
              Upload a .docx or text transcript in the sidebar to format speaker labels and remove headers/footers.
            </p>
          </div>
        ) : previewMode === 'compare' ? (
          <div className="mx-auto max-w-[1160px] grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
            {/* Before Column */}
            <div className="bg-surface border border-rule rounded-sm px-6 sm:px-8 py-7 flex flex-col">
              <div className="pb-3 mb-5 border-b border-rule flex items-center justify-between gap-2">
                <span className="font-display text-sm font-semibold text-ink">Original</span>
                <span className="text-xs text-ink-muted truncate">{sourceDoc.fileName}</span>
              </div>
              <div className="space-y-3 text-sm text-ink-secondary flex-1">
                {sourceDoc.strippedSections
                  .filter((s) => s.kind === 'inline-header' || s.kind === 'xml-header')
                  .map((s) => (
                    <p
                      key={s.id}
                      className="text-xs font-mono text-rose-700 bg-rose-50 px-2.5 py-1.5 rounded line-through"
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
                      className="text-xs font-mono text-rose-700 bg-rose-50 px-2.5 py-1.5 rounded line-through"
                    >
                      {s.text}
                    </p>
                  ))}
              </div>
            </div>

            {/* After Column */}
            <div className="bg-surface border border-rule rounded-sm px-6 sm:px-8 py-7 flex flex-col">
              <div className="pb-3 mb-5 border-b border-rule flex items-center justify-between gap-2">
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
                  if (utt.kind === 'speaker' && utt.speakerName) {
                    const label = formatSpeakerLabel(utt, options);
                    return options.sameLineSpeaker ? (
                      <p key={utt.id}>
                        <span className={options.boldSpeakerLabels ? 'font-bold' : ''}>{label}</span>{' '}
                        {renderInteractiveBody(utt.id, utt.body)}
                      </p>
                    ) : (
                      <div key={utt.id}>
                        <div className={options.boldSpeakerLabels ? 'font-bold' : ''}>{label}</div>
                        <p>{renderInteractiveBody(utt.id, utt.body)}</p>
                      </div>
                    );
                  }
                  return <p key={utt.id}>{renderInteractiveBody(utt.id, utt.body)}</p>;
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
          <div className="mx-auto max-w-[780px] space-y-4">
            {/* Removed headers & footers drawer */}
            {activeStrippedSections.length > 0 && (
              <div className="bg-surface border border-rule rounded-md">
                <button
                  type="button"
                  onClick={() => setShowStripped((v) => !v)}
                  className="w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-canvas/60 transition-colors rounded-md"
                >
                  <span className="text-xs font-medium text-ink-secondary">
                    Removed headers &amp; footers ({removedCount} stripped
                    {activeStrippedSections.length - removedCount > 0
                      ? `, ${activeStrippedSections.length - removedCount} restored`
                      : ''}
                    )
                  </span>
                  {showStripped ? (
                    <ChevronUp className="w-4 h-4 text-ink-muted shrink-0" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-ink-muted shrink-0" aria-hidden="true" />
                  )}
                </button>
                {showStripped && (
                  <div className="border-t border-rule px-4 py-3 space-y-2">
                    {activeStrippedSections.map((sec) => (
                      <div
                        key={sec.id}
                        className="flex items-start justify-between gap-3 text-xs py-1"
                      >
                        <div className="min-w-0">
                          <span className="font-medium text-ink-secondary mr-2">
                            {sec.sourceName}:
                          </span>
                          <span
                            className={`font-mono ${
                              sec.restore ? 'text-ink' : 'line-through text-ink-muted'
                            }`}
                          >
                            {sec.text}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onToggleRestoreSection(sec.id)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:text-accent-hover whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" aria-hidden="true" />
                          <span>{sec.restore ? 'Remove again' : 'Keep line'}</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* US-Letter Document Sheet */}
            <article className="bg-surface border border-rule rounded-sm shadow-xs px-8 sm:px-14 py-10 sm:py-12 min-h-[680px]">
              <div className="space-y-3 text-ink" style={docFontStyle}>
                {sourceDoc.strippedSections
                  .filter(
                    (s) =>
                      (s.kind === 'inline-header' &&
                        (s.restore || !options.removeInlineBoilerplate)) ||
                      (s.kind === 'xml-header' && s.restore)
                  )
                  .map((s) => (
                    <p key={s.id} className="text-ink-secondary">
                      {s.text}
                    </p>
                  ))}

                {sourceDoc.utterances.map((utt) => {
                  if (utt.kind === 'note') {
                    return (
                      <p key={utt.id} className="italic text-ink-secondary">
                        {utt.body}
                      </p>
                    );
                  }
                  if (utt.kind === 'speaker' && utt.speakerName) {
                    const label = formatSpeakerLabel(utt, options);
                    return options.sameLineSpeaker ? (
                      <p key={utt.id}>
                        <span className={options.boldSpeakerLabels ? 'font-bold' : ''}>{label}</span>{' '}
                        {renderInteractiveBody(utt.id, utt.body)}
                      </p>
                    ) : (
                      <div key={utt.id} className="pt-1">
                        <div className={options.boldSpeakerLabels ? 'font-bold' : ''}>{label}</div>
                        <p>{renderInteractiveBody(utt.id, utt.body)}</p>
                      </div>
                    );
                  }
                  return <p key={utt.id}>{renderInteractiveBody(utt.id, utt.body)}</p>;
                })}

                {sourceDoc.strippedSections
                  .filter(
                    (s) =>
                      (s.kind === 'inline-footer' &&
                        (s.restore || !options.removeInlineBoilerplate)) ||
                      (s.kind === 'xml-footer' && s.restore)
                  )
                  .map((s) => (
                    <p key={s.id} className="text-ink-secondary pt-3">
                      {s.text}
                    </p>
                  ))}
              </div>
            </article>

            <p className="text-center text-xs text-ink-muted pb-4">
              Click any highlighted phrase directly in the document to toggle its replacement.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
