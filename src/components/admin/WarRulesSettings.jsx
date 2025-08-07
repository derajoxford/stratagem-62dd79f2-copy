import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Swords, DollarSign, Zap, Hourglass } from 'lucide-react';

const InputField = ({ label, name, value, onChange, type = "number", description, className = "", step, placeholder, min, max }) => (
    <div className="space-y-2">
        <Label htmlFor={name} className="text-slate-300">{label}</Label>
        <Input
            type={type}
            id={name}
            name={name}
            value={value === 0 ? '0' : (value || '')}
            onChange={(e) => onChange(name, e.target.type === 'number' ? (e.target.value === '' ? 0 : parseFloat(e.target.value) || 0) : e.target.value)}
            className={`bg-slate-700 border-slate-600 text-white ${className}`}
            step={step}
            placeholder={placeholder}
            min={min}
            max={max}
        />
        {description && <p className="text-xs text-slate-400">{description}</p>}
    </div>
);

export default function WarRulesSettings({ config, onUpdate }) {
    if (!config || !config.war_settings) return null;

    return (
        <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
            <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                    <Swords className="w-5 h-5 text-red-400" />
                    War Rules & Costs
                </CardTitle>
                <CardDescription>Configure war declaration costs, tactical points, resistance mechanics, and looting rules.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-8">
                {/* War Declaration & Basic Settings */}
                <div className="p-4 border border-slate-700 rounded-lg">
                    <h3 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
                        <DollarSign className="w-5 h-5 text-green-400" /> War Declaration & Initial Settings
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <InputField
                            label="War Declaration Cost ($)"
                            name="war_settings.war_declaration_cost"
                            value={config.war_settings?.war_declaration_cost}
                            onChange={onUpdate}
                            description="Dollar cost to declare war on another nation"
                        />
                        <InputField
                            label="Initial Resistance Points"
                            name="war_settings.initial_resistance"
                            value={config.war_settings?.initial_resistance}
                            onChange={onUpdate}
                            description="Starting resistance for both nations when war begins"
                        />
                    </div>
                </div>

                {/* Concurrent War Limits */}
                <div className="p-4 border border-slate-700 rounded-lg">
                    <h3 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
                        <Swords className="w-5 h-5 text-orange-400" /> Concurrent War Limits
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <InputField
                            label="Max Offensive Wars"
                            name="war_settings.max_offensive_wars"
                            value={config.war_settings?.max_offensive_wars}
                            onChange={onUpdate}
                            description="Maximum number of wars a nation can be the attacker in simultaneously"
                        />
                        <InputField
                            label="Max Defensive Wars"
                            name="war_settings.max_defensive_wars"
                            value={config.war_settings?.max_defensive_wars}
                            onChange={onUpdate}
                            description="Maximum number of wars a nation can be defending in simultaneously"
                        />
                    </div>
                </div>

                {/* Tactical Points System */}
                <div className="p-4 border border-slate-700 rounded-lg">
                    <h3 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
                        <Zap className="w-5 h-5 text-amber-400" /> Tactical Points & Cooldowns
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <InputField
                            label="Initial Tactical Points"
                            name="war_settings.tactical_points_on_war_start"
                            value={config.war_settings?.tactical_points_on_war_start}
                            onChange={onUpdate}
                            description="Tactical points given to both nations when war begins"
                        />
                        <InputField
                            label="Tactical Points Per Turn"
                            name="war_settings.tactical_points_per_turn"
                            value={config.war_settings?.tactical_points_per_turn}
                            onChange={onUpdate}
                            description="Tactical points gained each turn during war"
                        />
                        <InputField
                            label="Max Tactical Points"
                            name="war_settings.max_tactical_points"
                            value={config.war_settings?.max_tactical_points}
                            onChange={onUpdate}
                            description="Maximum tactical points a nation can hold during war"
                        />
                        <InputField
                            label="Action Cooldown (s)"
                            name="war_settings.combat_action_cooldown_seconds"
                            value={config.war_settings?.combat_action_cooldown_seconds}
                            onChange={onUpdate}
                            description="Seconds between attacks."
                        />
                    </div>
                </div>

                {/* Action Point Costs */}
                <div className="p-4 border border-slate-700 rounded-lg">
                    <h3 className="text-lg font-semibold text-white mb-4">Combat Action Costs (Tactical Points)</h3>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                        <InputField
                            label="Ground Battle"
                            name="war_settings.action_point_costs.ground_battle"
                            value={config.war_settings?.action_point_costs?.ground_battle}
                            onChange={onUpdate}
                        />
                        <InputField
                            label="Air Strike"
                            name="war_settings.action_point_costs.air_strike"
                            value={config.war_settings?.action_point_costs?.air_strike}
                            onChange={onUpdate}
                        />
                        <InputField
                            label="Naval Battle"
                            name="war_settings.action_point_costs.naval_battle"
                            value={config.war_settings?.action_point_costs?.naval_battle}
                            onChange={onUpdate}
                        />
                        <InputField
                            label="Bombardment"
                            name="war_settings.action_point_costs.bombardment"
                            value={config.war_settings?.action_point_costs?.bombardment}
                            onChange={onUpdate}
                        />
                        <InputField
                            label="Nuclear Strike"
                            name="war_settings.action_point_costs.nuclear_strike"
                            value={config.war_settings?.action_point_costs?.nuclear_strike}
                            onChange={onUpdate}
                        />
                    </div>
                </div>

                {/* Looting System Configuration */}
                <div className="p-4 border border-slate-700 rounded-lg">
                    <h3 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
                        <DollarSign className="w-5 h-5 text-amber-400" /> Looting System Configuration
                    </h3>
                    
                    {/* Per-Battle Loot Settings */}
                    <div className="mb-6 p-3 bg-slate-700/30 rounded-lg">
                        <h4 className="font-medium text-white mb-3">Per-Battle Loot Settings</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <InputField
                                label="Per-Battle Loot Cap (%)"
                                name="war_settings.loot_cap_percent"
                                value={(config.war_settings?.loot_cap_percent || 0.05) * 100}
                                onChange={(name, value) => onUpdate('war_settings.loot_cap_percent', parseFloat(value) / 100 || 0)}
                                description="Max % of defender's treasury looted per eligible battle"
                                min="0"
                                max="100"
                                step="0.1"
                            />
                            <div className="space-y-2">
                                <Label className="text-slate-300">Eligible Attack Types</Label>
                                <div className="grid grid-cols-2 gap-2 text-sm">
                                    {['ground_battle', 'air_strike', 'naval_battle', 'bombardment', 'nuclear_strike'].map(attackType => (
                                        <label key={attackType} className="flex items-center space-x-2">
                                            <input
                                                type="checkbox"
                                                checked={config.war_settings?.per_battle_loot_eligible_attack_types?.includes(attackType) || false}
                                                onChange={(e) => {
                                                    const currentTypes = config.war_settings?.per_battle_loot_eligible_attack_types || [];
                                                    const newTypes = e.target.checked 
                                                        ? [...currentTypes, attackType]
                                                        : currentTypes.filter(t => t !== attackType);
                                                    onUpdate('war_settings.per_battle_loot_eligible_attack_types', newTypes);
                                                }}
                                                className="rounded"
                                            />
                                            <span className="text-slate-300 capitalize">{attackType.replace('_', ' ')}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* War Victory Loot Settings */}
                    <div className="p-3 bg-slate-700/30 rounded-lg">
                        <h4 className="font-medium text-white mb-3">War Victory Loot Settings</h4>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <InputField
                                label="Nation Cash Loot Max (%)"
                                name="war_settings.war_victory_nation_cash_loot_max_percent"
                                value={(config.war_settings?.war_victory_nation_cash_loot_max_percent || 0.15) * 100}
                                onChange={(name, value) => onUpdate('war_settings.war_victory_nation_cash_loot_max_percent', parseFloat(value) / 100 || 0)}
                                description="Max % of losing nation's cash winner can loot"
                                min="0"
                                max="100"
                                step="0.1"
                            />
                            <InputField
                                label="Nation Resource Loot Max (%)"
                                name="war_settings.war_victory_nation_resource_loot_max_percent"
                                value={(config.war_settings?.war_victory_nation_resource_loot_max_percent || 0.10) * 100}
                                onChange={(name, value) => onUpdate('war_settings.war_victory_nation_resource_loot_max_percent', parseFloat(value) / 100 || 0)}
                                description="Max % of each losing nation resource winner can loot"
                                min="0"
                                max="100"
                                step="0.1"
                            />
                            <InputField
                                label="Alliance Bank Loot Max (%)"
                                name="war_settings.war_victory_alliance_bank_loot_max_percent"
                                value={(config.war_settings?.war_victory_alliance_bank_loot_max_percent || 0.05) * 100}
                                onChange={(name, value) => onUpdate('war_settings.war_victory_alliance_bank_loot_max_percent', parseFloat(value) / 100 || 0)}
                                description="Max % of losing alliance's bank winner can loot"
                                min="0"
                                max="100"
                                step="0.1"
                            />
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}