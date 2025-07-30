import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Nation } from "@/api/entities";
import { Shield, Users, Coins, Swords, Globe, Target, AlertTriangle } from "lucide-react";
import DeclareWarModal from "./DeclareWarModal";

export default function PeacetimeView({ myNation, myMilitary, allNations, gameConfig, onUpdate }) {
    const [targetNation, setTargetNation] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);

    const potentialTargets = allNations.filter(n => n.id !== myNation.id);
    const warCost = gameConfig?.war_settings?.war_declaration_cost || 1000000;
    const canAffordWar = myNation.treasury >= warCost;

    const handleDeclareWarClick = (nation) => {
        setTargetNation(nation);
        setIsModalOpen(true);
    };

    const calculateMilitaryStrength = (military) => {
        if (!military) return 0;
        return (
            (military.soldiers * 1) +
            (military.tanks * 10) +
            (military.aircraft * 15) +
            (military.warships * 20) +
            (military.conventional_bombs * 25) +
            (military.nuclear_weapons * 100)
        );
    };

    const myMilitaryStrength = calculateMilitaryStrength(myMilitary);

    return (
        <div className="space-y-6">
            {/* War Readiness Status */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
                    <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-slate-400 text-sm">Military Strength</p>
                                <p className="text-2xl font-bold text-red-400">{myMilitaryStrength.toLocaleString()}</p>
                            </div>
                            <Shield className="w-8 h-8 text-red-400" />
                        </div>
                    </CardContent>
                </Card>
                
                <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
                    <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-slate-400 text-sm">War Treasury</p>
                                <p className="text-2xl font-bold text-green-400">${myNation.treasury.toLocaleString()}</p>
                            </div>
                            <Coins className="w-8 h-8 text-green-400" />
                        </div>
                    </CardContent>
                </Card>
                
                <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
                    <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-slate-400 text-sm">Action Points</p>
                                <p className="text-2xl font-bold text-amber-400">{myNation.action_points || 0}</p>
                            </div>
                            <Target className="w-8 h-8 text-amber-400" />
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* War Declaration Cost Warning */}
            {!canAffordWar && (
                <Card className="bg-red-500/20 border-red-500/30 backdrop-blur-sm">
                    <CardContent className="p-4">
                        <div className="flex items-center gap-3">
                            <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0" />
                            <div>
                                <p className="text-red-400 font-medium">Insufficient Funds for War Declaration</p>
                                <p className="text-slate-400 text-sm">
                                    You need ${warCost.toLocaleString()} to declare war. 
                                    Current treasury: ${myNation.treasury.toLocaleString()}
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Global Powers */}
            <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
                <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                        <Globe className="w-5 h-5 text-blue-400" />
                        Global Powers ({potentialTargets.length})
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        {potentialTargets.length > 0 ? (
                            potentialTargets.map(nation => (
                                <div key={nation.id} className="flex items-center justify-between p-4 bg-slate-700/50 rounded-lg hover:bg-slate-700/70 transition-colors">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-3 mb-2">
                                            <h3 className="text-lg font-bold text-white">{nation.name}</h3>
                                            <Badge variant="outline" className="border-slate-500 text-slate-300">
                                                {nation.government_type}
                                            </Badge>
                                        </div>
                                        <p className="text-sm text-slate-400 mb-2">
                                            Leader: {nation.leader_name}
                                        </p>
                                        <div className="flex items-center gap-4 text-sm">
                                            <div className="flex items-center gap-1">
                                                <Users className="w-4 h-4 text-blue-400" />
                                                <span className="text-slate-300">
                                                    {nation.population.toLocaleString()} citizens
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <Coins className="w-4 h-4 text-green-400" />
                                                <span className="text-slate-300">
                                                    ${nation.treasury.toLocaleString()}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <Shield className="w-4 h-4 text-red-400" />
                                                <span className="text-slate-300">
                                                    {nation.military_strength.toLocaleString()} strength
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <Button 
                                            variant="destructive" 
                                            onClick={() => handleDeclareWarClick(nation)}
                                            disabled={!canAffordWar}
                                            className="bg-red-600 hover:bg-red-700 disabled:opacity-50"
                                        >
                                            <Swords className="w-4 h-4 mr-2" />
                                            Declare War
                                        </Button>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="text-center py-8">
                                <Shield className="w-12 h-12 text-slate-500 mx-auto mb-4" />
                                <p className="text-slate-400">No other nations exist to declare war on.</p>
                                <p className="text-sm text-slate-500 mt-2">The world is at peace... for now.</p>
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>

            {/* Military Readiness Recommendations */}
            {myMilitaryStrength < 1000 && (
                <Card className="bg-amber-500/20 border-amber-500/30 backdrop-blur-sm">
                    <CardContent className="p-4">
                        <div className="flex items-center gap-3">
                            <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0" />
                            <div>
                                <p className="text-amber-400 font-medium">Low Military Strength</p>
                                <p className="text-slate-400 text-sm">
                                    Consider building up your military forces before engaging in warfare.
                                    Visit the Military page to recruit units.
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            )}

            {targetNation && (
                <DeclareWarModal
                    isOpen={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    myNation={myNation}
                    targetNation={targetNation}
                    gameConfig={gameConfig}
                    onUpdate={onUpdate}
                />
            )}
        </div>
    );
}