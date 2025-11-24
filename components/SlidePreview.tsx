import React from 'react';
import { Slide } from '../types';
import { MessageSquare, ImageIcon } from 'lucide-react';

interface SlidePreviewProps {
  slide: Slide;
  index: number;
  total: number;
}

const SlidePreview: React.FC<SlidePreviewProps> = ({ slide, index, total }) => {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-full transition-transform hover:shadow-md">
      {/* Slide Header (Top Bar) */}
      <div className="bg-slate-50 border-b border-slate-100 p-3 flex justify-between items-center text-xs font-medium text-slate-500 uppercase tracking-wider">
        <span className="truncate max-w-[200px] font-bold text-slate-700">{index + 1}. {slide.title}</span>
        <div className="flex items-center space-x-2">
           <ImageIcon className="w-3 h-3 text-slate-400" />
           <span>Image Slide</span>
        </div>
      </div>

      {/* Slide Visual Representation - Full Image */}
      <div className="relative bg-slate-100 aspect-video w-full overflow-hidden border-b border-slate-100 group">
         <img 
           src={slide.imageUrl} 
           alt={`Slide ${index + 1}`} 
           className="w-full h-full object-contain"
         />
         {/* Hover Overlay */}
         <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors flex items-center justify-center pointer-events-none"></div>
      </div>

      {/* Speaker Notes Section */}
      <div className="bg-yellow-50/50 p-4 text-sm text-slate-700 flex-grow">
        <div className="flex items-center mb-2 text-yellow-700 font-medium text-xs uppercase tracking-wide">
          <MessageSquare className="w-3 h-3 mr-2" />
          Speaker Notes
        </div>
        <p className="italic text-slate-600 leading-relaxed text-sm line-clamp-6">
          {slide.speakerNotes || "No notes generated."}
        </p>
      </div>
    </div>
  );
};

export default SlidePreview;