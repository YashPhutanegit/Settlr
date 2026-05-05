import React, { useState } from 'react';
import { Play, CheckCircle, RefreshCw } from 'lucide-react';

export default function SimulationController({ state, onTrigger, onResolve, onReset }) {
    // Dynamic Form States
    const [tx1, setTx1] = useState(500); // 1 pays 2
    const [tx2, setTx2] = useState(500); // 2 pays 3
    const [tx3, setTx3] = useState(500); // 3 pays 4
    const [tx4, setTx4] = useState(400); // 4 pays 1

    const handleInject = () => {
        onTrigger([
            { source: 1, target: 2, amount: tx1 },
            { source: 2, target: 3, amount: tx2 },
            { source: 3, target: 4, amount: tx3 },
            { source: 4, target: 1, amount: tx4 }
        ]);
    };

    return (
        <div className="space-y-4 md:space-y-6 h-full flex flex-col justify-between pb-4">
            <div>
                <h2 className="font-heading text-lg md:text-xl uppercase tracking-widest text-navy dark:text-offwhite">Variables Engine</h2>
                <p className="font-mono text-[10px] opacity-70 text-navy dark:text-offwhite mt-1">
                    Dynamic DBMS Transaction Payload mapping.
                </p>
                
                <div className="space-y-3 pt-6">
                    <div className="flex items-center justify-between font-mono text-[10px] md:text-xs">
                        <span className="text-navy dark:text-offwhite opacity-80">1. Aditya pays Swarali</span>
                        <div className="flex items-center gap-1 border-b-[1px] border-navy dark:border-offwhite/30 text-gold dark:text-bronze">
                            <span>₹</span>
                            <input type="number" value={tx1} onChange={(e) => setTx1(Number(e.target.value))} className="w-12 bg-transparent text-right focus:outline-none" />
                        </div>
                    </div>
                    <div className="flex items-center justify-between font-mono text-[10px] md:text-xs">
                        <span className="text-navy dark:text-offwhite opacity-80">2. Swarali pays Omkar</span>
                        <div className="flex items-center gap-1 border-b-[1px] border-navy dark:border-offwhite/30 text-gold dark:text-bronze">
                            <span>₹</span>
                            <input type="number" value={tx2} onChange={(e) => setTx2(Number(e.target.value))} className="w-12 bg-transparent text-right focus:outline-none" />
                        </div>
                    </div>
                    <div className="flex items-center justify-between font-mono text-[10px] md:text-xs">
                        <span className="text-navy dark:text-offwhite opacity-80">3. Omkar pays Tanvi</span>
                        <div className="flex items-center gap-1 border-b-[1px] border-navy dark:border-offwhite/30 text-gold dark:text-bronze">
                            <span>₹</span>
                            <input type="number" value={tx3} onChange={(e) => setTx3(Number(e.target.value))} className="w-12 bg-transparent text-right focus:outline-none" />
                        </div>
                    </div>
                    <div className="flex items-center justify-between font-mono text-[10px] md:text-xs">
                        <span className="text-navy dark:text-offwhite opacity-80">4. Tanvi pays Aditya</span>
                        <div className="flex items-center gap-1 border-b-[1px] border-navy dark:border-offwhite/30 text-gold dark:text-bronze">
                            <span>₹</span>
                            <input type="number" value={tx4} onChange={(e) => setTx4(Number(e.target.value))} className="w-12 bg-transparent text-right focus:outline-none" />
                        </div>
                    </div>
                </div>
            </div>

            <div className="space-y-3 pt-6">
                <button 
                    onClick={handleInject}
                    className="w-full bg-navy dark:bg-offwhite text-parchment dark:text-obsidian py-2 px-3 md:py-3 md:px-4 uppercase tracking-widest text-[10px] md:text-xs font-mono flex items-center justify-between hover:-translate-y-1 hover:shadow-lg transition-all duration-300 group"
                >
                    <span>1. Inject Variables</span>
                    <Play size={14} className="group-hover:scale-110 transition-transform" />
                </button>

                <button 
                    onClick={onResolve}
                    disabled={state !== 'KNOT'}
                    className="w-full border-[1px] border-gold dark:border-bronze text-gold dark:text-bronze py-2 px-3 md:py-3 md:px-4 uppercase tracking-widest text-[10px] md:text-xs font-mono flex items-center justify-between hover:-translate-y-1 hover:shadow-lg transition-all duration-300 disabled:opacity-30 disabled:hover:translate-y-0 disabled:hover:shadow-none group"
                >
                    <span>2. Optimizer Path</span>
                    <CheckCircle size={14} className="group-hover:scale-110 transition-transform" />
                </button>

                <button 
                    onClick={onReset}
                    className="w-full border-[1px] border-red-500/40 text-red-500/80 hover:text-red-500 hover:border-red-500 py-2 px-3 md:py-3 md:px-4 uppercase tracking-widest text-[10px] md:text-xs font-mono flex items-center justify-between hover:bg-red-500/10 transition-all duration-300 group mt-4"
                >
                    <span>Reset Canvas</span>
                    <RefreshCw size={14} className="group-hover:-rotate-180 transition-transform duration-500" />
                </button>
            </div>

            <div className="pt-2">
                <p className={`font-heading text-lg md:text-xl font-bold tracking-widest uppercase ${state === 'RESOLVED' ? 'text-green-600 dark:text-green-400' : 'text-gold dark:text-bronze'}`}>{state}</p>
                {state === 'RESOLVED' && (
                    <div className="mt-2 border-l-[2px] border-green-600 dark:border-green-400 pl-3">
                        <p className="font-mono text-[10px] md:text-xs text-green-600 dark:text-green-400 opacity-90 leading-relaxed">
                            Dynamic Flow Preserved! Redundancies successfully collapsed algorithmically.
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
