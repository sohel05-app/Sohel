
import React, { useState, useCallback } from 'react';
import { AspectRatio, ProcessedImage, ImageAnalysis } from './types';
import { analyzeImage, reframImage } from './services/geminiService';

const RATIOS: { label: string; value: AspectRatio; icon: string }[] = [
  { label: 'Square', value: '1:1', icon: 'fa-stop' },
  { label: 'Landscape', value: '16:9', icon: 'fa-rectangle-list' },
  { label: 'Portrait', value: '9:16', icon: 'fa-mobile-screen' },
  { label: 'Standard', value: '4:3', icon: 'fa-tablet-screen-button' },
  { label: 'Professional', value: '3:4', icon: 'fa-image' },
];

export default function App() {
  const [sourceImage, setSourceImage] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<ImageAnalysis | null>(null);
  const [results, setResults] = useState<ProcessedImage[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [loadingText, setLoadingText] = useState("");

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64 = event.target?.result as string;
      const cleanBase64 = base64.split(',')[1];
      setSourceImage(base64);
      setResults([]);
      setAnalysis(null);
      
      try {
        setIsProcessing(true);
        setLoadingText("Analyzing subject and focal points...");
        const result = await analyzeImage(cleanBase64);
        setAnalysis(result);
        setLoadingText("Ready to generate variants.");
      } catch (err) {
        console.error(err);
        alert("Failed to analyze image. Please try another one.");
      } finally {
        setIsProcessing(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const generateVariants = async () => {
    if (!sourceImage || !analysis) return;
    const cleanBase64 = sourceImage.split(',')[1];
    
    setIsProcessing(true);
    setResults([]);
    
    try {
      for (const ratioInfo of RATIOS) {
        setLoadingText(`Generating ${ratioInfo.label} (${ratioInfo.value}) variant...`);
        const processedUrl = await reframImage(cleanBase64, ratioInfo.value, analysis);
        setResults(prev => [...prev, {
          id: Math.random().toString(36).substr(2, 9),
          url: processedUrl,
          ratio: ratioInfo.value,
          label: ratioInfo.label
        }]);
      }
      setLoadingText("All variants generated successfully!");
    } catch (err) {
      console.error(err);
      alert("Error generating image variants.");
    } finally {
      setIsProcessing(false);
    }
  };

  const downloadImage = (url: string, label: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = `aspectai-${label.toLowerCase()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <i className="fas fa-expand text-xl"></i>
            </div>
            <h1 className="text-xl font-bold tracking-tight">AspectAI</h1>
          </div>
          <div className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400">
            <span className="hover:text-indigo-400 cursor-pointer transition-colors">How it works</span>
            <span className="hover:text-indigo-400 cursor-pointer transition-colors">API Docs</span>
            <span className="px-4 py-1.5 bg-slate-800 rounded-full border border-slate-700">Pro Version</span>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-8 md:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Controls Panel */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800 shadow-xl">
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <i className="fas fa-upload text-indigo-400"></i>
                Source Image
              </h2>
              
              {!sourceImage ? (
                <label className="border-2 border-dashed border-slate-700 rounded-xl p-10 flex flex-col items-center justify-center cursor-pointer hover:border-indigo-500 hover:bg-slate-800/50 transition-all group">
                  <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} />
                  <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <i className="fas fa-cloud-arrow-up text-2xl text-slate-400 group-hover:text-indigo-400"></i>
                  </div>
                  <p className="text-sm font-medium">Click to upload image</p>
                  <p className="text-xs text-slate-500 mt-2">JPG, PNG, WEBP (Max 5MB)</p>
                </label>
              ) : (
                <div className="space-y-4">
                  <div className="relative group">
                    <img src={sourceImage} alt="Source" className="w-full h-auto rounded-xl border border-slate-700 shadow-lg" />
                    <button 
                      onClick={() => setSourceImage(null)}
                      className="absolute top-2 right-2 w-8 h-8 bg-black/50 backdrop-blur-md rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500"
                    >
                      <i className="fas fa-times text-sm"></i>
                    </button>
                  </div>
                  
                  {analysis && (
                    <div className="p-4 bg-slate-800/50 rounded-xl border border-slate-700">
                      <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">AI Analysis</h3>
                      <p className="text-sm text-indigo-300 font-medium mb-1">Subject: {analysis.subject}</p>
                      <p className="text-xs text-slate-400 leading-relaxed italic">"{analysis.description}"</p>
                    </div>
                  )}

                  <button 
                    disabled={isProcessing || !analysis}
                    onClick={generateVariants}
                    className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-600 rounded-xl font-bold transition-all shadow-lg shadow-indigo-600/20 flex items-center justify-center gap-2"
                  >
                    {isProcessing ? (
                      <i className="fas fa-circle-notch fa-spin"></i>
                    ) : (
                      <i className="fas fa-wand-magic-sparkles"></i>
                    )}
                    Generate All Ratios
                  </button>
                </div>
              )}
            </div>

            <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800 shadow-xl">
              <h2 className="text-lg font-semibold mb-4">Target Ratios</h2>
              <div className="grid grid-cols-1 gap-2">
                {RATIOS.map((r) => (
                  <div key={r.value} className="flex items-center justify-between p-3 rounded-lg bg-slate-800/40 border border-slate-700/50">
                    <div className="flex items-center gap-3">
                      <i className={`fas ${r.icon} text-slate-400 w-5`}></i>
                      <span className="text-sm font-medium">{r.label}</span>
                    </div>
                    <span className="text-xs font-mono text-slate-500">{r.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Results Display */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800 shadow-xl min-h-[400px] flex flex-col">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-lg font-semibold">Processed Variants</h2>
                {results.length > 0 && (
                  <span className="px-3 py-1 bg-emerald-500/10 text-emerald-400 text-xs font-bold rounded-full border border-emerald-500/20">
                    {results.length} Variants Ready
                  </span>
                )}
              </div>

              {!sourceImage ? (
                <div className="flex-1 flex flex-col items-center justify-center text-slate-500">
                  <i className="fas fa-image text-4xl mb-4 opacity-20"></i>
                  <p>Upload an image to start processing</p>
                </div>
              ) : isProcessing && results.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-slate-400 text-center px-12">
                  <div className="w-16 h-16 border-4 border-indigo-600/30 border-t-indigo-500 rounded-full animate-spin mb-6"></div>
                  <h3 className="text-xl font-medium mb-2">{loadingText}</h3>
                  <p className="text-sm opacity-60">Using Gemini Flash outpainting to synthesize background details...</p>
                </div>
              ) : results.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {results.map((img) => (
                    <div key={img.id} className="group relative bg-slate-800 rounded-xl overflow-hidden border border-slate-700 flex flex-col shadow-lg">
                      <div className="flex items-center justify-between p-3 bg-slate-900/50 border-b border-slate-700">
                        <span className="text-xs font-bold uppercase tracking-widest text-indigo-400">{img.label}</span>
                        <span className="text-[10px] font-mono text-slate-500 bg-slate-800 px-2 py-0.5 rounded">{img.ratio}</span>
                      </div>
                      <div className="flex-1 relative overflow-hidden bg-slate-950 flex items-center justify-center">
                         <img 
                          src={img.url} 
                          alt={img.label} 
                          className="w-full h-full object-contain hover:scale-105 transition-transform duration-700"
                        />
                      </div>
                      <div className="p-3 flex gap-2">
                        <button 
                          onClick={() => downloadImage(img.url, img.label)}
                          className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-2"
                        >
                          <i className="fas fa-download"></i> Download
                        </button>
                        <button className="w-10 h-10 bg-slate-700 hover:bg-slate-600 rounded-lg flex items-center justify-center transition-colors">
                          <i className="fas fa-share-nodes"></i>
                        </button>
                      </div>
                    </div>
                  ))}
                  {isProcessing && (
                    <div className="flex flex-col items-center justify-center bg-slate-800/50 rounded-xl border border-dashed border-slate-700 aspect-video md:aspect-auto">
                      <i className="fas fa-circle-notch fa-spin text-indigo-400 text-2xl mb-4"></i>
                      <p className="text-xs font-medium text-slate-400">{loadingText}</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-slate-500 py-20 text-center">
                  <div className="w-20 h-20 bg-slate-800 rounded-full flex items-center justify-center mb-4">
                    <i className="fas fa-magic text-2xl opacity-40"></i>
                  </div>
                  <h3 className="text-lg font-medium text-slate-300">Ready to refactor</h3>
                  <p className="max-w-xs text-sm mt-1">Hit 'Generate All Ratios' to create professional versions of your photo.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-12 bg-slate-900 border-t border-slate-800 py-12 px-4">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-indigo-600/20 rounded flex items-center justify-center">
               <i className="fas fa-expand text-indigo-400"></i>
            </div>
            <span className="font-bold">AspectAI</span>
          </div>
          <div className="flex gap-8 text-sm text-slate-500">
            <a href="#" className="hover:text-slate-300">Privacy Policy</a>
            <a href="#" className="hover:text-slate-300">Terms of Service</a>
            <a href="#" className="hover:text-slate-300">Contact Support</a>
          </div>
          <div className="text-xs text-slate-600">
            &copy; 2024 AspectAI. Powered by Gemini Pro Vision & Imagen.
          </div>
        </div>
      </footer>
    </div>
  );
}
