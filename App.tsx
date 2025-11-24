import React, { useState } from 'react';
import PptxGenJS from 'pptxgenjs';
import { PresentationData, AppState, Slide } from './types';
import FileUpload from './components/FileUpload';
import SlidePreview from './components/SlidePreview';
import ProcessingState from './components/ProcessingState';
import { fileToBase64 } from './utils/fileUtils';
import { renderPdfPagesToImages } from './utils/pdfRenderer';
import { generateSlidesMetadata } from './services/gemini';
import { Download, ChevronLeft, Layout, RefreshCw, Zap, Image as ImageIcon, Loader2 } from 'lucide-react';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [presentationData, setPresentationData] = useState<PresentationData | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [isExporting, setIsExporting] = useState<boolean>(false);

  const handleFileSelect = async (file: File) => {
    try {
      setAppState(AppState.PROCESSING);
      setErrorMsg('');
      
      // Step 1: Render PDF pages to images (Visual Fidelity)
      setStatusMessage("Rendering ultra-high-res slides (this takes a moment)...");
      const renderedPages = await renderPdfPagesToImages(file);
      
      if (renderedPages.length === 0) {
        throw new Error("No pages extracted from PDF");
      }

      // Step 2: Analyze with Gemini (Structure & Notes)
      setStatusMessage("Analyzing content with Gemini...");
      const base64Pdf = await fileToBase64(file);
      const metadataResponse = await generateSlidesMetadata(base64Pdf, renderedPages.length);
      
      // Step 3: Combine Images with Metadata
      const newSlides: Slide[] = renderedPages.map((pageData, index) => {
        // Find matching metadata or fallback
        const meta = metadataResponse.pages.find(p => p.pageNumber === index + 1) || {
          title: `Slide ${index + 1}`,
          speakerNotes: "Slide generated from PDF page."
        };
        
        return {
          id: `slide-${index}-${Date.now()}`,
          title: meta.title,
          imageUrl: pageData.imageUrl,
          speakerNotes: meta.speakerNotes,
          dimensions: {
            width: pageData.width,
            height: pageData.height
          }
        };
      });

      setPresentationData({
        title: metadataResponse.presentationTitle || file.name.replace('.pdf', ''),
        slides: newSlides
      });
      
      setAppState(AppState.REVIEW);
    } catch (err: any) {
      console.error(err);
      setErrorMsg("Failed to process document. Ensure the PDF is not password protected and try again.");
      setAppState(AppState.ERROR);
    }
  };

  const handleExport = async () => {
    if (!presentationData || presentationData.slides.length === 0) return;
    
    try {
      setIsExporting(true);
      const pptx = new PptxGenJS();
      
      // LOGIC FOR PERFECT RESOLUTION MATCHING:
      // Instead of using a standard 16:9 layout, we define a Custom Layout 
      // based on the dimensions of the FIRST slide of the PDF.
      // PDF dimensions are usually in Points (pt).
      // PPTXGenJS accepts inches. 1 inch = 72 points.
      
      const firstSlide = presentationData.slides[0];
      const widthInInches = firstSlide.dimensions.width / 72;
      const heightInInches = firstSlide.dimensions.height / 72;
      
      const layoutName = 'PDF_MATCHED_LAYOUT';
      
      pptx.defineLayout({ 
        name: layoutName, 
        width: widthInInches, 
        height: heightInInches 
      });
      
      pptx.layout = layoutName;
      
      pptx.author = 'SlideGenius';
      pptx.company = 'SlideGenius AI';
      pptx.title = presentationData.title;

      // Create a slide for each page
      presentationData.slides.forEach((slide) => {
        const pptSlide = pptx.addSlide();
        
        // Add the PDF page image as the full slide content.
        // By setting w/h to '100%', it fills our custom-sized slide exactly.
        // Because the slide size matches the PDF aspect ratio, there is NO stretching.
        pptSlide.addImage({
          data: slide.imageUrl,
          x: 0,
          y: 0,
          w: '100%',
          h: '100%',
        });

        // Add speaker notes
        pptSlide.addNotes(slide.speakerNotes);
      });

      await pptx.writeFile({ fileName: `${presentationData.title.replace(/\s+/g, '_')}_HighRes.pptx` });
    } catch (err) {
      console.error("Export failed", err);
      alert("Failed to generate PowerPoint file. The file might be too large for the browser to handle.");
    } finally {
      setIsExporting(false);
    }
  };

  const resetApp = () => {
    setAppState(AppState.IDLE);
    setPresentationData(null);
    setErrorMsg('');
    setStatusMessage('');
    setIsExporting(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-20">
      
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-2 cursor-pointer" onClick={resetApp}>
            <div className="bg-primary p-1.5 rounded-lg">
              <Layout className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-indigo-600">
              SlideGenius
            </span>
          </div>
          <div className="flex items-center space-x-4">
            {appState === AppState.REVIEW && (
               <button 
                onClick={resetApp}
                className="text-sm text-slate-500 hover:text-slate-800 font-medium px-3 py-2 rounded-md transition-colors flex items-center"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                New File
              </button>
            )}
            <div className="hidden sm:flex items-center text-xs text-slate-400 border border-slate-200 rounded-full px-3 py-1">
              <Zap className="w-3 h-3 mr-1 text-yellow-500 fill-yellow-500" />
              Powered by Gemini 2.5
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        
        {/* IDLE STATE: Upload */}
        {appState === AppState.IDLE && (
          <div className="max-w-3xl mx-auto text-center animate-in fade-in slide-in-from-bottom-4 duration-700">
            <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 mb-6 tracking-tight">
              PDF to Slides <br className="hidden md:block"/>
              <span className="text-primary">Pixel-Perfect Conversion</span>
            </h1>
            <p className="text-lg text-slate-600 mb-10 max-w-2xl mx-auto leading-relaxed">
              Convert your PDF documents into presentations while preserving <strong>exact resolution and dimensions</strong>. Our AI adds the speaker notes, while we keep your visuals pristine.
            </p>
            
            <FileUpload onFileSelect={handleFileSelect} isProcessing={false} />

            <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
              {[
                { icon: ImageIcon, title: "Lossless Quality", desc: "Uses 5x render scaling and PNG format to match professional print quality." },
                { icon: Layout, title: "Exact Dimensions", desc: "The PowerPoint slide size adjusts to match your PDF page size perfectly." },
                { icon: Download, title: "Universal Format", desc: "Export as .pptx compatible with PowerPoint and Google Slides." }
              ].map((feature, idx) => (
                <div key={idx} className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
                  <feature.icon className="w-8 h-8 text-primary mb-4" />
                  <h3 className="font-semibold text-slate-900 mb-2">{feature.title}</h3>
                  <p className="text-sm text-slate-500">{feature.desc}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PROCESSING STATE */}
        {appState === AppState.PROCESSING && (
          <div className="max-w-xl mx-auto">
             <ProcessingState />
             <p className="text-center text-slate-400 mt-4 text-sm font-medium animate-pulse">{statusMessage}</p>
          </div>
        )}

        {/* ERROR STATE */}
        {appState === AppState.ERROR && (
          <div className="max-w-md mx-auto text-center py-20">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <Layout className="w-8 h-8 text-red-500 rotate-45" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">Oops! Something went wrong</h2>
            <p className="text-slate-600 mb-8">{errorMsg}</p>
            <button 
              onClick={resetApp}
              className="bg-primary hover:bg-primary/90 text-white font-medium px-6 py-3 rounded-lg shadow-lg shadow-primary/25 transition-all active:scale-95"
            >
              Try Again
            </button>
          </div>
        )}

        {/* REVIEW STATE */}
        {appState === AppState.REVIEW && presentationData && (
          <div className="animate-in fade-in duration-500">
            <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
              <div>
                <button 
                  onClick={resetApp} 
                  className="text-slate-500 hover:text-primary mb-2 flex items-center text-sm font-medium transition-colors"
                >
                  <ChevronLeft className="w-4 h-4 mr-1" />
                  Back to Upload
                </button>
                <h2 className="text-3xl font-bold text-slate-900">{presentationData.title}</h2>
                <p className="text-slate-500 mt-1">{presentationData.slides.length} slides ready for export</p>
              </div>
              
              <button
                onClick={handleExport}
                disabled={isExporting}
                className={`flex items-center justify-center font-medium px-6 py-3 rounded-lg shadow-lg transition-all transform hover:-translate-y-0.5 active:translate-y-0 ${
                  isExporting 
                    ? 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none' 
                    : 'bg-secondary hover:bg-secondary/90 text-white shadow-secondary/25'
                }`}
              >
                {isExporting ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Generating High-Res File...
                  </>
                ) : (
                  <>
                    <Download className="w-5 h-5 mr-2" />
                    Download Presentation (.pptx)
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
              {presentationData.slides.map((slide, index) => (
                <SlidePreview 
                  key={slide.id} 
                  slide={slide} 
                  index={index} 
                  total={presentationData.slides.length} 
                />
              ))}
            </div>
          </div>
        )}

      </main>
    </div>
  );
};

export default App;