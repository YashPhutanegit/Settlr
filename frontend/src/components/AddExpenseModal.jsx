import React, { useState, useRef } from 'react';
import { X, Save, UploadCloud, CheckCircle } from 'lucide-react';
import axios from 'axios';

export default function AddExpenseModal({ isOpen, onClose }) {
    const [description, setDescription] = useState('');
    const [amount, setAmount] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    
    // Truth Engine State Variables
    const [receiptFile, setReceiptFile] = useState(null);
    const [isDragging, setIsDragging] = useState(false);
    const fileInputRef = useRef(null);

    if (!isOpen) return null;

    // Canvas Image Downscaling Logic
    const resizeImage = (file) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = (event) => {
            const img = new Image();
            img.src = event.target.result;
            img.onload = () => {
                const canvas = document.createElement('canvas');
                const MAX_WIDTH = 800; // Optimal Tesseract input threshold
                
                // Keep Aspect Ratio
                let width = img.width;
                let height = img.height;
                if (width > MAX_WIDTH) {
                    height = height * (MAX_WIDTH / width);
                    width = MAX_WIDTH;
                }
                
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);
                
                canvas.toBlob((blob) => {
                    const resizedFile = new File([blob], file.name, { type: 'image/jpeg' });
                    setReceiptFile(resizedFile);
                }, 'image/jpeg', 0.85);
            };
        };
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            // Reconstructing JSON Payload to Multipart Form for Tesseract Node Ingestion
            const formData = new FormData();
            formData.append('group_id', 1);
            formData.append('paid_by', 1);
            formData.append('amount', amount);
            formData.append('description', description);
            
            // Bridge tables must be stringified manually for Multipart parsing
            formData.append('shares', JSON.stringify([
                { user_id: 1, owed_amount: parseFloat(amount) / 2 },
                { user_id: 2, owed_amount: parseFloat(amount) / 2 }
            ]));

            if (receiptFile) {
                formData.append('receipt', receiptFile);
            }

            await axios.post('http://localhost:4000/api/expenses/add', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            alert("Settlr Action: Expense successfully appended to the Postgres ledger.");
            onClose();
        } catch (err) {
            console.error(err);
            alert("Settlr Vault: Negative quantities or orphaned rules triggered an Atomic ROLLBACK.");
        } finally {
            setIsSubmitting(false);
            setReceiptFile(null);
            setDescription('');
            setAmount('');
        }
    };

    // Drag and Drop Logic Handlers
    const handleDragOver = (e) => { e.preventDefault(); setIsDragging(true); };
    const handleDragLeave = (e) => { e.preventDefault(); setIsDragging(false); };
    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            resizeImage(e.dataTransfer.files[0]);
        }
    };
    
    // Proxy File Input Trigger
    const triggerFileSelect = () => { fileInputRef.current.click(); };

    return (
        <div className="fixed inset-0 bg-parchment/80 dark:bg-obsidian/80 backdrop-blur-sm z-[9999] flex items-center justify-center p-4 animate-in fade-in duration-200 transition-colors">
            <div className="bg-parchment dark:bg-[#121822] border-[1px] border-navy dark:border-offwhite/30 w-full max-w-lg rounded-0 shadow-[0_20px_50px_rgba(10,25,47,0.3)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.6)] relative transition-colors">
                
                <div className="flex justify-between items-center p-4 border-b-[1px] border-navy dark:border-offwhite/30 bg-navy dark:bg-offwhite/5 text-parchment dark:text-offwhite">
                    <h2 className="font-heading text-lg tracking-widest uppercase">Record Expense</h2>
                    <button onClick={onClose} className="hover:text-gold dark:hover:text-bronze outline-none transition-all duration-300 hover:rotate-90 hover:scale-110">
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-6">
                    <div>
                        <label className="block text-[10px] uppercase tracking-widest mb-2 opacity-70 text-navy dark:text-offwhite">Expense Description</label>
                        <input 
                            type="text" 
                            required
                            className="w-full bg-white/50 dark:bg-obsidian/50 border-[1px] border-navy dark:border-offwhite/30 px-4 py-3 font-mono text-sm focus:outline-none focus:border-gold dark:focus:border-bronze rounded-0 transition-colors text-navy dark:text-offwhite placeholder:text-navy/30 dark:placeholder:text-offwhite/30"
                            placeholder="e.g. Legal Fees"
                            value={description}
                            onChange={e => setDescription(e.target.value)}
                        />
                    </div>
                    <div>
                        <label className="block text-[10px] uppercase tracking-widest mb-2 opacity-70 text-navy dark:text-offwhite">Amount (INR)</label>
                        <input 
                            type="number" 
                            required
                            min="1"
                            step="0.01"
                            className="w-full bg-white/50 dark:bg-obsidian/50 border-[1px] border-navy dark:border-offwhite/30 px-4 py-3 font-mono text-sm focus:outline-none focus:border-gold dark:focus:border-bronze rounded-0 transition-colors text-navy dark:text-offwhite placeholder:text-navy/30 dark:placeholder:text-offwhite/30"
                            placeholder="₹ 0.00"
                            value={amount}
                            onChange={e => setAmount(e.target.value)}
                        />
                    </div>
                    
                    {/* Truth Engine Receipt Uploader */}
                    <div>
                        <label className="block text-[10px] uppercase tracking-widest mb-2 opacity-70 text-navy dark:text-offwhite">Proof of Transaction (Optional)</label>
                        <div 
                            onClick={triggerFileSelect}
                            onDragOver={handleDragOver}
                            onDragLeave={handleDragLeave}
                            onDrop={handleDrop}
                            className={`w-full border-[1px] border-dashed flex flex-col items-center justify-center p-6 cursor-pointer transition-all duration-300 ${isDragging ? 'border-gold dark:border-bronze bg-gold/5 dark:bg-bronze/5 scale-[1.02]' : 'border-navy/40 dark:border-offwhite/30 bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10'}`}
                        >
                            {receiptFile ? (
                                <div className="flex flex-col items-center gap-2 text-navy dark:text-offwhite">
                                    <CheckCircle size={32} className="text-gold dark:text-bronze" />
                                    <p className="text-xs font-mono font-bold">{receiptFile.name}</p>
                                    <p className="text-[10px] opacity-60">Ready for Truth Engine Analysis</p>
                                </div>
                            ) : (
                                <div className="flex flex-col items-center gap-2 text-navy/60 dark:text-offwhite/60">
                                    <UploadCloud size={32} />
                                    <p className="font-heading text-sm text-center">Drag receipt here or click to upload</p>
                                    <p className="text-[10px] font-mono tracking-widest uppercase opacity-70 text-gold dark:text-bronze mt-1">OCR Supported</p>
                                </div>
                            )}
                            <input 
                                type="file" 
                                accept="image/*" 
                                ref={fileInputRef} 
                                className="hidden" 
                                onChange={(e) => {
                                    if(e.target.files && e.target.files[0]) resizeImage(e.target.files[0]);
                                }} 
                            />
                        </div>
                    </div>
                    
                    <button 
                        type="submit" 
                        disabled={isSubmitting}
                        className="w-full flex items-center justify-center gap-2 bg-navy dark:bg-offwhite text-parchment dark:text-obsidian py-3 md:py-4 uppercase tracking-widest text-xs font-mono hover:bg-gold dark:hover:bg-bronze transition-all duration-300 outline-none disabled:opacity-50 active:translate-y-[1px] hover:-translate-y-1 hover:shadow-lg group"
                    >
                        <Save size={16} className={isSubmitting ? "hidden" : "transition-transform duration-300 group-hover:scale-110"} />
                        {isSubmitting ? 'Vault Truth Engine: Analyzing Ledger Integrity...' : 'Append to Ledger'}
                    </button>
                </form>
            </div>
        </div>
    );
}
