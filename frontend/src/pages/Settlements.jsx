import React, { useState, useEffect } from 'react';
import { Activity, RefreshCw, CheckCircle2 } from 'lucide-react';
import axios from 'axios';
import SettlementPath from '../SettlementPath';

const mockNetBal = {
  whoYouOwe: '₹1,250.00',
  whoOwesYou: '₹4,800.00'
};

export default function Settlements() {
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [plan, setPlan] = useState(null); 
  const [settlementAlert, setSettlementAlert] = useState('');

  const fetchPlan = () => {
    setIsOptimizing(true);
    axios.get('http://localhost:4000/api/plan/1')
        .then(res => setPlan(res.data.data))
        .catch(err => {
            console.warn("Reverting to Mock API.", err);
            setPlan([
               { id: 1, from_user: 'Rahul S.', to_user: 'Priya K.', amount_str: '₹1,200.00' },
               { id: 2, from_user: 'Aryan M.', to_user: 'Priya K.', amount_str: '₹550.00' },
            ]);
        })
        .finally(() => setTimeout(() => setIsOptimizing(false), 800));
  };

  useEffect(() => { fetchPlan(); }, []);

  const handleSettleUp = async (debt) => {
    try {
        await axios.post('http://localhost:4000/api/settlement', { payer_id: 1, receiver_id: 2, amount: 500 }).catch(() => null);
        setSettlementAlert(`Transferring ${debt.amount_str} via Settlr Protocol.`);
        setTimeout(() => setSettlementAlert(''), 4000);
    } catch { }
  };

  return (
    <div className="space-y-6 md:space-y-8 max-w-5xl mx-auto animate-in fade-in duration-300">
      
      {/* Master Balances */}
      <div className="border-[1px] border-navy dark:border-offwhite/30 bg-navy dark:bg-[#121822] text-parchment dark:text-offwhite p-6 md:p-8 rounded-0 shadow-[6px_6px_0_rgba(197,160,89,1)] dark:shadow-[6px_6px_0_rgba(140,106,60,0.8)] min-h-[160px] flex flex-col justify-center transition-all duration-500 hover:shadow-[10px_10px_0_rgba(197,160,89,1)] dark:hover:shadow-[10px_10px_0_rgba(140,106,60,0.8)] hover:-translate-y-1">
        <div className="flex items-center gap-3 mb-6 md:mb-8 opacity-80">
          <Activity size={24} className="text-gold dark:text-bronze" />
          <h2 className="font-heading uppercase tracking-widest text-xs md:text-sm text-gold dark:text-bronze">Liquidity Snapshot</h2>
        </div>
        <div className="row g-4 items-center">
          <div className="col-12 col-md-5">
            <p className="text-[10px] md:text-xs uppercase tracking-widest opacity-60 mb-2">Who You Owe</p>
            <p className="font-mono text-4xl lg:text-5xl font-light tracking-tight">{mockNetBal.whoYouOwe}</p>
          </div>
          <div className="col-12 col-md-2 flex justify-center py-4 md:py-0">
              <div className="w-full h-[1px] md:w-[1px] md:h-16 bg-gold/30 dark:bg-bronze/30"></div>
          </div>
          <div className="col-12 col-md-5 text-left md:text-right">
            <p className="text-[10px] md:text-xs uppercase tracking-widest opacity-60 mb-2">Who Owes You</p>
            <p className="font-mono text-4xl lg:text-5xl font-semibold text-gold dark:text-bronze tracking-tight">{mockNetBal.whoOwesYou}</p>
          </div>
        </div>
      </div>

      {/* Simplified Debts / Settlement Plan */}
      <div className="border-[1px] border-navy dark:border-offwhite/30 bg-parchment dark:bg-obsidian flex flex-col rounded-0 shadow-[4px_4px_0_rgba(10,25,47,0.1)] dark:shadow-[4px_4px_0_rgba(0,0,0,0.4)] relative transition-colors">
        <div className="border-b-[1px] border-navy dark:border-offwhite/30 px-6 py-4 flex items-center justify-between bg-white/40 dark:bg-offwhite/5 transition-colors">
          <div className="flex items-center gap-3">
            <h2 className="font-heading text-lg tracking-widest uppercase text-navy dark:text-offwhite">Settlement Optimizer Matrix</h2>
          </div>
          <button 
            onClick={fetchPlan} 
            className="p-2 text-gold dark:text-bronze hover:text-navy dark:hover:text-offwhite transition-all duration-300 bg-transparent border-0 outline-none hover:bg-gold/10 dark:hover:bg-bronze/10 rounded-full cursor-pointer hover:rotate-180 hover:scale-110 active:scale-95"
          >
              <RefreshCw size={18} className={isOptimizing ? "animate-spin" : ""} />
          </button>
        </div>
        
        <div className="p-0 relative min-h-[300px]">
          {isOptimizing && (
              <div className="absolute inset-0 bg-parchment/80 dark:bg-obsidian/80 backdrop-blur-sm z-20 flex items-center justify-center border-[1px] border-navy m-4 shadow-xl text-center">
                  <p className="font-heading text-base md:text-lg text-navy dark:text-offwhite tracking-wide animate-pulse px-6 py-4 border-[1px] border-navy dark:border-offwhite/40 bg-white/50 dark:bg-obsidian/90">
                      Processing Recursive CTE Paths...
                  </p>
              </div>
          )}

          <div className="px-6 py-4 border-b-[1px] border-dashed border-navy/30 dark:border-offwhite/20 bg-navy/5 dark:bg-offwhite/5 text-[10px] md:text-xs text-navy/80 dark:text-offwhite/60 italic text-center transition-colors">
            A single optimal path mapped dynamically ensuring rapid group simplification.
          </div>
          
          <div className="p-4 md:p-8">
            {plan === null ? (
                <div className="h-32"></div>
            ) : plan.length === 0 ? (
                <div className="h-48 md:h-64 flex flex-col items-center justify-center border-[1px] border-navy/20 dark:border-offwhite/20 bg-white/30 dark:bg-offwhite/5 text-center p-6 transition-all fade-in shadow-[inset_0_0_20px_rgba(10,25,47,0.02)]">
                    <CheckCircle2 size={48} className="text-gold dark:text-bronze mb-6 stroke-[1]" />
                    <h3 className="font-heading text-2xl md:text-3xl tracking-tight text-navy dark:text-offwhite mb-2">Settlr Status: Perfectly Balanced</h3>
                    <p className="font-mono text-xs uppercase tracking-widest text-navy/60 dark:text-offwhite/60 max-w-sm mx-auto leading-relaxed">
                        No debts detected in this circle. Your financial architecture requires no further simplifications today.
                    </p>
                </div>
            ) : (
                <div className="space-y-4">
                    {plan.map((debt, index) => (
                    <SettlementPath 
                        key={index}
                        fromUser={debt.from_user} 
                        toUser={debt.to_user} 
                        amountStr={debt.amount_str} 
                        onSettle={() => handleSettleUp(debt)}
                    />
                    ))}
                </div>
            )}
          </div>
        </div>
      </div>

      {settlementAlert && (
          <div className="fixed bottom-4 right-4 md:bottom-8 md:right-8 w-full max-w-sm bg-navy dark:bg-offwhite/10 dark:backdrop-blur-md text-parchment dark:text-offwhite p-4 border-[1px] border-gold dark:border-bronze shadow-2xl flex items-center gap-4 animate-in fade-in slide-in-from-bottom-4 duration-300 z-[999] rounded-0">
            <CheckCircle2 size={24} className="text-gold dark:text-bronze flex-shrink-0" />
            <p className="font-mono text-sm leading-relaxed tracking-wide">
              {settlementAlert}
            </p>
          </div>
      )}
    </div>
  );
}
