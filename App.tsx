import React, { useState } from 'react';
import PptxGenJS from 'pptxgenjs';
import { PresentationData, AppState, Slide } from './types';
import FileUpload from './components/FileUpload';
import SlidePreview from './components/SlidePreview';
import ProcessingState from './components/ProcessingState';
import { fileToBase64 } from './utils/fileUtils';
import { renderPdfPagesToImages } from './utils/pdfRenderer';
import { generateSlidesMetadata } from './services/gemini';
import { Download, ChevronLeft, Layout, RefreshCw, Zap, Image as ImageIcon } from 'lucide-react';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [presentationData, setPresentationData] = useState<PresentationData | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [statusMessage, setStatusMessage] = useState<string>('');

  const handleFileSelect = async (file: File) => {
    try {
      setAppState(AppState.PROCESSING);
      setErrorMsg('');
      
      // Step 1: Render PDF pages to images (Visual Fidelity)
      setStatusMessage("Rendering PDF pages to images...");
      const pageImages = await renderPdfPagesToImages(file);
      
      if (pageImages.length === 0) {
        throw new Error("No pages extracted from PDF");
      }

      // Step 2: Analyze with Gemini (Structure & Notes)
      setStatusMessage("Analyzing content with Gemini...");
      const base64Pdf = await fileToBase64(file);
      const metadataResponse = await generateSlidesMetadata(base64Pdf, pageImages.length);
      
      // Step 3: Combine Images with Metadata
      const newSlides: Slide[] = pageImages.map((img, index) => {
        // Find matching metadata or fallback
        const meta = metadataResponse.pages.find(p => p.pageNumber === index + 1) || {
          title: `Slide ${index + 1}`,
          speakerNotes: "Slide generated from PDF page."
        };
        
        return {
          id: `slide-${index}-${Date.now()}`,
          title: meta.title,
          imageUrl: img,
          speakerNotes: meta.speakerNotes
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

  const handleExport = () => {
    if (!presentationData) return;

    const pptx = new PptxGenJS();
    pptx.layout = 'LAYOUT_16x9';
    
    pptx.author = 'SlideGenius';
    pptx.company = 'SlideGenius AI';
    pptx.title = presentationData.title;

    // Create a slide for each page
    presentationData.slides.forEach((slide) => {
      const pptSlide = pptx.addSlide();
      
      // Add the PDF page image as the full slide content
      // We center it and make it fit within the slide
      pptSlide.addImage({
        data: slide.imageUrl,
        x: '5%',
        y: '5%',
        w: '90%',
        h: '90%',
        sizing: { type: 'contain', align: 'center' }
      });

      // Add hidden title for outline purposes (optional, but good for accessibility/navigation)
      // We place it off-screen or very small if we want, but pptxgenjs doesn't support hidden nicely.
      // We'll just rely on the image. 
      // Actually, adding speaker notes is the key value here.
      pptSlide.addNotes(slide.speakerNotes);
    });

    pptx.writeFile({ fileName: `${presentationData.title.replace(/\s+/g, '_')}_Presentation.pptx` });
  };

  const resetApp = () => {
    setAppState(AppState.IDLE);
    setPresentationData(null);
    setErrorMsg('');
    setStatusMessage('');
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
              <span className="text-primary">Without Losing Context</span>
            </h1>
            <p className="text-lg text-slate-600 mb-10 max-w-2xl mx-auto leading-relaxed">
              Convert your PDF documents into presentations while preserving <strong>100% of the visual layout</strong>, images, and fonts. Our AI simply adds speaker notes and organization.
            </p>
            
            <FileUpload onFileSelect={handleFileSelect} isProcessing={false} />

            <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
              {[
                { icon: ImageIcon, title: "Visual Fidelity", desc: "Every slide looks exactly like the PDF page. No broken layouts." },
                { icon: Zap, title: "AI Powered Notes", desc: "Gemini analyzes each page to generate professional speaker notes." },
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
                className="flex items-center justify-center bg-secondary hover:bg-secondary/90 text-white font-medium px-6 py-3 rounded-lg shadow-lg shadow-secondary/25 transition-all transform hover:-translate-y-0.5 active:translate-y-0"
              >
                <Download className="w-5 h-5 mr-2" />
                Download Presentation (.pptx)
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