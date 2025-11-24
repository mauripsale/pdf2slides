export interface Slide {
  id: string;
  title: string;
  imageUrl: string; // The rendered PDF page
  speakerNotes: string;
}

export interface PresentationData {
  title: string;
  slides: Slide[];
}

export enum AppState {
  IDLE = 'IDLE',
  PROCESSING = 'PROCESSING',
  REVIEW = 'REVIEW',
  ERROR = 'ERROR',
}

export interface PageMetadata {
  pageNumber: number;
  title: string;
  speakerNotes: string;
}

export interface GeneratedResponse {
  presentationTitle: string;
  pages: PageMetadata[];
}