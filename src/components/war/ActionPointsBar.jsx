import React from 'react';
import { Progress } from "@/components/ui/progress";
import { Zap, Battery } from "lucide-react";

export default function ActionPointsBar({ currentAP, maxAP, className = "" }) {
    const percentage = maxAP > 0 ? (currentAP / maxAP) * 100 : 0;
    const isLow = currentAP <= 1;
    const isFull = currentAP === maxAP;
    
    return (
        <div className={`space-y-3 ${className}`}>
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg transition-colors duration-300 ${
                        isFull ? 'bg-green-500/20' : 
                        isLow ? 'bg-red-500/20' : 
                        'bg-amber-500/20'
                    }`}>
                        <Battery className={`w-5 h-5 transition-colors duration-300 ${
                            isFull ? 'text-green-400' : 
                            isLow ? 'text-red-400' : 
                            'text-amber-400'
                        }`} />
                    </div>
                    <div>
                        <span className="text-slate-200 font-semibold">Tactical Energy</span>
                        <div className="text-xs text-slate-400">Command capacity available</div>
                    </div>
                </div>
                <div className="text-right">
                    <div className={`text-2xl font-bold transition-colors duration-300 ${
                        isFull ? 'text-green-400' : 
                        isLow ? 'text-red-400' : 
                        'text-amber-400'
                    }`}>
                        {currentAP}
                        <span className="text-slate-400 text-lg">/{maxAP}</span>
                    </div>
                    <div className="text-xs text-slate-400">Action Points</div>
                </div>
            </div>
            
            <div className="relative">
                <Progress 
                    value={percentage} 
                    className="h-4 bg-slate-700/50 border border-slate-600/50"
                />
                {/* Glowing overlay effect */}
                <div className={`absolute inset-0 rounded-full transition-all duration-500 ${
                    isFull ? 'bg-gradient-to-r from-green-400/30 to-green-600/30 shadow-lg shadow-green-500/20' :
                    isLow ? 'bg-gradient-to-r from-red-400/30 to-red-600/30' :
                    'bg-gradient-to-r from-amber-400/20 to-amber-600/20'
                } pointer-events-none`} />
                
                {/* Energy pulse animation when full */}
                {isFull && (
                    <div className="absolute inset-0 rounded-full bg-gradient-to-r from-green-400/40 to-green-600/40 animate-pulse" />
                )}
            </div>
            
            <div className={`text-xs text-center font-medium transition-colors duration-300 ${
                isFull ? 'text-green-400' : 
                isLow ? 'text-red-400' : 
                'text-amber-400'
            }`}>
                {currentAP === 0 ? "⚡ No tactical energy remaining" : 
                 isFull ? "⚡ Full tactical capacity - Ready for operations" : 
                 `⚡ ${maxAP - currentAP} energy needed for maximum capacity`}
            </div>
        </div>
    );
}