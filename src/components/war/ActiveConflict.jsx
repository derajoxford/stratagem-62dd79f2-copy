
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { War, Nation, Military, City } from "@/api/entities";
import BattleLog from "./BattleLog";
import { 
  Swords, 
  Target, 
  Shield, 
  Users, 
  Truck, 
  Plane, 
  Ship, 
  Bomb, 
  Zap as NuclearIcon,
  Crosshair,
  Hourglass
} from "lucide-react";

const attackOptions = [
    { type: 'ground_battle', label: 'Ground Battle', icon: Users, units: ['soldiers', 'tanks'] },
    { type: 'air_strike', label: 'Air Strike', icon: Plane, units: ['aircraft'] },
    { type: 'naval_battle', label: 'Naval Battle', icon: Ship, units: ['warships'] },
    { type: 'bombardment', label: 'Bombardment', icon: Bomb, units: ['conventional_bombs'] },
    { type: 'nuclear_strike', label: 'Nuclear Strike', icon: NuclearIcon, units: ['nuclear_weapons'] },
];

export default function ActiveConflict({ war, myNation, myMilitary, allNations, gameConfig, onUpdate }) {
    const [opponentNation, setOpponentNation] = useState(null);
    const [opponentMilitary, setOpponentMilitary] = useState(null);
    const [isAttacking, setIsAttacking] = useState(false);

    const isAttacker = war.attacker_nation_id === myNation.id;
    const opponentId = isAttacker ? war.defender_nation_id : war.attacker_nation_id;

    useEffect(() => {
        const fetchOpponentData = async () => {
            const opponent = allNations.find(n => n.id === opponentId);
            setOpponentNation(opponent);
            if (opponent) {
                try {
                    const militaryData = await Military.filter({ nation_id: opponent.id });
                    setOpponentMilitary(militaryData[0] || null);
                } catch (e) {
                    console.error("Failed to fetch opponent military data:", e);
                    setOpponentMilitary(null);
                }
            }
        };
        if (allNations.length > 0 && opponentId) {
            fetchOpponentData();
        }
    }, [opponentId, allNations]);

    const handleAttack = async (attackType) => {
        const attackDetails = attackOptions.find(opt => opt.type === attackType);
        if (myNation.action_points < 1 || !opponentNation || !gameConfig?.war_settings || !myMilitary || !opponentMilitary || !attackDetails) return;
        
        // FIX: Use a default empty object if a specific attack config is not found.
        // This prevents crashes if the admin hasn't configured all attack types.
        // The attack will proceed but have no effect, which is better than an error.
        const attackConfig = gameConfig.war_settings[attackType] || {};

        setIsAttacking(true);
        let logEntry = {
            turn: gameConfig?.current_turn_number || war.battle_log.length + 1,
            action: `${myNation.name} launched a ${attackType.replace(/_/g, ' ')} against ${opponentNation.name}.`,
            outcome: "",
            timestamp: new Date().toISOString()
        };
        const outcomes = [];
        const updatePromises = [];

        try {
            // 1. Resistance Damage
            const resistanceDamage = (attackConfig.min_damage || 0) + Math.random() * ((attackConfig.max_damage || 0) - (attackConfig.min_damage || 0));
            const targetResistanceField = isAttacker ? 'defender_resistance_points' : 'attacker_resistance_points';
            const newResistance = Math.max(0, war[targetResistanceField] - resistanceDamage);
            if (resistanceDamage > 0) {
              outcomes.push(`Reduced enemy resistance by ${resistanceDamage.toFixed(2)}.`);
            }

            // 2. Collateral Damage (Civilians, Infrastructure)
            const civCasualties = Math.floor((attackConfig.min_civilian_casualties || 0) + Math.random() * ((attackConfig.max_civilian_casualties || 0) - (attackConfig.min_civilian_casualties || 0)));
            const infraDamage = Math.floor((attackConfig.min_infra_damage || 0) + Math.random() * ((attackConfig.max_infra_damage || 0) - (attackConfig.min_infra_damage || 0)));
            const improvementDamage = Math.floor((attackConfig.min_improvement_damage || 0) + Math.random() * ((attackConfig.max_improvement_damage || 0) - (attackConfig.min_improvement_damage || 0)));
            
            const opponentCities = await City.filter({ nation_id: opponentId });
            if (opponentCities.length > 0 && (civCasualties > 0 || infraDamage > 0 || improvementDamage > 0)) {
                const targetCity = opponentCities[Math.floor(Math.random() * opponentCities.length)];
                const cityUpdatePayload = {};
                if(civCasualties > 0) cityUpdatePayload.population = Math.max(0, targetCity.population - civCasualties);
                if(infraDamage > 0) cityUpdatePayload.infrastructure_slots = Math.max(0, targetCity.infrastructure_slots - infraDamage);
                if (improvementDamage > 0 && targetCity.infrastructure) {
                   const damagedInfra = { ...targetCity.infrastructure };
                   const existingBuildings = Object.keys(damagedInfra).filter(key => damagedInfra[key] > 0);
                   for (let i = 0; i < improvementDamage && existingBuildings.length > 0; i++) {
                       const buildingToDamageIndex = Math.floor(Math.random() * existingBuildings.length);
                       const buildingKey = existingBuildings[buildingToDamageIndex];
                       damagedInfra[buildingKey] = Math.max(0, damagedInfra[buildingKey] - 1);
                       if (damagedInfra[buildingKey] === 0) { existingBuildings.splice(buildingToDamageIndex, 1); }
                   }
                   cityUpdatePayload.infrastructure = damagedInfra;
                }
                updatePromises.push(City.update(targetCity.id, cityUpdatePayload));
                updatePromises.push(Nation.update(opponentId, { population: Math.max(0, opponentNation.population - civCasualties)}));
                if (civCasualties > 0 || improvementDamage > 0) {
                  outcomes.push(`Strike on ${targetCity.name} caused ${civCasualties.toLocaleString()} casualties and damaged ${improvementDamage} buildings.`);
                }
            }

            // 3. Unit Casualties
            const attackerCasualtyPercent = (attackConfig.min_attacker_casualties_percent || 0) + Math.random() * ((attackConfig.max_attacker_casualties_percent || 0) - (attackConfig.min_attacker_casualties_percent || 0));
            const defenderCasualtyPercent = (attackConfig.min_defender_casualties_percent || 0) + Math.random() * ((attackConfig.max_defender_casualties_percent || 0) - (attackConfig.min_defender_casualties_percent || 0));
            
            const attackerMilitaryUpdate = {};
            const defenderMilitaryUpdate = {};
            let attackerLosses = [];
            let defenderLosses = [];

            if (attackDetails.units && attackDetails.units.length > 0) {
                 attackDetails.units.forEach(unitType => {
                    const attackerUnitLoss = Math.floor((myMilitary[unitType] || 0) * (attackerCasualtyPercent / 100));
                    if (attackerUnitLoss > 0) {
                        attackerMilitaryUpdate[unitType] = Math.max(0, myMilitary[unitType] - attackerUnitLoss);
                        attackerLosses.push(`${attackerUnitLoss.toLocaleString()} ${unitType}`);
                    }
                    const defenderUnitLoss = Math.floor((opponentMilitary[unitType] || 0) * (defenderCasualtyPercent / 100));
                     if (defenderUnitLoss > 0) {
                        defenderMilitaryUpdate[unitType] = Math.max(0, opponentMilitary[unitType] - defenderUnitLoss);
                        defenderLosses.push(`${defenderUnitLoss.toLocaleString()} ${unitType}`);
                    }
                });

                if(Object.keys(attackerMilitaryUpdate).length > 0) {
                    updatePromises.push(Military.update(myMilitary.id, attackerMilitaryUpdate));
                    outcomes.push(`Attacker losses: ${attackerLosses.join(', ')}.`);
                }
                if(Object.keys(defenderMilitaryUpdate).length > 0) {
                    updatePromises.push(Military.update(opponentMilitary.id, defenderMilitaryUpdate));
                    outcomes.push(`Defender losses: ${defenderLosses.join(', ')}.`);
                }
            }
            
            // 4. Final Updates
            const warUpdatePayload = {
                [targetResistanceField]: newResistance,
                battle_log: [...(war.battle_log || []), {...logEntry, outcome: outcomes.join(' ')}]
            };
            if (newResistance <= 0) {
                warUpdatePayload.status = isAttacker ? 'attacker_victory' : 'defender_victory';
            }
            updatePromises.push(War.update(war.id, warUpdatePayload));
            updatePromises.push(Nation.update(myNation.id, { action_points: myNation.action_points - 1 }));

            await Promise.all(updatePromises);
            onUpdate();
        } catch (error) {
            console.error("Error performing attack:", error);
        }
        setIsAttacking(false);
    };
    
    if (!opponentNation || !gameConfig) {
        return <div className="text-center text-slate-400 p-8"><Hourglass className="animate-spin w-8 h-8 mx-auto" /></div>;
    }

    const initialResistance = gameConfig?.war_settings?.initial_resistance || 25;

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
                <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
                    <CardHeader>
                        <CardTitle className="text-white text-2xl">War Front: {war.war_name}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div className="flex justify-around items-center text-center">
                            <div>
                                <h3 className="text-xl font-bold text-green-400">{myNation.name}</h3>
                                <p className="text-sm text-slate-400">{isAttacker ? 'Attacker' : 'Defender'}</p>
                            </div>
                            <Swords className="w-10 h-10 text-slate-500" />
                            <div>
                                <h3 className="text-xl font-bold text-red-400">{opponentNation.name}</h3>
                                <p className="text-sm text-slate-400">{isAttacker ? 'Defender' : 'Attacker'}</p>
                            </div>
                        </div>
                        
                        <div className="space-y-4">
                            <div>
                                <div className="flex justify-between items-center mb-2">
                                    <span className="text-slate-300">{myNation.name}'s Resistance</span>
                                    <span className="text-white font-bold">
                                        {(isAttacker ? war.attacker_resistance_points : war.defender_resistance_points).toFixed(2)} / {initialResistance}
                                    </span>
                                </div>
                                <Progress 
                                    value={((isAttacker ? war.attacker_resistance_points : war.defender_resistance_points) / initialResistance) * 100} 
                                    className="h-4 bg-slate-700" 
                                    indicatorClassName="bg-gradient-to-r from-green-600 to-green-400"
                                />
                            </div>
                            
                            <div>
                                <div className="flex justify-between items-center mb-2">
                                    <span className="text-slate-300">{opponentNation.name}'s Resistance</span>
                                    <span className="text-white font-bold">
                                        {(isAttacker ? war.defender_resistance_points : war.attacker_resistance_points).toFixed(2)} / {initialResistance}
                                    </span>
                                </div>
                                <Progress 
                                    value={((isAttacker ? war.defender_resistance_points : war.attacker_resistance_points) / initialResistance) * 100} 
                                    className="h-4 bg-slate-700" 
                                    indicatorClassName="bg-gradient-to-r from-red-600 to-red-400"
                                />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
                    <CardHeader>
                        <CardTitle className="text-white flex items-center gap-2">
                            <Crosshair className="w-5 h-5 text-amber-400"/>
                            Military Operations
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                         <div className="flex items-center justify-between mb-4 p-3 bg-slate-700/50 rounded-lg">
                            <span className="text-slate-300">Military Action Points</span>
                            <Badge className="text-lg bg-amber-500/20 text-amber-400">{myNation.action_points}</Badge>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {attackOptions.map(opt => (
                                <Button 
                                    key={opt.type} 
                                    onClick={() => handleAttack(opt.type)} 
                                    disabled={isAttacking || myNation.action_points < 1} 
                                    className="flex flex-col h-24 p-2 justify-center items-center bg-slate-700 hover:bg-slate-600 border border-slate-600"
                                >
                                    <opt.icon className="w-8 h-8 mb-2" />
                                    <span>{opt.label}</span>
                                </Button>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            </div>
            
            <div className="space-y-6">
                <BattleLog logs={war.battle_log} />
            </div>
        </div>
    );
}
