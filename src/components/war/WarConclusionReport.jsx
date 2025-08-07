
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Nation, BattleLog as BattleLogEntity } from '@/api/entities';
import { Trophy, X, Loader2, DollarSign, Crown, Package } from 'lucide-react';

export default function WarConclusionReport({ war, onReturn }) {
    const [warDetails, setWarDetails] = useState(null);
    const [lootSummary, setLootSummary] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (war?.id) {
            loadWarDetails();
        }
    }, [war]);

    const loadWarDetails = async () => {
        setIsLoading(true);
        try {
            // Fetch attacker, defender, and battle logs in parallel
            const [attackerData, defenderData, battleLogsData] = await Promise.all([
                Nation.get(war.attacker_nation_id),
                Nation.get(war.defender_nation_id),
                BattleLogEntity.filter({ war_id: war.id })
            ]);

            const battleLogs = battleLogsData || []; // Ensure battleLogs is an array to prevent reduce errors

            setWarDetails({
                attacker: attackerData,
                defender: defenderData
            });

            // Calculate loot summary from the fetched battle logs
            const totalPerBattleLoot = battleLogs.reduce((sum, log) => sum + (log.loot_gained || 0), 0);
            const totalInfrastructureDestroyed = battleLogs.reduce((sum, log) => sum + (log.infrastructure_value_destroyed || 0), 0);
            const totalCivilianCasualties = battleLogs.reduce((sum, log) => sum + (log.civilian_casualties || 0), 0);

            setLootSummary({
                totalPerBattleLoot,
                totalInfrastructureDestroyed,
                totalCivilianCasualties,
                totalBattles: battleLogs.length
            });
        } catch (error) {
            console.error("Failed to load war details:", error);
        }
        setIsLoading(false);
    };

    if (isLoading || !warDetails || !lootSummary) { // Ensure lootSummary is also loaded
        return (
            <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
                <Card className="w-full max-w-2xl bg-slate-900 border-slate-700">
                    <CardContent className="p-8 text-center">
                        <Loader2 className="w-8 h-8 animate-spin mx-auto text-blue-400" />
                        <p className="text-slate-400 mt-4">Loading war conclusion report...</p>
                    </CardContent>
                </Card>
            </div>
        );
    }

    const isAttackerVictory = war.status === 'attacker_victory';
    const winner = isAttackerVictory ? warDetails.attacker : warDetails.defender;
    const loser = isAttackerVictory ? warDetails.defender : warDetails.attacker;
    const loot = war.war_conclusion_loot; // Access the new loot data

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
            <Card className="w-full max-w-4xl bg-slate-900 border-slate-700 max-h-[90vh] overflow-y-auto">
                <CardHeader className="pb-4">
                    <div className="flex justify-between items-start">
                        <div>
                            <CardTitle className="text-2xl font-bold text-white flex items-center gap-3">
                                <Trophy className={`w-8 h-8 ${isAttackerVictory ? 'text-green-400' : 'text-blue-400'}`} />
                                {winner?.name ? `${winner.name} Victorious` : 'War Concluded'}
                            </CardTitle>
                            <CardDescription className="text-slate-400 mt-2">
                                {war.war_name || `${warDetails.attacker?.name || 'Nation'} vs ${warDetails.defender?.name || 'Nation'}`}
                            </CardDescription>
                        </div>
                        <Button variant="ghost" onClick={onReturn} className="text-slate-400 hover:text-white">
                            <X className="w-5 h-5" />
                        </Button>
                    </div>
                </CardHeader>

                <CardContent className="space-y-6">
                    {/* War Outcome Summary */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className={`p-4 rounded-lg border-2 ${isAttackerVictory ? 'border-green-500/30 bg-green-500/10' : 'border-red-500/30 bg-red-500/10'}`}>
                            <div className="flex items-center gap-3 mb-2">
                                <Crown className={`w-6 h-6 ${isAttackerVictory ? 'text-green-400' : 'text-slate-400'}`} />
                                <div>
                                    <h3 className="font-bold text-white">{warDetails.attacker?.name || 'Attacker'}</h3>
                                    <p className="text-sm text-slate-400">Attacker</p>
                                </div>
                            </div>
                            <div className="text-sm text-slate-300">
                                <p>Final Resistance: {war.attacker_resistance_points}</p>
                                {isAttackerVictory && <Badge className="mt-2 bg-green-500/20 text-green-400">VICTOR</Badge>}
                            </div>
                        </div>

                        <div className={`p-4 rounded-lg border-2 ${!isAttackerVictory ? 'border-green-500/30 bg-green-500/10' : 'border-red-500/30 bg-red-500/10'}`}>
                            <div className="flex items-center gap-3 mb-2">
                                <Crown className={`w-6 h-6 ${!isAttackerVictory ? 'text-green-400' : 'text-slate-400'}`} />
                                <div>
                                    <h3 className="font-bold text-white">{warDetails.defender?.name || 'Defender'}</h3>
                                    <p className="text-sm text-slate-400">Defender</p>
                                </div>
                            </div>
                            <div className="text-sm text-slate-300">
                                <p>Final Resistance: {war.defender_resistance_points}</p>
                                {!isAttackerVictory && <Badge className="mt-2 bg-green-500/20 text-green-400">VICTOR</Badge>}
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Battle Summary */}
                        <Card className="bg-slate-800/80 border-slate-600">
                            <CardHeader>
                                <CardTitle className="text-lg text-blue-400">Battle Summary</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2 text-sm">
                                <div className="flex justify-between"><span>Total Battles:</span> <span className="font-medium text-white">{lootSummary.totalBattles}</span></div>
                                <div className="flex justify-between"><span>Total Per-Battle Loot:</span> <span className="font-medium text-green-400">${(lootSummary.totalPerBattleLoot || 0).toLocaleString()}</span></div>
                                <div className="flex justify-between"><span>Infrastructure Destroyed:</span> <span className="font-medium text-orange-400">${(lootSummary.totalInfrastructureDestroyed || 0).toLocaleString()}</span></div>
                                <div className="flex justify-between"><span>Civilian Casualties:</span> <span className="font-medium text-red-400">{(lootSummary.totalCivilianCasualties || 0).toLocaleString()}</span></div>
                            </CardContent>
                        </Card>

                        {/* War Conclusion Spoils */}
                        <Card className="bg-slate-800/80 border-slate-600">
                            <CardHeader>
                                <CardTitle className="text-lg text-amber-400 flex items-center gap-2">
                                    <Crown className="w-5 h-5" />
                                    War Conclusion Spoils
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3 text-sm">
                                {loot ? (
                                    <>
                                        <p className="text-slate-300 pb-2">
                                            {winner.name} has received the following spoils from {loser.name}:
                                        </p>
                                        {loot.cash_looted > 0 && (
                                            <div className="flex justify-between items-center p-2 bg-slate-700/50 rounded-md">
                                                <span className="text-slate-300 flex items-center gap-2"><DollarSign className="w-4 h-4 text-green-400" />Treasury Looted:</span>
                                                <span className="font-bold text-green-400">
                                                    ${(loot.cash_looted || 0).toLocaleString()}
                                                    <span className="text-xs text-slate-400 font-normal ml-2">({(loot.cash_loot_percent_roll || 0).toFixed(2)}% roll)</span>
                                                </span>
                                            </div>
                                        )}
                                        {Object.keys(loot.resources_looted || {}).length > 0 && (
                                            <div className="p-2 bg-slate-700/50 rounded-md">
                                                <div className="flex justify-between items-center mb-2">
                                                    <span className="text-slate-300 flex items-center gap-2"><Package className="w-4 h-4 text-blue-400" />Resources Looted:</span>
                                                    <span className="text-xs text-slate-400 font-normal">({(loot.resource_loot_percent_roll || 0).toFixed(2)}% roll)</span>
                                                </div>
                                                <div className="grid grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-1 text-xs">
                                                    {Object.entries(loot.resources_looted).map(([resource, amount]) => (
                                                        <div key={resource} className="text-slate-400">
                                                            <span className="capitalize">{resource}: </span>
                                                            <span className="font-medium text-white">{(amount || 0).toLocaleString()}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                        {loot.cash_looted === 0 && Object.keys(loot.resources_looted || {}).length === 0 && (
                                            <p className="text-slate-500 text-center py-2">No significant spoils of war were claimed.</p>
                                        )}
                                    </>
                                ) : (
                                    <p className="text-slate-500 text-center py-2">Loot details are not available for this war.</p>
                                )}
                            </CardContent>
                        </Card>
                    </div>

                    <div className="flex justify-end pt-4 border-t border-slate-700">
                        <Button onClick={onReturn} className="bg-blue-600 hover:bg-blue-700">
                            Close Report
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
