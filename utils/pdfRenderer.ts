import * as pdfjsLib from 'pdfjs-dist';

// Set the worker source to the CDN version matching the library
pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.0.379/build/pdf.worker.min.mjs";

interface RenderedPage {
  imageUrl: string;
  width: number;
  height: number;
}

export const renderPdfPagesToImages = async (file: File): Promise<RenderedPage[]> => {
  const arrayBuffer = await file.arrayBuffer();
  
  // Load the PDF document
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;
  
  const renderedPages: RenderedPage[] = [];
  
  // SCALE STRATEGY: 
  // Scale 5.0 is extremely high resolution (~360-400 DPI depending on base).
  // We use this to generate the image data.
  // We ALSO get the viewport at scale 1.0 to determine the physical "slide size" in points.
  const renderScale = 5.0; 

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    
    // 1. Get dimensions at scale 1.0 (Base PDF points)
    // This is needed to tell PowerPoint how big the slide physically is (in inches/points)
    const baseViewport = page.getViewport({ scale: 1.0 });

    // 2. Get viewport for the actual High-Res Image Render
    const renderViewport = page.getViewport({ scale: renderScale });
    
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d', { 
      alpha: false,
      willReadFrequently: false 
    });
    
    if (!context) {
      throw new Error("Could not get canvas context");
    }

    canvas.height = renderViewport.height;
    canvas.width = renderViewport.width;

    // Fill white background (crucial for non-transparent PNGs)
    context.fillStyle = '#FFFFFF';
    context.fillRect(0, 0, canvas.width, canvas.height);

    const renderContext = {
      canvasContext: context,
      viewport: renderViewport,
    };

    // Cast to any to suppress TS error about missing 'canvas' property in some pdfjs-dist type definitions
    await page.render(renderContext as any).promise;
    
    renderedPages.push({
      imageUrl: canvas.toDataURL('image/png', 1.0), // Use full quality PNG
      width: baseViewport.width,   // Original PDF width (points)
      height: baseViewport.height  // Original PDF height (points)
    });
  }

  return renderedPages;
};