import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Coins, TrendingUp, TrendingDown, Landmark, Globe } from "lucide-react";

export default function NationalEconomyStats({ nation, totalIncome, cities }) {
    if (!nation) return null;

    // In the future, expenses can be calculated (e.g., unit upkeep)
    const totalExpenses = 0; 
    const netIncome = totalIncome - totalExpenses;

    const gdp = cities.reduce((sum, city) => sum + (city.income_per_turn || 0), 0) * 12; // Example simplified GDP

    return (
        <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
            <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                    <Landmark className="w-6 h-6 text-green-400" />
                    National Treasury
                </CardTitle>
                <CardDescription>
                    Your nation's primary financial indicators.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="text-center p-4 bg-slate-900/50 rounded-lg">
                    <div className="text-sm text-amber-400 uppercase tracking-wider">Treasury Balance</div>
                    <div className="text-4xl font-bold text-white">${(nation.treasury || 0).toLocaleString()}</div>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
                    <div className="p-3 bg-slate-700/50 rounded-lg">
                        <div className="flex items-center justify-center gap-2 text-green-400">
                            <TrendingUp className="w-4 h-4" />
                            <span className="text-xs uppercase">Income</span>
                        </div>
                        <span className="text-white font-medium">+${(totalIncome || 0).toLocaleString()}</span>
                    </div>
                    <div className="p-3 bg-slate-700/50 rounded-lg">
                        <div className="flex items-center justify-center gap-2 text-red-400">
                            <TrendingDown className="w-4 h-4" />
                            <span className="text-xs uppercase">Expenses</span>
                        </div>
                        <span className="text-white font-medium">-${(totalExpenses || 0).toLocaleString()}</span>
                    </div>
                    <div className="p-3 bg-slate-700/50 rounded-lg">
                         <div className="flex items-center justify-center gap-2 text-blue-400">
                            <Coins className="w-4 h-4" />
                            <span className="text-xs uppercase">Net/Turn</span>
                        </div>
                        <span className={`font-medium ${netIncome >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                           ${netIncome.toLocaleString()}
                        </span>
                    </div>
                </div>

                <div className="flex justify-between items-center p-3 bg-slate-700/50 rounded-lg">
                    <div className="flex items-center gap-3">
                        <Globe className="w-5 h-5 text-purple-400" />
                        <span className="text-slate-300">Est. Gross Domestic Product (Annual)</span>
                    </div>
                    <span className="text-white font-medium">${(gdp || 0).toLocaleString()}</span>
                </div>
            </CardContent>
        </Card>
    );
}