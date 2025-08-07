
import React, { useState, useEffect, useCallback } from "react";
import { Settings, SlidersHorizontal, AlertTriangle, CheckCircle, Shield, Users, Coins, Zap, Swords, Wrench, Factory, Droplets, Leaf, University, HeartPulse, Building, Gem, Anchor, Crosshair, Atom, Globe, Loader2, Save, ShieldOff, Package, Play, Store, Database, Target } from "lucide-react";
import { GameConfig, GameState, User, Nation, Alliance } from "@/api/entities";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";

import GeneralSettings from "../components/admin/GeneralSettings";
import WarRulesSettings from "../components/admin/WarRulesSettings";
import UnitSpecsSettings from "../components/admin/UnitSpecsSettings";
import RefinedResourceSettings from "../components/admin/RefinedResourceSettings";
import PowerPlantSettings from "../components/admin/PowerPlantSettings";
import CombatSettings from "../components/admin/CombatSettings";
import ManualTurnProcessor from "../components/admin/ManualTurnProcessor";
import NationManagement from "../components/admin/NationManagement";
import UserManagement from "../components/admin/UserManagement";
import AllianceManagement from "../components/admin/AllianceManagement";
import MarketplaceManagement from "../components/admin/MarketplaceManagement";
import DatabaseReset from "../components/admin/DatabaseReset";

// Helper function to deeply merge configs - FIXED VERSION
const deepMergeWithDefaults = (defaults, loaded) => {
    if (!loaded || typeof loaded !== 'object') return defaults;
    if (!defaults || typeof defaults !== 'object') return loaded;
    
    const result = { ...defaults };
    
    for (const key in loaded) {
        if (loaded.hasOwnProperty(key)) {
            const defaultValue = defaults[key];
            const loadedValue = loaded[key];
            
            // Critical fix: If the default expects an object but loaded has a primitive,
            // use the default structure and try to preserve the loaded value in the appropriate field
            if (typeof defaultValue === 'object' && defaultValue !== null && !Array.isArray(defaultValue) &&
                typeof loadedValue !== 'object') {
                
                // Special case for unit costs: if default has {money, resources} structure
                // and loaded is a number, put the number in the money field
                if (key.endsWith('_cost') && typeof loadedValue === 'number' && 
                    defaultValue.hasOwnProperty('money') && defaultValue.hasOwnProperty('resources')) {
                    result[key] = {
                        money: loadedValue,
                        resources: defaultValue.resources || {}
                    };
                } else {
                    // For other mismatched structures, use the default
                    result[key] = defaultValue;
                }
            }
            // Normal case: both are objects, merge recursively
            else if (typeof loadedValue === 'object' && loadedValue !== null && !Array.isArray(loadedValue) &&
                     typeof defaultValue === 'object' && defaultValue !== null && !Array.isArray(defaultValue)) {
                result[key] = deepMergeWithDefaults(defaultValue, loadedValue);
            }
            // Normal case: compatible types, use loaded value
            else {
                result[key] = loadedValue;
            }
        }
    }
    
    return result;
};

// COMPLETE default config with ALL possible settings - ensuring nothing goes missing
const defaultGameConfig = {
    turn_duration_minutes: 60,
    market_ticker_speed_seconds: 30,
    city_creation_base_cost: 500000,
    city_creation_scaling_factor: 1.5,
    infrastructure_cost_per_point: 1000,
    infrastructure_scaling_factor: 1.02,
    improvement_sell_percentage: 75,
    land_sell_percentage: 50,
    infrastructure_sell_percentage: 50,
    soldiers_cost: {
        money: 1000,
        resources: {
            oil: 0, gasoline: 0, iron: 0, steel: 1, aluminum: 0, coal: 0, uranium: 0,
            food: 0, gold: 0, bauxite: 0, copper: 0, diamonds: 0, wood: 0, ammo: 0
        }
    },
    tanks_cost: {
        money: 50000,
        resources: {
            oil: 0, gasoline: 0, iron: 0, steel: 10, aluminum: 5, coal: 0, uranium: 0,
            food: 0, gold: 0, bauxite: 0, copper: 0, diamonds: 0, wood: 0, ammo: 0
        }
    },
    aircraft_cost: {
        money: 100000,
        resources: {
            oil: 0, gasoline: 0, iron: 0, steel: 20, aluminum: 15, coal: 0, uranium: 0,
            food: 0, gold: 0, bauxite: 0, copper: 5, diamonds: 0, wood: 0, ammo: 0
        }
    },
    warships_cost: {
        money: 200000,
        resources: {
            oil: 0, gasoline: 0, iron: 0, steel: 50, aluminum: 25, coal: 0, uranium: 0,
            food: 0, gold: 0, bauxite: 0, copper: 10, diamonds: 0, wood: 0, ammo: 0
        }
    },
    conventional_bombs_cost: {
        money: 25000,
        resources: {
            oil: 0, gasoline: 0, iron: 0, steel: 5, aluminum: 0, coal: 0, uranium: 2,
            food: 0, gold: 0, bauxite: 0, copper: 0, diamonds: 0, wood: 0, ammo: 0
        }
    },
    nuclear_weapons_cost: {
        money: 10000000,
        resources: {
            oil: 0, gasoline: 0, iron: 0, steel: 100, aluminum: 50, coal: 0, uranium: 50,
            food: 0, gold: 0, bauxite: 0, copper: 0, diamonds: 0, wood: 0, ammo: 0
        }
    },
    resource_production_rates: {
        oil_wells: 50,
        coal_mines: 40,
        iron_mines: 35,
        steel_mills: 25,
        aluminum_smelters: 20,
        bauxite_mines: 30,
        farms: 100,
        copper_mines: 25,
        gold_mines: 10,
        diamond_mines: 5,
        uranium_mines: 15,
        forestry: 60
    },
    refined_resource_recipes: {
        steel: { iron: 2, coal: 1 },
        aluminum: { bauxite: 3 },
        gasoline: { oil: 2 }
    },
    power_plant_settings: {
        coal_power_plants: { power_output: 10, coal_consumption: 5 },
        nuclear_power_plants: { power_output: 25, uranium_consumption: 2 }
    },
    city_improvement_effects: {
        banks: { income_multiplier: 1.15 },
        factories: { income_multiplier: 1.10 },
        shopping_malls: { income_multiplier: 1.12 },
        corporate_offices: { income_multiplier: 1.08 },
        logistics_hubs: { income_multiplier: 1.05 },
        hospitals: { happiness_boost: 5 },
        schools: { happiness_boost: 3 },
        recycling_center: { pollution_reduction: 15 },
        stormwater_management: { pollution_reduction: 10 },
        public_transit: { pollution_reduction: 8, happiness_boost: 2 },
        ev_incentives: { pollution_reduction: 5 }
    },
    city_improvement_costs: {
        banks: 100000,
        factories: 150000,
        shopping_malls: 120000,
        corporate_offices: 80000,
        logistics_hubs: 90000,
        hospitals: 200000,
        schools: 150000,
        coal_power_plants: 300000,
        nuclear_power_plants: 1000000,
        uranium_mines: 250000,
        coal_mines: 200000,
        iron_mines: 180000,
        steel_mills: 400000,
        aluminum_smelters: 350000,
        bauxite_mines: 200000,
        oil_wells: 300000,
        oil_refineries: 500000,
        farms: 100000,
        copper_mines: 150000,
        gold_mines: 300000,
        diamond_mines: 500000,
        military_bases: 250000,
        ground_armaments: 180000,
        airports: 400000,
        seaports: 600000,
        forestry: 120000,
        recycling_center: 180000,
        stormwater_management: 150000,
        public_transit: 250000,
        ev_incentives: 100000,
        ammunition_factories: 200000,
        bomb_factories: 800000,
        high_energy_weapons_center: 2000000
    },
    city_improvement_limits: {
        banks: 5,
        factories: 10,
        shopping_malls: 8,
        corporate_offices: 15,
        logistics_hubs: 6,
        hospitals: 4,
        schools: 6,
        coal_power_plants: 5,
        nuclear_power_plants: 3,
        uranium_mines: 8,
        coal_mines: 10,
        iron_mines: 8,
        steel_mills: 6,
        aluminum_smelters: 4,
        bauxite_mines: 6,
        oil_wells: 12,
        oil_refineries: 4,
        farms: 15,
        copper_mines: 6,
        gold_mines: 4,
        diamond_mines: 2,
        military_bases: 3,
        ground_armaments: 5,
        airports: 2,
        seaports: 2,
        forestry: 10,
        recycling_center: 3,
        stormwater_management: 4,
        public_transit: 5,
        ev_incentives: 8,
        ammunition_factories: 4,
        bomb_factories: 2,
        high_energy_weapons_center: 1
    },
    military_base_unit_capacities: {
        soldiers: 10000,
        tanks: 500
    },
    airport_unit_capacities: {
        aircraft: 200
    },
    seaport_unit_capacities: {
        warships: 100
    },
    bomb_factory_unit_capacities: {
        conventional_bombs: 10
    },
    high_energy_weapons_center_capacities: {
        nuclear_weapons: 2
    },
    unit_resource_requirements: {
        soldiers: { steel: 1 },
        tanks: { steel: 10, aluminum: 5 },
        aircraft: { steel: 20, aluminum: 15, copper: 5 },
        warships: { steel: 50, aluminum: 25, copper: 10 },
        conventional_bombs: { steel: 5, uranium: 2 },
        nuclear_weapons: { uranium: 50, steel: 100, aluminum: 50 }
    },
    war_settings: {
        initial_resistance: 100,
        war_declaration_cost: 1000000,
        max_offensive_wars: 3,
        max_defensive_wars: 5,
        tactical_points_on_war_start: 3,
        tactical_points_per_turn: 2,
        max_tactical_points: 10,
        combat_action_cooldown_seconds: 30,
        action_point_costs: {
            ground_battle: 1,
            air_strike: 2,
            naval_battle: 2,
            bombardment: 3,
            nuclear_strike: 5
        },
        unit_combat_strengths: {
            soldiers: 1.0,
            tanks: 15.0,
            aircraft: 25.0,
            warships: 40.0,
            conventional_bombs: 100.0,
            nuclear_weapons: 1000.0
        },
        max_resistance_damage_per_attack: {
            ground_battle: 3,
            air_strike: 4,
            naval_battle: 5,
            bombardment: 7,
            nuclear_strike: 14
        },
        loss_distribution: {
            ground_battle: {
                primary_targets: {
                    soldiers: 70,
                    tanks: 25
                },
                collateral_damage: {
                    aircraft: 3,
                    warships: 2
                }
            },
            air_strike: {
                primary_targets: {
                    aircraft: 40,
                    tanks: 30,
                    warships: 20
                },
                collateral_damage: {
                    soldiers: 10
                }
            },
            naval_battle: {
                primary_targets: {
                    warships: 60,
                    aircraft: 25
                },
                collateral_damage: {
                    tanks: 10,
                    soldiers: 5
                }
            },
            bombardment: {
                primary_targets: {
                    soldiers: 50,
                    tanks: 30,
                    aircraft: 15
                },
                collateral_damage: {
                    warships: 5
                }
            },
            nuclear_strike: {
                primary_targets: {
                    soldiers: 40,
                    tanks: 25,
                    aircraft: 20,
                    warships: 15
                },
                collateral_damage: {}
            }
        },
        damage_settings: {
            infrastructure_damage_ranges: {
                ground_battle: { min: 1, max: 5 },
                air_strike: { min: 3, max: 8 },
                naval_battle: { min: 2, max: 6 },
                bombardment: { min: 5, max: 15 },
                nuclear_strike: { min: 25, max: 50 }
            },
            civilian_casualty_ranges: {
                ground_battle: { min: 100, max: 1000 },
                air_strike: { min: 500, max: 2000 },
                naval_battle: { min: 200, max: 800 },
                bombardment: { min: 1000, max: 5000 },
                nuclear_strike: { min: 50000, max: 200000 }
            }
        },
        ammo_consumption_rates: {
            soldiers: 0.5,
            tanks: 1.0,
            aircraft: 2.0,
            warships: 3.0,
            conventional_bombs: 0,
            nuclear_weapons: 0
        },
        gasoline_consumption_rates: {
            soldiers: 0,
            tanks: 0.5,
            aircraft: 1.5,
            warships: 2.0,
            conventional_bombs: 0,
            nuclear_weapons: 0
        },
        ammo_effectiveness_settings: {
            insufficient_ammo_penalty_percent: 50,
            defender_ammo_consumption_rates: {
                soldiers: 0.3,
                tanks: 0.7,
                aircraft: 1.5,
                warships: 2.0
            }
        },
        gasoline_effectiveness_settings: {
            insufficient_gasoline_penalty_percent: 50,
            defender_gasoline_consumption_rates: {
                tanks: 0.3,
                aircraft: 1.0,
                warships: 1.5
            }
        },
        per_battle_loot_eligible_attack_types: ["ground_battle", "air_strike", "naval_battle"],
        loot_cap_percent: 5,
        war_victory_nation_cash_loot_max_percent: 15,
        war_victory_nation_resource_loot_max_percent: 10,
        war_victory_alliance_bank_loot_max_percent: 5,
        ground_battle: {
            success_levels: [
                { name: "Catastrophic Failure", min_roll: 1, max_roll: 10, multiplier: 0.1 },
                { name: "Major Defeat", min_roll: 11, max_roll: 25, multiplier: 0.3 },
                { name: "Defeat", min_roll: 26, max_roll: 40, multiplier: 0.5 },
                { name: "Stalemate", min_roll: 41, max_roll: 60, multiplier: 0.7 },
                { name: "Minor Victory", min_roll: 61, max_roll: 75, multiplier: 1.0 },
                { name: "Victory", min_roll: 76, max_roll: 90, multiplier: 1.3 },
                { name: "Decisive Victory", min_roll: 91, max_roll: 100, multiplier: 1.6 }
            ]
        },
        air_strike: {
            success_levels: [
                { name: "Mission Failed", min_roll: 1, max_roll: 15, multiplier: 0.2 },
                { name: "Poor Results", min_roll: 16, max_roll: 30, multiplier: 0.4 },
                { name: "Limited Success", min_roll: 31, max_roll: 50, multiplier: 0.6 },
                { name: "Successful Strike", min_roll: 51, max_roll: 70, multiplier: 0.9 },
                { name: "Highly Effective", min_roll: 71, max_roll: 85, multiplier: 1.2 },
                { name: "Devastating Strike", min_roll: 86, max_roll: 100, multiplier: 1.5 }
            ]
        },
        naval_battle: {
            success_levels: [
                { name: "Fleet Routed", min_roll: 1, max_roll: 12, multiplier: 0.15 },
                { name: "Heavy Losses", min_roll: 13, max_roll: 28, multiplier: 0.35 },
                { name: "Tactical Withdrawal", min_roll: 29, max_roll: 45, multiplier: 0.55 },
                { name: "Engagement Won", min_roll: 46, max_roll: 65, multiplier: 0.8 },
                { name: "Naval Victory", min_roll: 66, max_roll: 82, multiplier: 1.1 },
                { name: "Decisive Naval Victory", min_roll: 83, max_roll: 100, multiplier: 1.4 }
            ]
        },
        bombardment: {
            success_levels: [
                { name: "Bombardment Failed", min_roll: 1, max_roll: 20, multiplier: 0.25 },
                { name: "Limited Damage", min_roll: 21, max_roll: 40, multiplier: 0.5 },
                { name: "Effective Bombardment", min_roll: 41, max_roll: 70, multiplier: 0.85 },
                { name: "Heavy Bombardment", min_roll: 71, max_roll: 90, multiplier: 1.2 },
                { name: "Devastating Bombardment", min_roll: 91, max_roll: 100, multiplier: 1.7 }
            ]
        },
        nuclear_strike: {
            success_levels: [
                { name: "Weapon Malfunction", min_roll: 1, max_roll: 5, multiplier: 0.1 },
                { name: "Limited Nuclear Impact", min_roll: 6, max_roll: 25, multiplier: 0.6 },
                { name: "Nuclear Strike", min_roll: 26, max_roll: 75, multiplier: 1.5 },
                { name: "Devastating Nuclear Strike", min_roll: 76, max_roll: 100, multiplier: 2.5 }
            ]
        }
    }
};

export default function AdminPage() {
    const [config, setConfig] = useState(null);
    const [gameState, setGameState] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [feedback, setFeedback] = useState(null);
    const [user, setUser] = useState(null);
    const [activeTab, setActiveTab] = useState("war-rules");

    const loadAdminData = useCallback(async () => {
        setIsLoading(true);
        try {
            const currentUser = await User.me();
            setUser(currentUser);

            const [configs, gameStates] = await Promise.all([
                GameConfig.list(),
                GameState.list()
            ]);

            let loadedConfig = configs && configs.length > 0 ? configs[0] : {};
            const mergedConfig = deepMergeWithDefaults(defaultGameConfig, loadedConfig);
            setConfig(mergedConfig);
            setGameState(gameStates && gameStates.length > 0 ? gameStates[0] : null);
        } catch (error) {
            console.error("Failed to load admin data:", error);
        }
        setIsLoading(false);
    }, []);

    useEffect(() => {
        loadAdminData();
    }, [loadAdminData]);
    
    const handleConfigChange = useCallback((path, value) => {
        setConfig(prevConfig => {
            if (!prevConfig) return prevConfig;

            const newConfig = JSON.parse(JSON.stringify(prevConfig));
            let current = newConfig;
            let currentDefault = defaultGameConfig; 
            const keys = path.split('.');
            
            for (let i = 0; i < keys.length - 1; i++) {
                const key = keys[i];
                if (!current[key] || typeof current[key] !== 'object' || Array.isArray(current[key])) {
                    current[key] = {};
                }
                current = current[key];

                if (currentDefault && typeof currentDefault === 'object' && currentDefault.hasOwnProperty(key)) {
                    currentDefault = currentDefault[key];
                } else {
                    currentDefault = undefined; 
                }
            }
            
            const finalKey = keys[keys.length - 1];
            let targetValue = value;
            
            if (typeof value === 'string' && !isNaN(parseFloat(value)) && value.trim() !== '') {
                 const baseDefault = currentDefault && typeof currentDefault === 'object' ? currentDefault[finalKey] : undefined;
                 if(typeof baseDefault === 'number') {
                    targetValue = parseFloat(value);
                 } else {
                    targetValue = value;
                 }
            } else if (value === '' || value === null) {
                const baseDefault = currentDefault && typeof currentDefault === 'object' ? currentDefault[finalKey] : undefined;
                if(typeof baseDefault === 'number') {
                    targetValue = 0;
                } else {
                    targetValue = value;
                }
            }
            
            current[finalKey] = targetValue;
            
            return newConfig;
        });
    }, []);

    const saveConfig = async () => {
        if (!config) return;
        setIsSaving(true);
        setFeedback(null);
        try {
            const { id, created_date, updated_date, created_by, ...cleanPayload } = config;
            
            const payloadToSave = JSON.parse(JSON.stringify(cleanPayload));
            
            let savedConfig;
            if (id) {
                savedConfig = await GameConfig.update(id, payloadToSave);
            } else {
                savedConfig = await GameConfig.create(payloadToSave);
            }
            
            const updatedConfigs = await GameConfig.list();
            if (updatedConfigs && updatedConfigs.length > 0) {
                const mergedConfig = deepMergeWithDefaults(defaultGameConfig, updatedConfigs[0]);
                setConfig(mergedConfig);
            }
            
            setFeedback({ type: 'success', message: 'Configuration saved successfully!' });
            
            setTimeout(() => setFeedback(null), 5000);
        } catch (error) {
            console.error('Save error:', error);
            setFeedback({ type: 'error', message: `Failed to save: ${error.message}` });
        }
        setIsSaving(false);
    };

    if (isLoading) return <div className="p-8 flex justify-center items-center h-screen"><Loader2 className="w-16 h-16 text-amber-400 animate-spin" /><p className="ml-4 text-slate-400">Loading admin panel...</p></div>;

    if (!user || user.role !== 'admin') {
        return (
            <div className="p-8">
                <div className="max-w-4xl mx-auto text-center">
                    <ShieldOff className="w-16 h-16 text-red-400 mx-auto mb-4" />
                    <h1 className="text-3xl font-bold text-white mb-4">Access Denied</h1>
                    <p className="text-slate-400">You must be an admin to access this panel.</p>
                </div>
            </div>
        );
    }

    const configTabs = [
        { id: "general", label: "General Settings", icon: Settings, component: GeneralSettings },
        { id: "war-rules", label: "War Rules", icon: Swords, component: WarRulesSettings },
        { id: "unit-specs", label: "Unit Specifications", icon: Shield, component: UnitSpecsSettings },
        { id: "combat", label: "Combat Settings", icon: Target, component: CombatSettings },
        { id: "refined-resources", label: "Refined Resources", icon: Factory, component: RefinedResourceSettings },
        { id: "power-plants", label: "Power Plants", icon: Zap, component: PowerPlantSettings }
    ];

    return (
        <div className="p-4 md:p-6 lg:p-8 space-y-6">
            <div className="max-w-7xl mx-auto">
                <div className="mb-8">
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
                        <div>
                            <h1 className="text-3xl lg:text-4xl font-bold text-white mb-2">Game Administration</h1>
                            <p className="text-slate-400 text-base lg:text-lg">Configure game mechanics and manage the world</p>
                        </div>
                        <div className="flex items-center gap-3">
                            <Button 
                                onClick={saveConfig} 
                                disabled={isSaving}
                                className="bg-amber-600 hover:bg-amber-700 whitespace-nowrap px-4 py-2"
                            >
                                {isSaving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                                {isSaving ? 'Saving...' : 'Save Configuration'}
                            </Button>
                        </div>
                    </div>
                    
                    {feedback && (
                        <div className={`px-4 py-3 rounded-lg flex items-center gap-2 text-sm mb-4 ${
                            feedback.type === 'success' ? 'bg-green-500/20 text-green-400 border border-green-500/30' : 'bg-red-500/20 text-red-400 border border-red-500/30'
                        }`}>
                            {feedback.type === 'success' ? <CheckCircle className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
                            <span>{feedback.message}</span>
                        </div>
                    )}
                </div>

                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                    <div className="mb-8">
                        <TabsList className="h-auto flex-wrap gap-1 bg-slate-800/50 p-2 rounded-lg w-full justify-start">
                            {configTabs.map(tab => (
                                <TabsTrigger 
                                    key={tab.id} 
                                    value={tab.id} 
                                    className="data-[state=active]:bg-slate-700 text-xs sm:text-sm px-3 py-2 whitespace-nowrap"
                                >
                                    <tab.icon className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                                    <span className="hidden sm:inline">{tab.label}</span>
                                    <span className="sm:hidden">{tab.label.split(' ')[0]}</span>
                                </TabsTrigger>
                            ))}
                            <TabsTrigger 
                                value="turn-processor" 
                                className="data-[state=active]:bg-slate-700 text-xs sm:text-sm px-3 py-2 whitespace-nowrap"
                            >
                                <Play className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                                <span className="hidden sm:inline">Turn Processor</span>
                                <span className="sm:hidden">Turns</span>
                            </TabsTrigger>
                            <TabsTrigger 
                                value="nations" 
                                className="data-[state=active]:bg-slate-700 text-xs sm:text-sm px-3 py-2 whitespace-nowrap"
                            >
                                <Globe className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                                <span>Nations</span>
                            </TabsTrigger>
                            <TabsTrigger 
                                value="users" 
                                className="data-[state=active]:bg-slate-700 text-xs sm:text-sm px-3 py-2 whitespace-nowrap"
                            >
                                <Users className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                                <span>Users</span>
                            </TabsTrigger>
                            <TabsTrigger 
                                value="alliances" 
                                className="data-[state=active]:bg-slate-700 text-xs sm:text-sm px-3 py-2 whitespace-nowrap"
                            >
                                <Shield className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                                <span>Alliances</span>
                            </TabsTrigger>
                            <TabsTrigger 
                                value="marketplace" 
                                className="data-[state=active]:bg-slate-700 text-xs sm:text-sm px-3 py-2 whitespace-nowrap"
                            >
                                <Store className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                                <span>Market</span>
                            </TabsTrigger>
                            <TabsTrigger 
                                value="database" 
                                className="data-[state=active]:bg-slate-700 text-xs sm:text-sm px-3 py-2 whitespace-nowrap"
                            >
                                <Database className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                                <span>Database</span>
                            </TabsTrigger>
                        </TabsList>
                    </div>

                    {configTabs.map(tab => (
                        <TabsContent key={tab.id} value={tab.id} className="mt-8">
                            <tab.component 
                                config={config} 
                                onUpdate={handleConfigChange}
                            />
                        </TabsContent>
                    ))}

                    <TabsContent value="turn-processor" className="mt-8">
                        <ManualTurnProcessor gameState={gameState} onUpdate={loadAdminData} />
                    </TabsContent>

                    <TabsContent value="nations" className="mt-8">
                        <NationManagement onUpdate={loadAdminData} />
                    </TabsContent>

                    <TabsContent value="users" className="mt-8">
                        <UserManagement onUpdate={loadAdminData} />
                    </TabsContent>

                    <TabsContent value="alliances" className="mt-8">
                        <AllianceManagement onUpdate={loadAdminData} />
                    </TabsContent>

                    <TabsContent value="marketplace" className="mt-8">
                        <MarketplaceManagement onUpdate={loadAdminData} />
                    </TabsContent>

                    <TabsContent value="database" className="mt-8">
                        <DatabaseReset onUpdate={loadAdminData} />
                    </TabsContent>
                </Tabs>
            </div>
        </div>
    );
}
