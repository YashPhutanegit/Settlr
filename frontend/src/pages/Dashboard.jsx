import React, { useState, useEffect } from 'react';
import { Landmark, Flag, ChevronRight, Plus, CheckCircle, AlertTriangle } from 'lucide-react';
import axios from 'axios';
import AddExpenseModal from '../components/AddExpenseModal';

const recentTransactions = [
  { id: 'TX-902', date: '21/10/2026', description: 'Zomato Late Night Pizza', paidBy: 'Priya K.', amount_str: '₹850.00' },
  { id: 'TX-901', date: '19/10/2026', description: 'Advanced Physics Books', paidBy: 'You', amount_str: '₹4,500.00' },
  { id: 'TX-900', date: '15/10/2026', description: 'Hostel Electricity Bill', paidBy: 'Aryan M.', amount_str: '₹1,200.00' },
  { id: 'TX-899', date: '14/10/2026', description: 'Nukkad Chai', paidBy: 'Neha V.', amount_str: '₹120.00' },
];

export default function Dashboard() {
  const [anomalies, setAnomalies] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [dbTransactions, setDbTransactions] = useState([]);

  useEffect(() => {
    axios.get('http://localhost:4000/api/expenses/recent')
         .then(res => setDbTransactions(res.data))
         .catch(console.error);

    axios.get('http://localhost:4000/api/anomalies/1')
      .then(res => {
         const formatted = res.data.data.map(an => ({
            id: an.expense_id,
            expense: an.description,
            amount_str: `₹${an.amount}`,
            avg_str: `₹${parseFloat(an.group_avg_amount).toFixed(2)}`,
            note: `System caught High Variance: Substantially exceeds group patterns.`
         }));
         setAnomalies(formatted);
      })
      .catch(err => {
         console.warn("API Offline or DB uninitialized. Reverting to sandbox mocks.", err);
         setAnomalies([
           { id: 101, expense: 'Starbucks Venti Frappuccinos', amount_str: '₹3,200.00', avg_str: '₹40.00', note: 'High Variance: Outlier compared to daily hostel chai.' },
           { id: 102, expense: 'Goa Trip Flight Advance', amount_str: '₹15,000.00', avg_str: '₹250.00', note: 'High Variance: Substantial group average deviation.' }
         ]);
      });
  }, [isModalOpen]);

  const displayTransactions = dbTransactions.length > 0 ? dbTransactions.map(t => ({
      date: new Date(t.created_at).toLocaleDateString('en-GB'),
      description: t.description,
      paidBy: t.paid_by_name,
      amount: `₹${parseFloat(t.manual_amount).toFixed(2)}`,
      is_verified: t.is_verified,
      has_discrepancy: t.has_discrepancy
  })) : recentTransactions.map(t => ({ ...t, amount: t.amount_str }));

  return (
    <div className="space-y-6 md:space-y-8 animate-in fade-in duration-300">
      
      <div className="flex justify-between items-end border-b-[1px] border-navy/20 dark:border-offwhite/20 pb-4 transition-colors">
         <h2 className="text-2xl font-heading text-navy dark:text-offwhite tracking-tight transition-colors">Active Ledger</h2>
         <button onClick={() => setIsModalOpen(true)} className="flex items-center gap-2 bg-navy dark:bg-offwhite dark:text-obsidian text-parchment px-5 py-2 text-[10px] md:text-xs font-mono tracking-widest uppercase hover:bg-gold dark:hover:bg-bronze transition-all duration-300 outline-none rounded-0 shadow-[4px_4px_0_rgba(10,25,47,0.1)] dark:shadow-[4px_4px_0_rgba(255,255,255,0.05)] hover:shadow-[6px_6px_0_rgba(10,25,47,0.2)] dark:hover:shadow-[6px_6px_0_rgba(255,255,255,0.15)] hover:-translate-y-1 active:translate-y-[2px] active:shadow-none group">
            <Plus size={16} className="transition-transform duration-300 group-hover:rotate-90 group-hover:scale-110" /> Add Expense
         </button>
      </div>

      <div className="row g-6">
        <div className="col-12 col-xl-7">
            <div className="border-[1px] border-navy dark:border-offwhite/30 bg-parchment/50 dark:bg-obsidian/50 rounded-0 overflow-hidden shadow-none h-100 transition-colors">
                <div className="border-b-[1px] border-navy dark:border-offwhite/30 bg-navy dark:bg-[#121822] text-parchment dark:text-offwhite px-4 md:px-6 py-3 flex items-center justify-between transition-colors">
                <h2 className="font-heading text-base tracking-wide uppercase flex items-center gap-2">
                    Shared Expenses
                </h2>
                <Landmark size={18} className="text-gold dark:text-bronze" />
                </div>
                <div>
                    <div className="w-full overflow-x-auto m-0">
                    <table className="w-full text-left font-body border-collapse">
                        <thead>
                        <tr className="border-b-[1px] border-navy/30 dark:border-offwhite/20 bg-navy/5 dark:bg-offwhite/5 text-[10px] uppercase tracking-widest text-navy dark:text-offwhite/80 transition-colors">
                            <th className="px-4 py-3 font-normal border-0 text-nowrap">Date</th>
                            <th className="px-4 py-3 font-normal border-0 min-w-[200px]">Description</th>
                            <th className="px-4 py-3 font-normal border-0">Paid By</th>
                            <th className="px-4 py-3 font-normal text-right border-0">Amount</th>
                        </tr>
                        </thead>
                        <tbody className="divide-y-[1px] divide-navy/20 dark:divide-offwhite/10 bg-transparent transition-colors">
                        {displayTransactions.map((tx, index) => (
                            <tr key={index} className="hover:bg-gold/10 dark:hover:bg-bronze/10 transition-colors duration-150 border-0">
                            <td className="px-4 py-4 font-mono text-xs opacity-70 border-0 bg-transparent text-navy dark:text-offwhite text-nowrap">{tx.date}</td>
                            <td className="px-4 py-4 font-medium text-sm border-0 bg-transparent text-navy dark:text-offwhite flex items-center">
                                {tx.description}
                                {tx.is_verified && <CheckCircle size={14} className="ml-2 text-gold dark:text-bronze shrink-0" title="Truth Engine Verified" />}
                                {tx.has_discrepancy && <AlertTriangle size={14} className="ml-2 text-red-500 dark:text-red-400 shrink-0" title="OCR Discrepancy Detected" />}
                            </td>
                            <td className="px-4 py-4 text-gold dark:text-bronze border-0 bg-transparent font-medium border-e border-e-navy/10 dark:border-e-offwhite/10 transition-colors">{tx.paidBy}</td>
                            <td className="px-4 py-4 text-right font-mono tracking-wide text-sm border-0 bg-transparent text-navy dark:text-offwhite">{tx.amount}</td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                    </div>
                    <div className="px-4 md:px-6 py-3 border-t-[1px] border-navy dark:border-offwhite/30 flex justify-end bg-parchment dark:bg-obsidian transition-colors">
                        <button className="text-[10px] uppercase tracking-widest hover:text-gold dark:hover:text-bronze transition-all duration-300 flex items-center gap-1 outline-none text-navy/80 dark:text-offwhite/60 group hover:translate-x-1">
                        View Full History <ChevronRight size={14} className="transition-transform duration-300 group-hover:translate-x-1" />
                        </button>
                    </div>
                </div>
            </div>
        </div>

        <div className="col-12 col-xl-5">
            {/* Anomaly Detection Grid Loading from Axios */}
            <div className="border-[1px] border-navy dark:border-offwhite/30 rounded-0 overflow-hidden shadow-none h-100 flex flex-col transition-colors">
                <div className="border-b-[1px] border-navy dark:border-offwhite/30 px-4 md:px-6 py-3 flex items-center justify-between border-l-[4px] border-l-gold dark:border-l-bronze bg-parchment/80 dark:bg-obsidian/80 transition-colors">
                <div className="flex items-center gap-3">
                    <Flag size={18} className="text-gold dark:text-bronze" />
                    <h2 className="font-heading text-base tracking-wide uppercase text-navy dark:text-offwhite">Review Flags</h2>
                </div>
                </div>
                <div className="p-4 md:p-6 bg-parchment dark:bg-obsidian flex-1 transition-colors">
                <p className="text-xs md:text-sm opacity-80 mb-6 italic border-b-[1px] border-navy/10 dark:border-offwhite/10 pb-4 text-navy dark:text-offwhite/80">
                    Expenses caught by the server falling outside 3x standard statistical bounds.
                </p>
                <div className="flex flex-col gap-4">
                    {anomalies.map(an => (
                        <div key={an.id} className="border-[1px] border-navy dark:border-offwhite/30 p-4 flex flex-col justify-between hover:border-gold dark:hover:border-bronze transition-all duration-500 bg-white/30 dark:bg-offwhite/5 rounded-0 relative hover:-translate-y-1 hover:shadow-xl hover:bg-white/60 dark:hover:bg-offwhite/10 group cursor-pointer">
                            {/* High Variance Badge constraint AAA Accessibility*/}
                            <div className="absolute -top-3 -right-2 bg-gold dark:bg-bronze text-navy dark:text-white text-[9px] uppercase tracking-widest px-2 py-0.5 font-bold border-[1px] border-navy dark:border-offwhite shadow-sm">
                                High Variance
                            </div>
                            
                            <h3 className="font-heading font-medium text-lg leading-tight mb-2 pr-12 text-navy dark:text-offwhite">{an.expense}</h3>
                            <p className="text-xs italic opacity-70 mb-4 text-navy dark:text-offwhite/70">{an.note}</p>
                            
                            <div className="border-t-[1px] border-navy/20 dark:border-offwhite/20 pt-3 mt-auto transition-colors">
                            <div className="flex justify-between items-center text-xs">
                                <span className="uppercase tracking-wide opacity-70 text-navy dark:text-offwhite">Amount</span>
                                <span className="font-mono text-sm text-navy dark:text-offwhite">{an.amount_str}</span>
                            </div>
                            <div className="flex justify-between items-center text-xs mt-1">
                                <span className="uppercase tracking-wide opacity-70 text-navy dark:text-offwhite">Group Average</span>
                                <span className="font-mono text-navy/70 dark:text-offwhite/50 text-sm">{an.avg_str}</span>
                            </div>
                            </div>
                        </div>
                    ))}
                </div>
                </div>
            </div>
        </div>
      </div>

      <AddExpenseModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </div>
  );
}
