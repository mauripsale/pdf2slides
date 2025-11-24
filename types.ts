export interface Slide {
  id: string;
  title: string;
  imageUrl: string; // The rendered PDF page
  speakerNotes: string;
  dimensions: {
    width: number; // in points/pixels
    height: number;
  };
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