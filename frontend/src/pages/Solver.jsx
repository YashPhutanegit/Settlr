import React from 'react';
import SettlrSolver from '../components/SettlrSolver';

export default function Solver() {
    return (
        <div className="space-y-8 animate-in fade-in duration-300 h-full flex flex-col">
            <div className="border-b-[1px] border-navy dark:border-offwhite/20 pb-4">
                <h1 className="font-heading text-2xl md:text-3xl text-navy dark:text-offwhite tracking-widest uppercase flex items-center gap-3">
                    <span className="bg-navy dark:bg-offwhite text-parchment dark:text-obsidian px-3 py-1 shadow-[4px_4px_0_rgba(197,160,89,1)]">S</span>
                    ettlr Solver
                </h1>
                <p className="font-mono text-sm opacity-70 text-navy dark:text-offwhite mt-4 tracking-wider">Graphical DBMS Transaction Visualization</p>
            </div>
            
            <div className="flex-1">
                <SettlrSolver />
            </div>
        </div>
    );
}
