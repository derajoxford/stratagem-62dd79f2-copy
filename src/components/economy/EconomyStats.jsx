import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Coins, TrendingUp, Building2, Zap, Cloud, Leaf } from "lucide-react";

export default function EconomyStats({ nation, cities }) {
    if (!nation) return null;

    const totalIncome = cities.reduce((sum, city) => sum + (city.income_per_turn || 0), 0);
    const totalBuildings = cities.reduce((sum, city) => {
        return sum + Object.values(city.infrastructure || {}).reduce((s, c) => s + c, 0);
    }, 0);

    const powerStats = cities.reduce((acc, city) => {
        acc.capacity += city.power_capacity || 0;
        acc.consumption += city.infrastructure_slots || 0;
        return acc;
    }, { capacity: 0, consumption: 0 });

    const pollutionStats = cities.reduce((acc, city) => {
        acc.totalPollution += city.pollution_level || 0;
        return acc;
    }, { totalPollution: 0 });

    const avgPollution = cities.length > 0 ? (pollutionStats.totalPollution / cities.length).toFixed(1) : 0;
    const powerSurplus = powerStats.capacity - powerStats.consumption;

    return (
        <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
            <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                    <TrendingUp className="w-6 h-6 text-green-400" />
                    Economic Snapshot
                </CardTitle>
                <CardDescription>
                    Key performance indicators for your nation's economy.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="flex justify-between items-center p-3 bg-slate-700/50 rounded-lg">
                    <div className="flex items-center gap-3">
                        <Coins className="w-5 h-5 text-amber-400" />
                        <span className="text-slate-300">National Treasury</span>
                    </div>
                    <span className="text-white font-medium">${(nation.treasury || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-slate-700/50 rounded-lg">
                    <div className="flex items-center gap-3">
                        <TrendingUp className="w-5 h-5 text-green-400" />
                        <span className="text-slate-300">Income per Turn</span>
                    </div>
                    <span className="text-green-400 font-medium">+${(totalIncome || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-slate-700/50 rounded-lg">
                    <div className="flex items-center gap-3">
                        <Building2 className="w-5 h-5 text-purple-400" />
                        <span className="text-slate-300">Total Buildings</span>
                    </div>
                    <span className="text-white font-medium">{(totalBuildings || 0).toLocaleString()}</span>
                </div>
                 <div className="flex justify-between items-center p-3 bg-slate-700/50 rounded-lg">
                    <div className="flex items-center gap-3">
                        <Zap className="w-5 h-5 text-yellow-400" />
                        <span className="text-slate-300">Power Grid (Surplus)</span>
                    </div>
                    <span className={`font-medium ${powerSurplus >= 0 ? 'text-yellow-400' : 'text-red-400'}`}>
                        {powerSurplus.toLocaleString()}
                    </span>
                </div>
                 <div className="flex justify-between items-center p-3 bg-slate-700/50 rounded-lg">
                    <div className="flex items-center gap-3">
                        <Cloud className="w-5 h-5 text-slate-400" />
                        <span className="text-slate-300">Avg. City Pollution</span>
                    </div>
                    <span className="text-slate-400 font-medium">{avgPollution}%</span>
                </div>
            </CardContent>
        </Card>
    );
}