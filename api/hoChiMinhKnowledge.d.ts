export interface UploadedDocumentMeta {
  id: string;
  title: string;
  shortTitle: string;
  fileName: string;
  publicPath: string;
  pages: number;
  scope: string;
}

export interface HcmDocumentSection {
  id: string;
  category: string;
  title: string;
  pageRange: string;
  hasOfficialAnswer: boolean;
  keywords: string[];
  content: string;
}

export interface ScoredDocumentSection extends HcmDocumentSection {
  score: number;
}

export declare const UPLOADED_DOCUMENTS_META: UploadedDocumentMeta[];
export declare const HCM_DOCUMENT_SECTIONS: HcmDocumentSection[];

export declare function normalizeVietnamese(str?: string): string;
export declare function retrieveRelevantDocumentSections(
  query?: string,
  limit?: number
): ScoredDocumentSection[];
export declare function buildDocumentContextForPrompt(
  query?: string,
  maxChars?: number
): string;
export declare function answerFromUploadedDocuments(query?: string): string | null;
