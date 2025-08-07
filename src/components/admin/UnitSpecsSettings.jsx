import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Shield, Coins, Droplets, Zap, AlertTriangle } from "lucide-react";

const InputField = ({ label, name, value, onChange, type = "number", description, step = "any", min, max }) => (
    <div className="space-y-2">
        <Label htmlFor={name} className="text-slate-300">{label}</Label>
        <Input
            type={type}
            id={name}
            name={name}
            value={value === 0 ? '0' : (value || '')}
            onChange={(e) => {
                const val = e.target.type === 'number' ? (e.target.value === '' ? null : parseFloat(e.target.value) || 0) : e.target.value;
                onChange(name, val);
            }}
            className="bg-slate-700 border-slate-600 text-white"
            step={step}
            min={min}
            max={max}
        />
        {description && <p className="text-xs text-slate-400">{description}</p>}
    </div>
);

export default function UnitSpecsSettings({ config, onUpdate }) {
    if (!config || !config.war_settings) return null;

    const unitTypes = ['soldiers', 'tanks', 'aircraft', 'warships'];
    const bombTypes = ['conventional_bombs', 'nuclear_weapons'];
    const allUnitTypes = [...unitTypes, ...bombTypes];

    const resourceTypes = [
        'oil', 'gasoline', 'iron', 'steel', 'aluminum', 'coal', 'uranium', 
        'food', 'gold', 'bauxite', 'copper', 'diamonds', 'wood', 'ammo'
    ];

    const getUnitDisplayName = (unit) => {
        return unit.replace(/_/g, ' ').split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
    };

    const ensureUnitCostStructure = (unit) => {
        const cost = config[`${unit}_cost`];
        if (!cost || typeof cost !== 'object') {
            return { money: 0, resources: {} };
        }
        return {
            money: cost.money || 0,
            resources: cost.resources || {}
        };
    };

    return (
        <div className="space-y-6">
            <Card className="bg-slate-800/80 border-slate-700">
                <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                        <Coins className="w-5 h-5 text-amber-400" />
                        Unit Recruitment Costs
                    </CardTitle>
                    <CardDescription>
                        Configure both monetary and resource costs for recruiting each unit type.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    {allUnitTypes.map(unit => {
                        const unitCost = ensureUnitCostStructure(unit);
                        return (
                            <div key={unit} className="p-4 border border-slate-700 rounded-lg">
                                <h3 className="text-lg font-semibold text-white mb-4">{getUnitDisplayName(unit)}</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <h4 className="text-md font-medium text-amber-400 mb-2">Monetary Cost</h4>
                                        <InputField 
                                            label={`Cost ($)`} 
                                            name={`${unit}_cost.money`} 
                                            value={unitCost.money}
                                            onChange={onUpdate}
                                        />
                                    </div>
                                    <div>
                                        <h4 className="text-md font-medium text-blue-400 mb-2">Resource Costs</h4>
                                        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
                                            {resourceTypes.map(resource => (
                                                <InputField
                                                    key={resource}
                                                    label={resource.charAt(0).toUpperCase() + resource.slice(1)}
                                                    name={`${unit}_cost.resources.${resource}`}
                                                    value={unitCost.resources[resource] || 0}
                                                    onChange={onUpdate}
                                                />
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </CardContent>
            </Card>

            <Card className="bg-slate-800/80 border-slate-700">
                <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                        <Droplets className="w-5 h-5 text-red-400" />
                        Combat Resource Consumption (Attacker)
                    </CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-4 p-4 bg-slate-700/50 rounded-lg">
                        <h3 className="font-semibold text-white flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-yellow-400" />Ammunition Consumption</h3>
                        {unitTypes.map(unit => (
                            <InputField key={`ammo-${unit}`} label={`${unit.charAt(0).toUpperCase() + unit.slice(1)} (per unit)`} name={`war_settings.ammo_consumption_rates.${unit}`} value={config.war_settings?.ammo_consumption_rates?.[unit]} onChange={onUpdate} step="any" />
                        ))}
                    </div>
                    <div className="space-y-4 p-4 bg-slate-700/50 rounded-lg">
                        <h3 className="font-semibold text-white flex items-center gap-2"><Zap className="w-4 h-4 text-blue-400" />Gasoline Consumption</h3>
                        {unitTypes.filter(u => u !== 'soldiers').map(unit => (
                            <InputField key={`gas-${unit}`} label={`${unit.charAt(0).toUpperCase() + unit.slice(1)} (per unit)`} name={`war_settings.gasoline_consumption_rates.${unit}`} value={config.war_settings?.gasoline_consumption_rates?.[unit]} onChange={onUpdate} step="any" />
                        ))}
                    </div>
                </CardContent>
            </Card>

            <Card className="bg-slate-800/80 border-slate-700">
                <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                        <Shield className="w-5 h-5 text-cyan-400" />
                        Combat Resource Consumption (Defender)
                    </CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-4 p-4 bg-slate-700/50 rounded-lg">
                        <h3 className="font-semibold text-white flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-yellow-400" />Defender Ammunition Consumption</h3>
                        {unitTypes.map(unit => (
                            <InputField key={`def-ammo-${unit}`} label={`${unit.charAt(0).toUpperCase() + unit.slice(1)} (per unit)`} name={`war_settings.ammo_effectiveness_settings.defender_ammo_consumption_rates.${unit}`} value={config.war_settings?.ammo_effectiveness_settings?.defender_ammo_consumption_rates?.[unit]} onChange={onUpdate} step="any" />
                        ))}
                    </div>
                    <div className="space-y-4 p-4 bg-slate-700/50 rounded-lg">
                        <h3 className="font-semibold text-white flex items-center gap-2"><Zap className="w-4 h-4 text-blue-400" />Defender Gasoline Consumption</h3>
                        {unitTypes.filter(u => u !== 'soldiers').map(unit => (
                            <InputField key={`def-gas-${unit}`} label={`${unit.charAt(0).toUpperCase() + unit.slice(1)} (per unit)`} name={`war_settings.gasoline_effectiveness_settings.defender_gasoline_consumption_rates.${unit}`} value={config.war_settings?.gasoline_effectiveness_settings?.defender_gasoline_consumption_rates?.[unit]} onChange={onUpdate} step="any" />
                        ))}
                    </div>
                </CardContent>
            </Card>

            <Card className="bg-slate-800/80 border-slate-700">
                <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                        <AlertTriangle className="w-5 h-5 text-orange-400" />
                        Resource Shortage Penalties
                    </Title>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-4 p-4 bg-slate-700/50 rounded-lg">
                        <h3 className="font-semibold text-white">Ammunition Penalty</h3>
                        <InputField label="Effectiveness Reduction (%)" name="war_settings.ammo_effectiveness_settings.insufficient_ammo_penalty_percent" value={config.war_settings?.ammo_effectiveness_settings?.insufficient_ammo_penalty_percent} onChange={onUpdate} min="0" max="100" step="1" />
                    </div>
                    <div className="space-y-4 p-4 bg-slate-700/50 rounded-lg">
                        <h3 className="font-semibold text-white">Gasoline Penalty</h3>
                        <InputField label="Effectiveness Reduction (%)" name="war_settings.gasoline_effectiveness_settings.insufficient_gasoline_penalty_percent" value={config.war_settings?.gasoline_effectiveness_settings?.insufficient_gasoline_penalty_percent} onChange={onUpdate} min="0" max="100" step="1" />
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}