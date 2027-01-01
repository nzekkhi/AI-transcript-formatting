import { useCallback, useEffect, useState } from 'react';
import { TopBar, WorkspaceTab } from './components/TopBar';
import { ControlRail } from './components/ControlRail';
import { DocumentSheet, PreviewMode } from './components/DocumentSheet';
import { ReviewTable } from './components/ReviewTable';
import { FilesView } from './components/FilesView';
import { OfflineNotice } from './components/AndroidInstallCard';
import {
  FormattingOptions,
  ParsedTranscript,
  ReplacementOccurrence,
  ReplacementRuleId,
} from './lib/transcriptTypes';
import {
  buildExportFileName,
  downloadBlob,
  findReplacementOccurrences,
  generateCompatibleDocx,
  parseTextContent,
  parseUploadedFile,
  shareDocxFile,
} from './lib/docxEngine';

const PREFS_STORAGE_KEY = 'transcriptpress:prefs:v1';

const DEFAULT_OPTIONS: FormattingOptions = {
  stripTimestamps: true,
  boldSpeakerLabels: true,
  removeXmlHeadersFooters: true,
  removeInlineBoilerplate: true,
  sameLineSpeaker: true,
  labelSeparator: ':',
  fontFamily: 'Arial',
  fontSize: 11,
};

function loadSavedOptions(): FormattingOptions {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_OPTIONS;
    const parsed = JSON.parse(raw) as Partial<FormattingOptions>;
    return { ...DEFAULT_OPTIONS, ...parsed };
  } catch {
    return DEFAULT_OPTIONS;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('editor');
  const [previewMode, setPreviewMode] = useState<PreviewMode>('formatted');
  const [mobileEditorPane, setMobileEditorPane] = useState<'controls' | 'preview'>('preview');
  const [options, setOptions] = useState<FormattingOptions>(loadSavedOptions);

  const [sourceDoc, setSourceDoc] = useState<ParsedTranscript | null>(null);
  const [referenceDoc, setReferenceDoc] = useState<ParsedTranscript | null>(null);
  const [occurrences, setOccurrences] = useState<ReplacementOccurrence[]>([]);
  const [activeOccurrenceId, setActiveOccurrenceId] = useState<string | null>(null);

  const [isLoadingInitial, setIsLoadingInitial] = useState(true);
  const [isExportingSource, setIsExportingSource] = useState(false);
  const [isExportingRef, setIsExportingRef] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(options));
    } catch {
      // Ignore storage quota issues
    }
  }, [options]);

  useEffect(() => {
    let cancelled = false;

    const loadInitialSamples = async () => {
      try {
        const [csaRes, dampRes] = await Promise.all([
          fetch('/assets/aistudio/csa_a336809f'),
          fetch('/assets/aistudio/damp_b1543f33'),
        ]);

        if (cancelled) return;

        if (csaRes.ok) {
          const csaText = await csaRes.text();
          const parsedSource = await parseTextContent('csa.docx', csaText);
          if (!cancelled) {
            setSourceDoc(parsedSource);
            setOccurrences(findReplacementOccurrences(parsedSource));
          }
        }

        if (dampRes.ok) {
          const dampText = await dampRes.text();
          const parsedRef = await parseTextContent('damp.docx', dampText);
          if (!cancelled) {
            setReferenceDoc(parsedRef);
          }
        }
      } catch {
        // Leave empty upload state gracefully if assets are unavailable
      } finally {
        if (!cancelled) setIsLoadingInitial(false);
      }
    };

    void loadInitialSamples();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleUpdateOptions = useCallback((patch: Partial<FormattingOptions>) => {
    setOptions((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleUploadSource = useCallback(
    async (file: File) => {
      try {
        const parsed = await parseUploadedFile(file);
        setSourceDoc(parsed);
        const found = findReplacementOccurrences(parsed);
        setOccurrences(found);
        setActiveOccurrenceId(null);
        setPreviewMode('formatted');
        setMobileEditorPane('preview');
        showToast(
          `Loaded ${file.name} · ${parsed.strippedSections.length} headers/footers stripped · ${found.length} matches found`
        );
      } catch {
        showToast(`Could not read ${file.name}. Please upload a valid .docx or text file.`);
      }
    },
    [showToast]
  );

  const handleUploadReference = useCallback(
    async (file: File) => {
      try {
        const parsed = await parseUploadedFile(file);
        setReferenceDoc(parsed);
        setOptions((prev) => ({
          ...prev,
          boldSpeakerLabels: parsed.profile.hasBoldSpeakerLabels,
          sameLineSpeaker: parsed.profile.sameLineSpeaker,
          labelSeparator: parsed.profile.labelSeparator,
        }));
        showToast(`Applied speaker format from ${file.name}.`);
      } catch {
        showToast(`Could not read ${file.name}. Please upload a valid .docx or text file.`);
      }
    },
    [showToast]
  );

  const handleToggleOccurrence = useCallback((id: string) => {
    setOccurrences((prev) =>
      prev.map((occ) => (occ.id === id ? { ...occ, enabled: !occ.enabled } : occ))
    );
  }, []);

  const handleToggleRuleGroup = useCallback((ruleId: ReplacementRuleId, enabled: boolean) => {
    setOccurrences((prev) =>
      prev.map((occ) => (occ.ruleId === ruleId ? { ...occ, enabled } : occ))
    );
  }, []);

  const handleToggleAllOccurrences = useCallback((enabled: boolean) => {
    setOccurrences((prev) => prev.map((occ) => ({ ...occ, enabled })));
  }, []);

  const handleToggleRestoreSection = useCallback((sectionId: string) => {
    setSourceDoc((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        strippedSections: prev.strippedSections.map((sec) =>
          sec.id === sectionId ? { ...sec, restore: !sec.restore } : sec
        ),
      };
    });
  }, []);

  const handleJumpToOccurrence = useCallback(
    (occ: ReplacementOccurrence) => {
      setActiveOccurrenceId(occ.id);
      if (previewMode === 'reference') {
        setPreviewMode('formatted');
      }
      setMobileEditorPane('preview');
    },
    [previewMode]
  );

  const handleInspectInEditor = useCallback((occ: ReplacementOccurrence) => {
    setActiveTab('editor');
    setPreviewMode('formatted');
    setMobileEditorPane('preview');
    setActiveOccurrenceId(occ.id);
  }, []);

  const buildSourceBlob = useCallback(async () => {
    if (!sourceDoc) return null;
    const blob = await generateCompatibleDocx(sourceDoc, options, occurrences, true);
    const outName = buildExportFileName(sourceDoc.fileName, '-formatted');
    return { blob, outName };
  }, [sourceDoc, options, occurrences]);

  const buildReferenceBlob = useCallback(async () => {
    if (!referenceDoc) return null;
    const refOptions: FormattingOptions = {
      ...options,
      stripTimestamps: true,
      boldSpeakerLabels: referenceDoc.profile.hasBoldSpeakerLabels,
      sameLineSpeaker: referenceDoc.profile.sameLineSpeaker,
      labelSeparator: referenceDoc.profile.labelSeparator,
      removeXmlHeadersFooters: true,
      removeInlineBoilerplate: true,
    };
    const blob = await generateCompatibleDocx(referenceDoc, refOptions, [], false);
    const outName = buildExportFileName(referenceDoc.fileName, '-compatible');
    return { blob, outName };
  }, [referenceDoc, options]);

  const handleDownloadSource = useCallback(async () => {
    if (!sourceDoc) return;
    setIsExportingSource(true);
    try {
      const result = await buildSourceBlob();
      if (!result) return;
      downloadBlob(result.blob, result.outName);
      showToast(`Downloaded ${result.outName}`);
    } catch {
      showToast('Failed to export .docx file.');
    } finally {
      setIsExportingSource(false);
    }
  }, [sourceDoc, buildSourceBlob, showToast]);

  const handleShareSource = useCallback(async () => {
    if (!sourceDoc) return;
    setIsExportingSource(true);
    try {
      const result = await buildSourceBlob();
      if (!result) return;
      const status = await shareDocxFile(result.blob, result.outName);
      if (status === 'shared') showToast(`Shared ${result.outName}`);
      else if (status === 'unsupported') {
        downloadBlob(result.blob, result.outName);
        showToast(`Downloaded ${result.outName}`);
      }
    } catch {
      showToast('Could not share .docx file.');
    } finally {
      setIsExportingSource(false);
    }
  }, [sourceDoc, buildSourceBlob, showToast]);

  const handleDownloadReference = useCallback(async () => {
    if (!referenceDoc) return;
    setIsExportingRef(true);
    try {
      const result = await buildReferenceBlob();
      if (!result) return;
      downloadBlob(result.blob, result.outName);
      showToast(`Downloaded ${result.outName}`);
    } catch {
      showToast('Failed to export reference .docx file.');
    } finally {
      setIsExportingRef(false);
    }
  }, [referenceDoc, buildReferenceBlob, showToast]);

  const handleShareReference = useCallback(async () => {
    if (!referenceDoc) return;
    setIsExportingRef(true);
    try {
      const result = await buildReferenceBlob();
      if (!result) return;
      const status = await shareDocxFile(result.blob, result.outName);
      if (status === 'shared') showToast(`Shared ${result.outName}`);
      else if (status === 'unsupported') {
        downloadBlob(result.blob, result.outName);
        showToast(`Downloaded ${result.outName}`);
      }
    } catch {
      showToast('Could not share reference .docx file.');
    } finally {
      setIsExportingRef(false);
    }
  }, [referenceDoc, buildReferenceBlob, showToast]);

  const enabledEditCount = occurrences.filter((o) => o.enabled).length;

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink pb-16 md:pb-0">
      <TopBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onDownload={handleDownloadSource}
        canDownload={Boolean(sourceDoc)}
        isExporting={isExportingSource}
      />
      <OfflineNotice />

      {isLoadingInitial ? (
        <div className="flex-1 flex flex-col lg:flex-row">
          <div className="hidden lg:block w-[372px] bg-surface border-r border-rule p-5 space-y-4">
            <div className="h-4 w-24 bg-surface-muted rounded animate-pulse" />
            <div className="h-14 w-full bg-surface-muted rounded animate-pulse" />
            <div className="h-14 w-full bg-surface-muted rounded animate-pulse" />
            <div className="pt-4 space-y-3">
              <div className="h-4 w-28 bg-surface-muted rounded animate-pulse" />
              <div className="h-5 w-4/5 bg-surface-muted rounded animate-pulse" />
              <div className="h-5 w-3/4 bg-surface-muted rounded animate-pulse" />
              <div className="h-5 w-5/6 bg-surface-muted rounded animate-pulse" />
            </div>
          </div>
          <div className="flex-1 p-4 sm:p-8">
            <div className="mx-auto max-w-[780px] bg-surface border border-rule rounded-sm p-8 sm:p-12 space-y-4">
              <div className="h-4 w-3/4 bg-surface-muted rounded animate-pulse" />
              <div className="h-4 w-full bg-surface-muted rounded animate-pulse" />
              <div className="h-4 w-5/6 bg-surface-muted rounded animate-pulse" />
              <div className="h-4 w-2/3 bg-surface-muted rounded animate-pulse" />
            </div>
          </div>
        </div>
      ) : activeTab === 'editor' ? (
        <main className="flex-1 flex flex-col lg:flex-row min-h-0">
          {/* Mobile pane switcher inside Editor */}
          <div className="lg:hidden px-4 py-2.5 bg-surface border-b border-rule">
            <div
              role="tablist"
              aria-label="Editor view"
              className="grid grid-cols-2 gap-1 p-1 bg-surface-muted rounded-md"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mobileEditorPane === 'preview'}
                onClick={() => setMobileEditorPane('preview')}
                className={`min-h-[38px] text-xs font-medium rounded transition-colors cursor-pointer ${
                  mobileEditorPane === 'preview'
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-ink-secondary'
                }`}
              >
                Transcript preview
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mobileEditorPane === 'controls'}
                onClick={() => setMobileEditorPane('controls')}
                className={`min-h-[38px] text-xs font-medium rounded transition-colors cursor-pointer tabular-nums ${
                  mobileEditorPane === 'controls'
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-ink-secondary'
                }`}
              >
                Options &amp; checks ({enabledEditCount})
              </button>
            </div>
          </div>

          <div className={mobileEditorPane === 'controls' ? 'block' : 'hidden lg:block'}>
            <ControlRail
              sourceDoc={sourceDoc}
              referenceDoc={referenceDoc}
              options={options}
              occurrences={occurrences}
              activeOccurrenceId={activeOccurrenceId}
              onUploadSource={handleUploadSource}
              onUploadReference={handleUploadReference}
              onUpdateOptions={handleUpdateOptions}
              onToggleOccurrence={handleToggleOccurrence}
              onToggleRuleGroup={handleToggleRuleGroup}
              onToggleAllOccurrences={handleToggleAllOccurrences}
              onJumpToOccurrence={handleJumpToOccurrence}
              onOpenFilesTab={() => setActiveTab('files')}
            />
          </div>

          <div
            className={`flex-1 min-w-0 flex flex-col ${
              mobileEditorPane === 'preview' ? 'flex' : 'hidden lg:flex'
            }`}
          >
            <DocumentSheet
              sourceDoc={sourceDoc}
              referenceDoc={referenceDoc}
              options={options}
              occurrences={occurrences}
              previewMode={previewMode}
              onPreviewModeChange={setPreviewMode}
              activeOccurrenceId={activeOccurrenceId}
              onToggleOccurrence={handleToggleOccurrence}
              onToggleRestoreSection={handleToggleRestoreSection}
              onDownloadReference={handleDownloadReference}
              isExportingRef={isExportingRef}
            />
          </div>
        </main>
      ) : activeTab === 'review' ? (
        <ReviewTable
          occurrences={occurrences}
          onToggleOccurrence={handleToggleOccurrence}
          onToggleRuleGroup={handleToggleRuleGroup}
          onToggleAllOccurrences={handleToggleAllOccurrences}
          onInspectInEditor={handleInspectInEditor}
        />
      ) : (
        <FilesView
          sourceDoc={sourceDoc}
          referenceDoc={referenceDoc}
          onUploadSource={handleUploadSource}
          onUploadReference={handleUploadReference}
          onDownloadSource={handleDownloadSource}
          onDownloadReference={handleDownloadReference}
          onShareSource={handleShareSource}
          onShareReference={handleShareReference}
          isExportingSource={isExportingSource}
          isExportingRef={isExportingRef}
        />
      )}

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-5 inset-x-4 md:inset-x-auto md:right-5 z-50 bg-ink text-white text-xs font-medium px-4 py-2.5 rounded-md shadow-md text-center md:text-left"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
