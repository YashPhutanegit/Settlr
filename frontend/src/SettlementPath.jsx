import React from 'react';
import { ArrowRight } from 'lucide-react';

export default function SettlementPath({ fromUser, amountStr, toUser, onSettle }) {
  return (
    <div className="flex flex-col p-4 md:p-5 border-[1px] border-navy dark:border-offwhite/30 bg-parchment/50 dark:bg-[#121822] hover:bg-white/50 dark:hover:bg-offwhite/10 transition-all duration-300 rounded-0 w-full mb-3 last:mb-0 hover:-translate-y-1 hover:shadow-lg group">
      
      {/* Transaction Details (Perfectly Centered) */}
      <div className="flex items-center justify-center w-full gap-2 md:gap-3 text-sm md:text-base mb-4 relative overflow-hidden px-4">
        
        <span className="font-heading font-medium tracking-wide text-navy dark:text-offwhite truncate text-right flex-1 transition-transform duration-300 group-hover:-translate-x-2">
          {fromUser}
        </span>
        
        <ArrowRight size={14} className="text-navy/60 dark:text-offwhite/60 shrink-0 transition-transform duration-300 group-hover:translate-x-4 opacity-50 group-hover:opacity-100" strokeWidth={2} />
        
        <span className="font-body tracking-wider text-gold dark:text-bronze font-bold bg-navy dark:bg-offwhite/10 px-3 py-1 border-[1px] border-navy dark:border-offwhite/30 shadow-[2px_2px_0px_rgba(10,25,47,0.1)] dark:shadow-[2px_2px_0px_rgba(0,0,0,0.5)] whitespace-nowrap shrink-0 transition-all duration-300 group-hover:scale-110 group-hover:bg-gold group-hover:text-navy dark:group-hover:bg-bronze z-10">
            {amountStr}
        </span>
        
        <ArrowRight size={14} className="text-navy/60 dark:text-offwhite/60 shrink-0" strokeWidth={2} />
        
        <span className="font-heading font-medium tracking-wide text-navy dark:text-offwhite truncate text-left flex-1 transition-transform duration-300 group-hover:translate-x-2">
          {toUser}
        </span>
        
      </div>

      {/* Settle Button (Full Width Clean Alignment) */}
      {onSettle && (
        <button 
          onClick={onSettle}
          className="w-full px-4 py-2 mt-1 bg-navy dark:bg-offwhite text-parchment dark:text-obsidian text-[10px] md:text-xs font-mono uppercase tracking-widest border-[1px] border-navy dark:border-offwhite rounded-0 hover:bg-gold dark:hover:bg-bronze transition-all duration-300 outline-none block text-center active:scale-[0.98]"
        >
          Settle Transaction
        </button>
      )}
      
    </div>
  );
}
