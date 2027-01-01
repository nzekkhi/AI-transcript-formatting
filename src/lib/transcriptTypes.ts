export type ReplacementRuleId =
  | 'dot-but'
  | 'dot-so'
  | 'dot-and'
  | 'cap-yeah'
  | 'low-yeah'
  | 'comma-you-know'
  | 'start-you-know'
  | 'ellipsis';

export interface ReplacementRuleDef {
  id: ReplacementRuleId;
  find: string;
  replace: string;
  label: string;
  description: string;
}

export const REPLACEMENT_RULES: ReplacementRuleDef[] = [
  {
    id: 'dot-but',
    find: '. But',
    replace: ', but',
    label: '. But → , but',
    description: 'Exact period + capitalized But',
  },
  {
    id: 'dot-so',
    find: '. So',
    replace: ', so',
    label: '. So → , so',
    description: 'Exact period + capitalized So',
  },
  {
    id: 'dot-and',
    find: '. And',
    replace: ', and',
    label: '. And → , and',
    description: 'Exact period + capitalized And',
  },
  {
    id: 'cap-yeah',
    find: 'Yeah',
    replace: 'Yes',
    label: 'Yeah → Yes',
    description: 'Whole word, capitalized Yeah',
  },
  {
    id: 'low-yeah',
    find: 'yeah',
    replace: 'yes',
    label: 'yeah → yes',
    description: 'Whole word, lowercase yeah',
  },
  {
    id: 'comma-you-know',
    find: ', you know,',
    replace: '',
    label: ', you know, → (removed)',
    description: 'Exact mid-sentence filler phrase',
  },
  {
    id: 'start-you-know',
    find: 'You know, ',
    replace: '',
    label: 'You know,  → (removed)',
    description: 'Sentence start including space after comma',
  },
  {
    id: 'ellipsis',
    find: '… / ...',
    replace: '--',
    label: '… / ... → --',
    description: 'Single ellipsis character or three consecutive dots',
  },
];

export type ExportFont = 'Arial' | 'Calibri' | 'Times New Roman' | 'Georgia';
export type ExportFontSize = 10 | 11 | 12;

export interface FormattingOptions {
  stripTimestamps: boolean;
  boldSpeakerLabels: boolean;
  removeXmlHeadersFooters: boolean;
  removeInlineBoilerplate: boolean;
  sameLineSpeaker: boolean;
  labelSeparator: ':' | ' -' | '.';
  fontFamily: ExportFont;
  fontSize: ExportFontSize;
}

export interface StrippedSection {
  id: string;
  kind: 'xml-header' | 'xml-footer' | 'inline-header' | 'inline-footer';
  sourceName: string;
  text: string;
  restore: boolean;
}

export interface TranscriptUtterance {
  id: string;
  index: number;
  kind: 'speaker' | 'note' | 'text';
  rawLine: string;
  rawSpeakerLine?: string;
  speakerName?: string;
  timestamp?: string;
  separator?: string;
  body: string;
}

export interface DetectedFormatProfile {
  sourceKind: 'docx' | 'text';
  hasTimestamps: boolean;
  timestampCount: number;
  hasBoldSpeakerLabels: boolean;
  sameLineSpeaker: boolean;
  labelSeparator: ':' | ' -' | '.';
  speakerCount: number;
  uniqueSpeakers: string[];
  xmlHeaderCount: number;
  xmlFooterCount: number;
  inlineBoilerplateCount: number;
  exampleLabel: string;
}

export interface ParsedTranscript {
  fileName: string;
  displayName: string;
  fileSizeBytes: number;
  fileKind: 'docx' | 'text';
  rawText: string;
  utterances: TranscriptUtterance[];
  strippedSections: StrippedSection[];
  profile: DetectedFormatProfile;
}

export interface ReplacementOccurrence {
  id: string;
  ruleId: ReplacementRuleId;
  utteranceId: string;
  utteranceIndex: number;
  speakerDisplay: string;
  startOffset: number;
  endOffset: number;
  matchText: string;
  replacementText: string;
  contextBefore: string;
  contextAfter: string;
  enabled: boolean;
}
