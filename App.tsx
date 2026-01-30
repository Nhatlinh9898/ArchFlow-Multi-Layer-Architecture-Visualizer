
import React, { useState, useRef, useEffect } from 'react';
import { ArchitectureData, ArchNode, ArchitectureHistory, AuditIssue } from './types';
// Removed non-existent export getAIInsight from the service
import { generateArchitecture, auditArchitecture, generateTechSpec } from './services/geminiService';
import FlowCanvas, { FlowCanvasHandle } from './components/FlowCanvas';

const App: React.FC = () => {
  const [prompt, setPrompt] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [currentData, setCurrentData] = useState<ArchitectureData | null>(null);
  const [selectedNode, setSelectedNode] = useState<ArchNode | null>(null);
  const [history, setHistory] = useState<ArchitectureHistory[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<'design' | 'audit' | 'docs'>('design');
  const [auditResults, setAuditResults] = useState<AuditIssue[]>([]);
  const [techSpec, setTechSpec] = useState<string>('');
  
  const canvasRef = useRef<FlowCanvasHandle>(null);

  const handleGenerate = async (refine: boolean = false, transformTask?: string) => {
    if (!prompt.trim() && !transformTask) return;
    setLoading(true);
    try {
      const data = await generateArchitecture(prompt, refine ? (currentData || undefined) : undefined, transformTask);
      setCurrentData(data);
      setHistory(prev => [{ id: Date.now().toString(), timestamp: Date.now(), prompt: prompt || transformTask || "Refinement", data: data }, ...prev]);
      setAuditResults([]);
      setTechSpec('');
    } catch (error) {
      alert("AI failed to output architectural data. Please refine your prompt.");
    } finally {
      setLoading(false);
    }
  };

  const runAudit = async () => {
    if (!currentData) return;
    setLoading(true);
    setActiveTab('audit');
    try {
      const issues = await auditArchitecture(currentData);
      setAuditResults(issues);
    } catch (err) {
      alert("Audit failed.");
    } finally {
      setLoading(false);
    }
  };

  const createDocs = async () => {
    if (!currentData) return;
    setLoading(true);
    setActiveTab('docs');
    try {
      const docs = await generateTechSpec(currentData);
      setTechSpec(docs);
    } catch (err) {
      alert("Documentation generation failed.");
    } finally {
      setLoading(false);
    }
  };

  const updateNodeManually = (updatedNode: ArchNode) => {
    if (!currentData) return;
    const newNodes = currentData.nodes.map(n => n.id === updatedNode.id ? updatedNode : n);
    setCurrentData({ ...currentData, nodes: newNodes });
    setSelectedNode(updatedNode);
  };

  return (
    <div className="flex h-screen w-full bg-[#020617] text-slate-100 overflow-hidden font-sans">
      {/* Primary Control Sidebar */}
      <aside className={`${sidebarOpen ? 'w-[420px]' : 'w-0'} transition-all duration-500 border-r border-slate-800 bg-[#0b1120] flex flex-col relative z-20 shadow-2xl overflow-hidden`}>
        <div className="p-8 flex flex-col h-full overflow-y-auto custom-scrollbar">
          <div className="flex items-center justify-between mb-8">
            <h1 className="text-3xl font-black bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent flex items-center gap-3">
              <i className="fa-solid fa-layer-group text-cyan-500"></i>
              ArchFlow
            </h1>
            <div className="flex items-center gap-2">
               <button onClick={runAudit} className="p-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-400 transition-colors" title="AI Audit">
                 <i className="fa-solid fa-shield-halved"></i>
               </button>
               <button onClick={createDocs} className="p-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-400 transition-colors" title="Generate Docs">
                 <i className="fa-solid fa-file-lines"></i>
               </button>
            </div>
          </div>
          
          <div className="mb-8 space-y-4">
            <textarea
              className="w-full h-32 bg-slate-900/50 border border-slate-800 rounded-2xl p-4 text-sm focus:ring-2 focus:ring-cyan-500 focus:outline-none resize-none placeholder:text-slate-600 shadow-inner"
              placeholder="Describe your system architecture..."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
            />
            
            <button
              onClick={() => handleGenerate(false)}
              disabled={loading}
              className="w-full py-4 rounded-2xl font-black bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-800 transition-all flex items-center justify-center gap-3 shadow-lg shadow-cyan-900/20 active:scale-[0.98]"
            >
              {loading ? <i className="fa-solid fa-circle-notch animate-spin"></i> : <i className="fa-solid fa-plus-circle"></i>}
              Architect System
            </button>
          </div>

          {currentData && (
            <div className="mb-8 p-4 bg-slate-900/30 border border-slate-800 rounded-2xl">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-4 block">Quick Transformations</label>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => handleGenerate(true, "Convert to fully Serverless architecture")} className="py-2.5 bg-slate-800 hover:bg-slate-700 rounded-xl text-[10px] font-bold border border-slate-700 transition-all">
                  <i className="fa-solid fa-bolt mr-2 text-amber-400"></i> Serverless
                </button>
                <button onClick={() => handleGenerate(true, "Refactor to Event-Driven / Pub-Sub pattern")} className="py-2.5 bg-slate-800 hover:bg-slate-700 rounded-xl text-[10px] font-bold border border-slate-700 transition-all">
                  <i className="fa-solid fa-envelope-open mr-2 text-cyan-400"></i> Event-Driven
                </button>
                <button onClick={() => handleGenerate(true, "Add multi-region replication and HA clusters")} className="py-2.5 bg-slate-800 hover:bg-slate-700 rounded-xl text-[10px] font-bold border border-slate-700 transition-all">
                  <i className="fa-solid fa-earth-americas mr-2 text-emerald-400"></i> Multi-Region
                </button>
                <button onClick={() => handleGenerate(true, "Optimize for extreme low-latency caching and edge delivery")} className="py-2.5 bg-slate-800 hover:bg-slate-700 rounded-xl text-[10px] font-bold border border-slate-700 transition-all">
                  <i className="fa-solid fa-gauge-high mr-2 text-pink-400"></i> Performance
                </button>
              </div>
            </div>
          )}

          <div className="flex-1">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-4 block">Design History</label>
            <div className="space-y-3">
              {history.map((item) => (
                <button key={item.id} onClick={() => { setCurrentData(item.data); setActiveTab('design'); }} className="w-full text-left p-4 rounded-2xl bg-slate-900/40 hover:bg-slate-900 border border-slate-800/50 hover:border-cyan-500/50 transition-all group">
                  <p className="text-xs font-bold text-slate-300 line-clamp-1 mb-1 group-hover:text-white">{item.prompt || item.data.title}</p>
                  <span className="text-[9px] text-slate-600 font-bold uppercase">{new Date(item.timestamp).toLocaleTimeString()} • {item.data.nodes.length} Components</span>
                </button>
              ))}
            </div>
          </div>
        </div>
        
        <button onClick={() => setSidebarOpen(!sidebarOpen)} className="absolute -right-3 top-1/2 -translate-y-1/2 bg-cyan-600 w-6 h-12 rounded-full flex items-center justify-center hover:bg-cyan-500 z-50 transition-colors shadow-xl">
          <i className={`fa-solid fa-chevron-${sidebarOpen ? 'left' : 'right'} text-[10px]`}></i>
        </button>
      </aside>

      {/* Main Viewport */}
      <main className="flex-1 flex flex-col min-w-0 bg-[#020617] relative">
        <header className="h-20 border-b border-slate-800/50 bg-[#020617]/80 backdrop-blur-xl flex items-center justify-between px-10 relative z-10">
          <div className="flex items-center gap-10">
            <div>
              <h2 className="font-black text-2xl tracking-tight text-white">{currentData?.title || 'System Architect'}</h2>
              <p className="text-[9px] text-cyan-500 font-black uppercase tracking-[0.3em]">Neural Drafting Engine</p>
            </div>
            {currentData?.radar && (
              <div className="flex items-center gap-6 border-l border-slate-800 pl-10">
                {Object.entries(currentData.radar).map(([key, val]) => (
                  <div key={key} className="text-center">
                    <p className="text-[8px] font-black text-slate-500 uppercase mb-1">{key}</p>
                    <div className="h-1.5 w-12 bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-cyan-500" style={{ width: `${(val / 10) * 100}%` }}></div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          
          <div className="flex items-center gap-3">
             <div className="flex bg-slate-900 rounded-xl p-1 border border-slate-800 mr-4">
                <button onClick={() => setActiveTab('design')} className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'design' ? 'bg-cyan-600 text-white' : 'text-slate-500 hover:text-slate-300'}`}>Visual</button>
                <button onClick={runAudit} className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'audit' ? 'bg-rose-600 text-white' : 'text-slate-500 hover:text-slate-300'}`}>Audit</button>
                <button onClick={createDocs} className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'docs' ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:text-slate-300'}`}>Spec</button>
             </div>
             <button onClick={() => canvasRef.current?.exportImage()} className="p-3 bg-slate-900 border border-slate-800 rounded-xl hover:bg-slate-800 transition-colors text-slate-400" title="Export Design"><i className="fa-solid fa-camera"></i></button>
          </div>
        </header>

        <div className="flex-1 relative overflow-hidden">
          {activeTab === 'design' && (
            <>
              {currentData ? (
                <FlowCanvas ref={canvasRef} data={currentData} onNodeClick={(node) => setSelectedNode(node)} />
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-700 pointer-events-none">
                  <div className="w-24 h-24 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-4xl mb-4 animate-pulse"><i className="fa-solid fa-brain"></i></div>
                  <h3 className="text-xl font-black text-slate-500 tracking-widest uppercase">Input Command to Start</h3>
                </div>
              )}
            </>
          )}

          {activeTab === 'audit' && (
            <div className="absolute inset-0 p-12 overflow-y-auto custom-scrollbar bg-slate-950/50">
              <div className="max-w-4xl mx-auto space-y-8">
                <div className="flex items-center justify-between border-b border-slate-800 pb-6">
                  <h2 className="text-3xl font-black text-white">Security & Reliability Audit</h2>
                  <span className="px-4 py-1.5 bg-rose-500/10 border border-rose-500/30 text-rose-500 rounded-full text-[10px] font-black uppercase tracking-widest">AI Generated</span>
                </div>
                {auditResults.length > 0 ? (
                  <div className="grid gap-6">
                    {auditResults.map((issue, idx) => (
                      <div key={idx} className="p-8 bg-slate-900/50 border border-slate-800 rounded-3xl group hover:border-rose-500/30 transition-all">
                        <div className="flex items-start gap-6">
                          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${issue.severity === 'high' ? 'bg-rose-500/20 text-rose-500' : issue.severity === 'medium' ? 'bg-amber-500/20 text-amber-500' : 'bg-cyan-500/20 text-cyan-500'}`}>
                            <i className="fa-solid fa-triangle-exclamation"></i>
                          </div>
                          <div>
                            <h4 className="text-xl font-black text-white mb-2">{issue.title}</h4>
                            <p className="text-slate-400 mb-6 leading-relaxed italic">"{issue.description}"</p>
                            <div className="p-5 bg-black/40 rounded-2xl border border-slate-800">
                              <span className="text-[10px] font-black text-emerald-500 uppercase tracking-widest block mb-2">Recommendation</span>
                              <p className="text-sm text-slate-300">{issue.recommendation}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-20 text-slate-600">
                    <i className="fa-solid fa-shield-check text-6xl mb-6 block opacity-20"></i>
                    <p className="text-lg font-bold">No audit data yet. Run audit to analyze your design.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'docs' && (
            <div className="absolute inset-0 p-12 overflow-y-auto custom-scrollbar">
              <div className="max-w-3xl mx-auto p-12 bg-white/5 border border-slate-800 rounded-[40px] shadow-2xl">
                 {techSpec ? (
                   <div className="prose prose-invert prose-cyan max-w-none">
                     <pre className="whitespace-pre-wrap text-slate-300 font-sans leading-relaxed text-sm">{techSpec}</pre>
                   </div>
                 ) : (
                   <div className="text-center py-20 text-slate-600">
                     <i className="fa-solid fa-file-signature text-6xl mb-6 block opacity-20"></i>
                     <p className="text-lg font-bold">Drafting documentation...</p>
                   </div>
                 )}
              </div>
            </div>
          )}

          {/* Precision Node Editor Overlay */}
          {selectedNode && activeTab === 'design' && (
            <div className="absolute right-8 top-8 w-80 bg-[#0b1120]/95 backdrop-blur-3xl border border-slate-700 rounded-[32px] shadow-[0_32px_80px_-16px_rgba(0,0,0,0.9)] overflow-hidden animate-in slide-in-from-right duration-500 z-30">
              <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-cyan-500/5">
                <span className="text-[10px] font-black uppercase tracking-widest text-cyan-500">Manual Override</span>
                <button onClick={() => setSelectedNode(null)} className="text-slate-500 hover:text-white transition-colors"><i className="fa-solid fa-xmark"></i></button>
              </div>
              
              <div className="p-8 space-y-6">
                <div>
                  <label className="text-[9px] uppercase font-black text-slate-600 block mb-2 tracking-[0.2em]">Label</label>
                  <input 
                    type="text" 
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-sm font-bold text-white focus:ring-1 focus:ring-cyan-500 focus:outline-none"
                    value={selectedNode.label}
                    onChange={(e) => updateNodeManually({ ...selectedNode, label: e.target.value })}
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[9px] uppercase font-black text-slate-600 block mb-2 tracking-[0.2em]">Layer</label>
                    <p className="text-[10px] font-bold text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 px-3 py-2 rounded-lg text-center">{selectedNode.layer}</p>
                  </div>
                  <div>
                    <label className="text-[9px] uppercase font-black text-slate-600 block mb-2 tracking-[0.2em]">Type</label>
                    <p className="text-[10px] font-bold text-slate-300 bg-slate-800 px-3 py-2 rounded-lg text-center capitalize">{selectedNode.type}</p>
                  </div>
                </div>

                <div>
                  <label className="text-[9px] uppercase font-black text-slate-600 block mb-2 tracking-[0.2em]">Description</label>
                  <textarea 
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-xs text-slate-400 h-24 resize-none focus:outline-none focus:ring-1 focus:ring-cyan-500"
                    value={selectedNode.description}
                    onChange={(e) => updateNodeManually({ ...selectedNode, description: e.target.value })}
                  />
                </div>

                <div className="pt-4 border-t border-slate-800 flex flex-col gap-3">
                  <button className="w-full py-3 bg-cyan-600 hover:bg-cyan-500 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-lg shadow-cyan-900/20 active:scale-[0.98]">Save Spec</button>
                  <button className="w-full py-3 bg-slate-800 hover:bg-slate-700 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all">Duplicate Node</button>
                </div>
              </div>
            </div>
          )}
        </div>

        <footer className="h-12 border-t border-slate-800/50 bg-[#020617] px-8 flex items-center justify-between text-[9px] text-slate-600 uppercase tracking-[0.2em] font-black">
          <div className="flex items-center gap-8">
            <span className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]"></div>
              Engine: Online
            </span>
            <span>Refined: {currentData?.nodes.length || 0} Nodes</span>
          </div>
          <div className="flex gap-6">
            <span className="text-slate-800 cursor-default select-none">v2.1 Build Core</span>
            <a href="#" className="hover:text-cyan-500 transition-colors">Privacy</a>
            <a href="#" className="hover:text-cyan-500 transition-colors">Support</a>
          </div>
        </footer>
      </main>
    </div>
  );
};

export default App;
