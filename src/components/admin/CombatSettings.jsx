import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Target, Shield, Skull, HeartCrack, Crosshair, Bomb, Zap } from 'lucide-react';

const InputField = ({ label, name, value, onChange, type = "number", description, step = "0.1" }) => (
    <div className="space-y-2">
        <Label htmlFor={name} className="text-sm font-medium text-slate-300">{label}</Label>
        <Input
            id={name}
            name={name}
            type={type}
            value={value || ''}
            step={step}
            onChange={e => {
                const val = type === "number" ? (e.target.value === '' ? 0 : parseFloat(e.target.value)) : e.target.value;
                onChange(name, val);
            }}
            className="bg-slate-700 border-slate-600 text-white"
        />
        {description && <p className="text-xs text-slate-400">{description}</p>}
    </div>
);

const SuccessLevelEditor = ({ attackType, config, onUpdate }) => {
    const successLevels = config?.war_settings?.[attackType]?.success_levels || [];

    const handleLevelChange = (index, field, value) => {
        const newLevels = [...successLevels];
        const numValue = parseFloat(value) || 0;
        newLevels[index] = { ...newLevels[index], [field]: numValue };
        onUpdate(`war_settings.${attackType}.success_levels`, newLevels);
    };
    
    return (
        <div className="space-y-4">
            {successLevels.map((level, index) => (
                <div key={index} className="p-3 bg-slate-700/50 rounded-lg">
                    <p className="text-md font-semibold text-amber-400 mb-2">{level.name}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <InputField
                            label="Min Roll"
                            name={`min_roll_${index}`}
                            value={level.min_roll || 0}
                            onChange={(name, val) => handleLevelChange(index, 'min_roll', val)}
                            step="1"
                            description="Minimum dice roll for this outcome."
                        />
                        <InputField
                            label="Max Roll"
                            name={`max_roll_${index}`}
                            value={level.max_roll || 0}
                            onChange={(name, val) => handleLevelChange(index, 'max_roll', val)}
                            step="1"
                            description="Maximum dice roll for this outcome."
                        />
                        <InputField
                            label="Multiplier"
                            name={`multiplier_${index}`}
                            value={level.multiplier || 0}
                            onChange={(name, val) => handleLevelChange(index, 'multiplier', val)}
                            step="0.1"
                            description="Effectiveness multiplier for this outcome."
                        />
                    </div>
                </div>
            ))}
        </div>
    );
};

export default function CombatSettings({ config, onUpdate }) {
    if (!config || !config.war_settings) {
        return <div>Loading combat settings...</div>;
    }

    const { war_settings } = config;
    const combatStrengths = war_settings.unit_combat_strengths || {};
    const damageSettings = war_settings.damage_settings || {};
    const maxResistanceDamage = war_settings.max_resistance_damage_per_attack || {};

    const handleUpdate = (path, value) => {
        // Ensure numerical values are properly converted
        const numValue = typeof value === 'string' && value !== '' ? parseFloat(value) : (value || 0);
        onUpdate(path, numValue);
    };

    return (
        <Tabs defaultValue="damage" className="w-full">
            <TabsList className="grid w-full grid-cols-3 bg-slate-800/80">
                <TabsTrigger value="damage"><Skull className="w-4 h-4 mr-2" />Damage & Caps</TabsTrigger>
                <TabsTrigger value="strengths"><Shield className="w-4 h-4 mr-2" />Unit Strengths</TabsTrigger>
                <TabsTrigger value="outcomes"><Crosshair className="w-4 h-4 mr-2" />Battle Outcomes</TabsTrigger>
            </TabsList>
            
            <TabsContent value="damage" className="mt-6 space-y-6">
                {/* RESISTANCE DAMAGE CAPS - THE CRITICAL SETTING */}
                <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
                    <CardHeader>
                        <CardTitle className="text-white flex items-center gap-2">
                            <Target className="w-5 h-5 text-red-400" />
                            Maximum Resistance Damage Per Attack
                        </CardTitle>
                        <CardDescription>
                            <strong>Critical balancing setting:</strong> Limits how much resistance can be reduced per strike type. This controls war pacing and prevents conflicts from ending too quickly.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        <InputField 
                            label="Ground Battle" 
                            name="war_settings.max_resistance_damage_per_attack.ground_battle" 
                            value={maxResistanceDamage.ground_battle || 3} 
                            onChange={handleUpdate} 
                            description="Max resistance reduction from ground attacks."
                        />
                        <InputField 
                            label="Air Strike" 
                            name="war_settings.max_resistance_damage_per_attack.air_strike" 
                            value={maxResistanceDamage.air_strike || 4} 
                            onChange={handleUpdate} 
                            description="Max resistance reduction from air strikes."
                        />
                        <InputField 
                            label="Naval Battle" 
                            name="war_settings.max_resistance_damage_per_attack.naval_battle" 
                            value={maxResistanceDamage.naval_battle || 5} 
                            onChange={handleUpdate} 
                            description="Max resistance reduction from naval attacks."
                        />
                        <InputField 
                            label="Bombardment" 
                            name="war_settings.max_resistance_damage_per_attack.bombardment" 
                            value={maxResistanceDamage.bombardment || 7} 
                            onChange={handleUpdate} 
                            description="Max resistance reduction from bombardments."
                        />
                        <InputField 
                            label="Nuclear Strike" 
                            name="war_settings.max_resistance_damage_per_attack.nuclear_strike" 
                            value={maxResistanceDamage.nuclear_strike || 14} 
                            onChange={handleUpdate} 
                            description="Max resistance reduction from nuclear weapons."
                        />
                    </CardContent>
                </Card>

                {/* INFRASTRUCTURE & CIVILIAN DAMAGE */}
                <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
                    <CardHeader>
                        <CardTitle className="text-white">Infrastructure & Civilian Damage Ranges</CardTitle>
                        <CardDescription>Configure the range of collateral damage caused by different attack types.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div>
                            <h4 className="text-lg font-semibold text-amber-400 mb-4">Infrastructure Damage (% per attack)</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                                {['ground_battle', 'air_strike', 'naval_battle', 'bombardment', 'nuclear_strike'].map(attackType => {
                                    const damage = damageSettings.infrastructure_damage_ranges?.[attackType] || {};
                                    return (
                                        <div key={attackType} className="space-y-3">
                                            <h5 className="font-medium text-white capitalize">{attackType.replace('_', ' ')}</h5>
                                            <InputField
                                                label="Min %"
                                                name={`war_settings.damage_settings.infrastructure_damage_ranges.${attackType}.min`}
                                                value={damage.min || 0}
                                                onChange={handleUpdate}
                                                step="0.1"
                                            />
                                            <InputField
                                                label="Max %"
                                                name={`war_settings.damage_settings.infrastructure_damage_ranges.${attackType}.max`}
                                                value={damage.max || 0}
                                                onChange={handleUpdate}
                                                step="0.1"
                                            />
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        <div>
                            <h4 className="text-lg font-semibold text-amber-400 mb-4">Civilian Casualties (per attack)</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                                {['ground_battle', 'air_strike', 'naval_battle', 'bombardment', 'nuclear_strike'].map(attackType => {
                                    const casualties = damageSettings.civilian_casualty_ranges?.[attackType] || {};
                                    return (
                                        <div key={attackType} className="space-y-3">
                                            <h5 className="font-medium text-white capitalize">{attackType.replace('_', ' ')}</h5>
                                            <InputField
                                                label="Min"
                                                name={`war_settings.damage_settings.civilian_casualty_ranges.${attackType}.min`}
                                                value={casualties.min || 0}
                                                onChange={handleUpdate}
                                                step="1"
                                            />
                                            <InputField
                                                label="Max"
                                                name={`war_settings.damage_settings.civilian_casualty_ranges.${attackType}.max`}
                                                value={casualties.max || 0}
                                                onChange={handleUpdate}
                                                step="1"
                                            />
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </TabsContent>
            
            <TabsContent value="strengths" className="mt-6">
                <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
                    <CardHeader>
                        <CardTitle className="text-white">Unit Combat Strengths</CardTitle>
                        <CardDescription>Define the base combat power of each military unit. This is a primary factor in battle calculations.</CardDescription>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        <InputField 
                            label="Soldiers" 
                            name="war_settings.unit_combat_strengths.soldiers" 
                            value={combatStrengths.soldiers || 1} 
                            onChange={handleUpdate} 
                            description="Combat power per soldier."
                        />
                        <InputField 
                            label="Tanks" 
                            name="war_settings.unit_combat_strengths.tanks" 
                            value={combatStrengths.tanks || 15} 
                            onChange={handleUpdate} 
                            description="Combat power per tank."
                        />
                        <InputField 
                            label="Aircraft" 
                            name="war_settings.unit_combat_strengths.aircraft" 
                            value={combatStrengths.aircraft || 25} 
                            onChange={handleUpdate} 
                            description="Combat power per aircraft."
                        />
                        <InputField 
                            label="Warships" 
                            name="war_settings.unit_combat_strengths.warships" 
                            value={combatStrengths.warships || 40} 
                            onChange={handleUpdate} 
                            description="Combat power per warship."
                        />
                        <InputField 
                            label="Conventional Bombs" 
                            name="war_settings.unit_combat_strengths.conventional_bombs" 
                            value={combatStrengths.conventional_bombs || 100} 
                            onChange={handleUpdate} 
                            description="Combat power per bomb."
                        />
                        <InputField 
                            label="Nuclear Weapons" 
                            name="war_settings.unit_combat_strengths.nuclear_weapons" 
                            value={combatStrengths.nuclear_weapons || 1000} 
                            onChange={handleUpdate} 
                            description="Combat power per nuke."
                        />
                    </CardContent>
                </Card>
            </TabsContent>

            <TabsContent value="outcomes" className="mt-6">
                <div className="space-y-6">
                    {['ground_battle', 'air_strike', 'naval_battle', 'bombardment', 'nuclear_strike'].map(attackType => (
                        <Card key={attackType} className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
                            <CardHeader>
                                <CardTitle className="text-white capitalize flex items-center gap-2">
                                    <Crosshair className="w-5 h-5 text-amber-400" />
                                    {attackType.replace('_', ' ')} Success Levels
                                </CardTitle>
                                <CardDescription>Configure the possible outcomes and their effectiveness multipliers for {attackType.replace('_', ' ')} attacks.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <SuccessLevelEditor 
                                    attackType={attackType} 
                                    config={config} 
                                    onUpdate={onUpdate}
                                />
                            </CardContent>
                        </Card>
                    ))}
                </div>
            </TabsContent>
        </Tabs>
    );
}