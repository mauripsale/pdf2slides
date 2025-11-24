import React from 'react';
import { Loader2, Sparkles } from 'lucide-react';

const ProcessingState: React.FC = () => {
  return (
    <div className="flex flex-col items-center justify-center py-20 animate-in fade-in duration-700">
      <div className="relative">
        <div className="absolute inset-0 bg-primary/20 rounded-full blur-xl animate-pulse"></div>
        <div className="relative bg-white p-6 rounded-full shadow-lg border border-slate-100">
           <Loader2 className="w-10 h-10 text-primary animate-spin" />
        </div>
        <div className="absolute -top-2 -right-2 bg-white p-2 rounded-full shadow-sm border border-slate-100 animate-bounce delay-700">
            <Sparkles className="w-5 h-5 text-yellow-500" />
        </div>
      </div>
      <h3 className="mt-8 text-xl font-semibold text-slate-800">Analyzing Document</h3>
      <p className="mt-2 text-slate-500 max-w-md text-center">
        Gemini is reading your PDF, extracting key insights, and structuring your presentation. This usually takes 10-20 seconds.
      </p>
      
      <div className="mt-8 w-64 h-1.5 bg-slate-100 rounded-full overflow-hidden">
        <div className="h-full bg-gradient-to-r from-primary to-indigo-600 w-1/3 animate-[shimmer_2s_infinite]"></div>
      </div>
    </div>
  );
};

export default ProcessingState;
