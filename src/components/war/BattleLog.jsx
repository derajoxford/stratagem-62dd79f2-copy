
import React, { useState, useEffect } from 'react';
import { BattleLog as BattleLogEntity } from "@/api/entities";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Swords, 
  Plane, 
  Ship, 
  Bomb, 
  ShieldBan, 
  TrendingUp, 
  TrendingDown,
  Minus,
  Clock,
  Users,
  Coins,
  Loader2
} from "lucide-react";

const getAttackTypeIcon = (attackType) => {
  const icons = {
    ground_battle: Swords,
    air_strike: Plane,
    naval_battle: Ship,
    bombardment: Bomb,
    nuclear_strike: ShieldBan
  };
  return icons[attackType] || Swords;
};

const getOutcomeColor = (outcome) => {
  if (outcome?.includes('Triumph') || outcome?.includes('Success')) return 'text-green-400';
  if (outcome?.includes('Victory')) return 'text-green-300';
  if (outcome?.includes('Stalemate')) return 'text-yellow-400';
  if (outcome?.includes('Failure') || outcome?.includes('Defeat')) return 'text-red-400';
  return 'text-slate-400';
};

// Helper function for the new badge style, based on the outline
const getOutcomeBadgeClass = (outcome) => {
  if (outcome?.includes('Triumph') || outcome?.includes('Success')) return 'bg-green-600/20 text-green-400 border-green-500';
  if (outcome?.includes('Victory')) return 'bg-green-500/20 text-green-300 border-green-400';
  if (outcome?.includes('Stalemate')) return 'bg-yellow-600/20 text-yellow-400 border-yellow-500';
  if (outcome?.includes('Failure') || outcome?.includes('Defeat')) return 'bg-red-600/20 text-red-400 border-red-500';
  return 'bg-slate-600/20 text-slate-400 border-slate-500';
};

export default function BattleLog({ warId, war, allNations }) {
  const [battleLogs, setBattleLogs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadBattleLogs();
  }, [warId]);

  const loadBattleLogs = async () => {
    if (!warId) return;
    
    setIsLoading(true);
    try {
      const logs = await BattleLogEntity.filter({ war_id: warId }, '-created_date');
      setBattleLogs(logs || []);
    } catch (error) {
      console.error('Error loading battle logs:', error);
      setBattleLogs([]);
    }
    setIsLoading(false);
  };

  // New function to format a single battle entry, incorporating outline changes and existing features
  const formatBattleEntry = (battle) => {
    const attackerName = battle.attacker_name || 'Unknown';
    const defenderName = battle.defender_name || 'Unknown';
    
    return (
      <div key={battle.id || battle.battle_number} className="p-3 bg-slate-700/50 rounded-lg border-l-4 border-slate-500">
        {/* Battle Header - Updated based on outline */}
        <div className="flex items-start justify-between mb-2">
            <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-xs">
                    Battle #{battle.battle_number}
                </Badge>
                <span className="text-xs text-slate-400">
                    {new Date(battle.timestamp).toLocaleTimeString()}
                </span>
            </div>
            <Badge className={getOutcomeBadgeClass(battle.outcome)}>
                {battle.outcome}
            </Badge>
        </div>
        
        {/* Attack Details - Updated based on outline */}
        <div className="text-sm mb-3">
            <span className="text-blue-400 font-medium">{attackerName}</span>
            <span className="text-slate-400 mx-2">launched</span>
            <span className="text-amber-400">{battle.attack_type?.replace(/_/g, ' ')}</span>
            <span className="text-slate-400 mx-2">against</span>
            <span className="text-red-400 font-medium">{defenderName}</span>
        </div>

        {/* Resources Consumed - New Section */}
        {(battle.ammo_consumed > 0 || battle.gasoline_consumed > 0) && (
            <div className="mb-3 p-2 bg-slate-800/50 rounded text-xs">
                <div className="text-slate-400 mb-1">Resources Consumed:</div>
                <div className="flex gap-4">
                    {battle.ammo_consumed > 0 && (
                        <span className="text-amber-400">
                            Ammo: {battle.ammo_consumed.toLocaleString()}
                        </span>
                    )}
                    {battle.gasoline_consumed > 0 && (
                        <span className="text-blue-400">
                            Gasoline: {battle.gasoline_consumed.toLocaleString()}
                        </span>
                    )}
                </div>
            </div>
        )}

        {/* Power Comparison - Preserved from original */}
        <div className="flex items-center justify-between text-xs text-slate-400 mb-3">
          <div className="flex items-center gap-1">
            <span>Power: {battle.attacker_power?.toLocaleString()}</span>
            <span>vs</span>
            <span>{battle.defender_power?.toLocaleString()}</span>
          </div>
          <div className="flex items-center gap-1">
            <span>Roll: {battle.final_roll}</span>
          </div>
        </div>

        {/* Resistance Damage - Preserved from original */}
        {battle.resistance_damage > 0 && (
          <div className="flex items-center gap-2 text-sm mb-2">
            <TrendingDown className="w-4 h-4 text-red-400" />
            <span className="text-red-400">
              -{battle.resistance_damage.toFixed(1)} resistance
            </span>
          </div>
        )}

        {/* Casualties - Preserved from original */}
        {(battle.attacker_losses || battle.defender_losses) && (
          <div className="grid grid-cols-2 gap-4 text-xs">
            {battle.attacker_losses && Object.keys(battle.attacker_losses).length > 0 && (
              <div>
                <div className="text-slate-400 mb-1">Attacker Losses:</div>
                {Object.entries(battle.attacker_losses).map(([unit, count]) => (
                  count > 0 && (
                    <div key={unit} className="text-red-400 flex items-center gap-1">
                      <Users className="w-3 h-3" />
                      <span>{count.toLocaleString()} {unit}</span>
                    </div>
                  )
                ))}
              </div>
            )}
            
            {battle.defender_losses && Object.keys(battle.defender_losses).length > 0 && (
              <div>
                <div className="text-slate-400 mb-1">Defender Losses:</div>
                {Object.entries(battle.defender_losses).map(([unit, count]) => (
                  count > 0 && (
                    <div key={unit} className="text-green-400 flex items-center gap-1">
                      <Users className="w-3 h-3" />
                      <span>{count.toLocaleString()} {unit}</span>
                    </div>
                  )
                ))}
              </div>
            )}
          </div>
        )}

        {/* Loot - Preserved from original */}
        {battle.loot_gained > 0 && (
          <div className="flex items-center gap-2 text-sm mt-2">
            <Coins className="w-4 h-4 text-green-400" />
            <span className="text-green-400">
              +${battle.loot_gained.toLocaleString()} looted
            </span>
          </div>
        )}
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="w-8 h-8 animate-spin text-amber-400" />
      </div>
    );
  }

  if (!battleLogs || battleLogs.length === 0) {
    return (
      <div className="text-center py-8">
        <Swords className="w-12 h-12 text-slate-500 mx-auto mb-4" />
        <p className="text-slate-400">No battles have occurred yet.</p>
        <p className="text-sm text-slate-500 mt-2">Battle reports will appear here as the conflict unfolds.</p>
      </div>
    );
  }

  return (
    <ScrollArea className="h-full">
      <div className="space-y-4 pr-4">
        {battleLogs.map((log) => formatBattleEntry(log))}
      </div>
    </ScrollArea>
  );
}
