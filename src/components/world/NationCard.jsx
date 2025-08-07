import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Users, Coins, Shield, Swords, BarChart, Info } from 'lucide-react';

export default function NationCard({ nation, military, onDeclareWar, onViewDetails }) {

    const militaryStrength = military?.soldiers * 1 + (military?.tanks || 0) * 10; // Simplified calculation

    return (
        <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm flex flex-col justify-between hover:border-slate-600 transition-colors duration-300">
            <CardHeader className="pb-4">
                <CardTitle className="text-white text-xl">{nation.name}</CardTitle>
                <CardDescription className="text-slate-400">Led by {nation.leader_name}</CardDescription>
                <Badge variant="outline" className="mt-2 capitalize border-slate-500 text-slate-300 w-fit">{nation.government_type}</Badge>
            </CardHeader>
            <CardContent>
                <div className="space-y-3 mb-4">
                    <div className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-2 text-slate-400"><Users className="w-4 h-4"/>Population</span>
                        <span className="font-medium text-white">{nation.population?.toLocaleString() || 'N/A'}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-2 text-slate-400"><Coins className="w-4 h-4"/>Treasury</span>
                        <span className="font-medium text-white">${nation.treasury?.toLocaleString() || 'N/A'}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-2 text-slate-400"><Shield className="w-4 h-4"/>Military</span>
                        <span className="font-medium text-white">{militaryStrength?.toLocaleString() || 'N/A'}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-2 text-slate-400"><BarChart className="w-4 h-4"/>Cities</span>
                        <span className="font-medium text-white">{nation.cities || '1'}</span>
                    </div>
                </div>
                <div className="flex gap-2">
                    <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => onViewDetails(nation)} 
                        className="w-full border-slate-600 hover:bg-slate-700 hover:text-white"
                    >
                        <Info className="w-4 h-4 mr-2" /> Details
                    </Button>
                    <Button 
                        variant="destructive" 
                        size="sm" 
                        onClick={() => onDeclareWar(nation)} 
                        className="w-full"
                    >
                        <Swords className="w-4 h-4 mr-2" /> Declare War
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}