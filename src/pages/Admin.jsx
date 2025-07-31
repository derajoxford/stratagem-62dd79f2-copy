
import React, { useState, useEffect } from "react";
import { Settings, SlidersHorizontal, AlertTriangle, CheckCircle, Shield, Users, Coins, Zap, Swords, Wrench, Factory, Droplets, Leaf, University, HeartPulse, Building, Gem, Anchor, Crosshair, Atom, Globe } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { GameConfig, GameState, Nation, Infrastructure, Resource, User, City, MarketListing, BuyOrder, Alliance, Military, War } from "@/api/entities";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

function CronJobSetupInstructions() {
    return (
        <div className="space-y-4 p-4 border border-green-500/30 bg-green-900/20 rounded-lg">
            <h4 className="text-lg font-medium text-green-400 flex items-center gap-2">
                <CheckCircle className="w-5 h-5" />
                Automatic Turn Processing Active
            </h4>
            <p className="text-sm text-slate-300">
                The game now processes turns automatically when players are online! No external cron job needed.
            </p>
            <div className="space-y-2">
                <p className="text-sm text-slate-300">
                    ✅ <strong>Catch-up on Login:</strong> All missed turns are processed when a player logs in.
                </p>
                <p className="text-sm text-slate-300">
                    ✅ <strong>Live Processing:</strong> Turns continue to process in real-time when users are online.
                </p>
                <p className="text-sm text-slate-300">
                    ✅ <strong>Guaranteed Offline Progress:</strong> Your nation will always accumulate resources, even when you're away.
                </p>
            </div>
            <div className="p-3 bg-blue-500/20 border border-blue-500/30 rounded-lg">
                <p className="text-sm text-blue-300">
                    <strong>How it works:</strong> The game state is checked on load. If turns were missed, they are processed immediately. Then, the live timer takes over.
                </p>
            </div>
        </div>
    );
}

function TurnManagement() {
    const [config, setConfig] = useState(null);
    const [duration, setDuration] = useState(60);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [feedback, setFeedback] = useState(null);

    useEffect(() => {
        loadConfig();
    }, []);

    const loadConfig = async () => {
        setIsLoading(true);
        try {
            const gameConfigList = await GameConfig.list();
            const gameConfig = gameConfigList && gameConfigList.length > 0 ? gameConfigList[0] : null;
            if (gameConfig) {
                setConfig(gameConfig);
                setDuration(gameConfig.turn_duration_minutes);
            }
        } catch (error) {
            console.error("Failed to load game config", error);
            setFeedback({ type: 'error', message: 'Failed to load game config.' });
        }
        setIsLoading(false);
    };

    const handleSave = async () => {
        setIsSaving(true);
        setFeedback(null);
        try {
            const payload = { ...config, turn_duration_minutes: parseInt(duration) };
            if (config?.id) {
                await GameConfig.update(config.id, payload);
            } else {
                await GameConfig.create({
                    turn_duration_minutes: parseInt(duration),
                    resource_production_rates: {},
                    city_improvement_effects: {},
                    city_improvement_costs: {},
                    unit_costs: {},
                    unit_resource_requirements: {},
                    power_plant_settings: {},
                    war_settings: {},
                    city_creation_base_cost: 500000,
                    city_creation_scaling_factor: 1.5,
                    infrastructure_cost_per_point: 1000,
                    infrastructure_scaling_factor: 1.02,
                    ...payload
                });
            }
            await loadConfig();
            setFeedback({ type: 'success', message: 'Turn duration updated successfully!' });
        } catch (error) {
            console.error("Failed to save config", error);
            setFeedback({ type: 'error', message: 'Failed to save config.' });
        }
        setIsSaving(false);
    };

    const handleProcessTurns = async () => {
        setIsProcessing(true);
        setFeedback(null);
        let currentGameState;

        try {
            const [gameStateList, gameConfigList] = await Promise.all([
                GameState.list(),
                GameConfig.list()
            ]);
            
            currentGameState = gameStateList[0];
            const gameConfig = gameConfigList[0];

            if (!currentGameState) {
                const now = new Date();
                currentGameState = await GameState.create({
                    current_turn_number: 1,
                    last_turn_processed_at: now.toISOString(),
                    is_processing: false,
                });
            }

            if (currentGameState.is_processing) {
                const lastProcessTime = new Date(currentGameState.updated_date).getTime();
                if (Date.now() - lastProcessTime > 15 * 60 * 1000) {
                    setFeedback({ type: 'info', message: 'Stale lock detected. Resetting processing flag...' });
                    await GameState.update(currentGameState.id, { is_processing: false });
                } else {
                    setFeedback({ type: 'error', message: 'A turn is already being processed. Please wait.' });
                    setIsProcessing(false);
                    return;
                }
            }
            
            if (!gameConfig) {
                setFeedback({ type: 'error', message: 'Game configuration not found. Please configure the game first.' });
                if (currentGameState && currentGameState.id) {
                    await GameState.update(currentGameState.id, { is_processing: false });
                }
                setIsProcessing(false);
                return;
            }

            // Acquire lock
            await GameState.update(currentGameState.id, { is_processing: true });

            const nations = await Nation.filter({ active: true });
            let processedCount = 0;
            const improvementEffects = gameConfig.city_improvement_effects || {};
            const productionRates = gameConfig.resource_production_rates || {};
            const buildingToResourceMap = {
                uranium_mines: 'uranium', 
                coal_mines: 'coal', 
                iron_mines: 'iron',
                steel_mills: 'steel',
                aluminum_smelters: 'aluminum', 
                bauxite_mines: 'bauxite', 
                oil_wells: 'oil',
                farms: 'food', 
                copper_mines: 'copper', 
                gold_mines: 'gold',
                diamond_mines: 'diamonds', 
                forestry: 'wood'
            };

            for (const nation of nations) {
                try {
                    const [cities, resourceResult] = await Promise.all([
                        City.filter({ nation_id: nation.id }),
                        Resource.filter({ nation_id: nation.id })
                    ]);
                    
                    let resourceRecord;
                    if (resourceResult.length > 0) {
                        resourceRecord = resourceResult[0];
                    } else {
                        resourceRecord = await Resource.create({ nation_id: nation.id });
                    }

                    let totalNationIncome = 0;
                    const resourceUpdates = {};

                    for (const city of cities) {
                        let cityIncome = 0;
                        const cityImprovements = city.infrastructure || {};
                        
                        for (const [building, count] of Object.entries(cityImprovements)) {
                            // Calculate income from building
                            const effect = improvementEffects[building];
                            if (effect && effect.income) {
                                cityIncome += (effect.income * count);
                            }

                            // Calculate resource production
                            const resourceProduced = buildingToResourceMap[building];
                            if (resourceProduced) {
                                const rate = productionRates[building] || 0;
                                if (rate > 0) {
                                    const productionAmount = count * rate;
                                    resourceUpdates[resourceProduced] = (resourceUpdates[resourceProduced] || 0) + productionAmount;
                                }
                            }
                        }
                        
                        if (city.income_per_turn !== cityIncome) {
                            await City.update(city.id, { income_per_turn: cityIncome });
                        }
                        totalNationIncome += cityIncome;
                    }

                    const actionPointsPerTurn = gameConfig?.war_settings?.action_points_per_turn || 1;
                    const maxActionPointsDuringWar = gameConfig?.war_settings?.max_action_points_during_war || null;

                    let newActionPoints = (nation.action_points || 0) + actionPointsPerTurn;
                    
                    // Cap action points if maxActionPointsDuringWar is defined and the nation is involved in a war
                    const activeWars = await War.filter({
                        $or: [
                            { attacking_nation_id: nation.id, status: 'active' },
                            { defending_nation_id: nation.id, status: 'active' }
                        ]
                    });

                    if (activeWars.length > 0 && maxActionPointsDuringWar !== null) {
                        newActionPoints = Math.min(newActionPoints, maxActionPointsDuringWar);
                    }

                    await Nation.update(nation.id, {
                        treasury: (nation.treasury || 0) + totalNationIncome,
                        action_points: newActionPoints
                    });
                    
                    if (Object.keys(resourceUpdates).length > 0) {
                        const finalStockpile = { ...resourceRecord };
                        for (const [resource, amount] of Object.entries(resourceUpdates)) {
                            finalStockpile[resource] = (finalStockpile[resource] || 0) + amount;
                        }
                        await Resource.update(resourceRecord.id, finalStockpile);
                    }

                    processedCount++;
                } catch (nationError) {
                    console.error(`Error processing nation ${nation.name}:`, nationError);
                }
            }

            // Update game state for the new turn
            const newTurnNumber = currentGameState.current_turn_number + 1;
            await GameState.update(currentGameState.id, {
                current_turn_number: newTurnNumber,
                last_turn_processed_at: new Date().toISOString(),
                is_processing: false
            });

            setFeedback({ 
                type: 'success', 
                message: `Turn ${newTurnNumber} processed successfully! Updated ${processedCount} nations.` 
            });

        } catch (error) {
            console.error("Failed to process turns", error);
            setFeedback({ type: 'error', message: `An error occurred: ${error.message}` });
            if (currentGameState) {
                try {
                    await GameState.update(currentGameState.id, { is_processing: false });
                } catch (resetError) {
                    console.error("Failed to reset processing flag during error handling", resetError);
                }
            }
        } finally {
            setIsProcessing(false);
        }
    };

    if (isLoading) {
        return (
            <div className="p-4">
                <p className="text-slate-400">Loading turn management...</p>
            </div>
        );
    }

    return (
        <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
            <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                    <Wrench className="w-5 h-5 text-amber-400" />
                    Turn Processing
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                <CronJobSetupInstructions />

                <div className="space-y-4 p-4 border border-slate-700 rounded-lg">
                    <h4 className="text-slate-300 font-medium">Manual Turn Processing</h4>
                    <p className="text-sm text-slate-400">
                        Force the next game turn to process immediately. This is useful for testing or administrative overrides.
                    </p>
                    <Button 
                        onClick={handleProcessTurns} 
                        disabled={isProcessing}
                        className="w-full bg-amber-600 hover:bg-amber-700"
                    >
                        {isProcessing ? 'Processing...' : 'Process Game Turn Manually'}
                    </Button>
                </div>
                
                <div className="space-y-4 p-4 border border-slate-700 rounded-lg">
                    <Label htmlFor="turn-duration" className="text-slate-300 font-medium">Turn Duration (minutes)</Label>
                    <p className="text-sm text-slate-400">Set how long each game turn should last before it is automatically processed.</p>
                    <div className="flex items-center gap-4">
                        <Input 
                            id="turn-duration"
                            type="number"
                            value={duration}
                            onChange={(e) => setDuration(e.target.value)}
                            className="bg-slate-700 border-slate-600 text-white"
                        />
                        <Button onClick={handleSave} disabled={isSaving} className="bg-blue-600 hover:bg-blue-700">
                            {isSaving ? 'Saving...' : 'Save Duration'}
                        </Button>
                    </div>
                </div>

                {feedback && (
                    <div className={`p-3 rounded-lg flex items-start gap-2 text-sm break-words ${feedback.type === 'success' ? 'bg-green-500/20 text-green-400' : feedback.type === 'info' ? 'bg-blue-500/20 text-blue-400' : 'bg-red-500/20 text-red-400'}`}>
                        {feedback.type === 'success' ? <CheckCircle className="w-4 h-4 mt-1 flex-shrink-0" /> : <AlertTriangle className="w-4 h-4 mt-1 flex-shrink-0" />}
                        <span>{feedback.message}</span>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

function PowerSystemConfig() {
    const [config, setConfig] = useState(null);
    const [settings, setSettings] = useState({});
    const [infraCost, setInfraCost] = useState(1000);
    const [infraScaling, setInfraScaling] = useState(1.02);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [feedback, setFeedback] = useState(null);
    
    useEffect(() => { loadConfig(); }, []);

    const loadConfig = async () => {
        setIsLoading(true);
        try {
            const gameConfigList = await GameConfig.list();
            const gameConfig = gameConfigList && gameConfigList.length > 0 ? gameConfigList[0] : null;
            setConfig(gameConfig);
            setSettings(gameConfig?.power_plant_settings || {});
            setInfraCost(gameConfig?.infrastructure_cost_per_point || 1000);
            setInfraScaling(gameConfig?.infrastructure_scaling_factor || 1.02);
        } catch (error) { 
            setFeedback({ type: 'error', message: 'Failed to load config.' }); 
        }
        setIsLoading(false);
    };

    const handleSave = async () => {
        setIsSaving(true);
        try {
            const payload = { 
                ...(config || {}), 
                power_plant_settings: settings, 
                infrastructure_cost_per_point: parseFloat(infraCost) || 1000, 
                infrastructure_scaling_factor: parseFloat(infraScaling) || 1.02
            };
            if (config?.id) {
                await GameConfig.update(config.id, payload);
            } else {
                await GameConfig.create({
                    turn_duration_minutes: 60,
                    resource_production_rates: {},
                    city_improvement_effects: {},
                    city_improvement_costs: {},
                    war_settings: {},
                    unit_costs: {},
                    unit_resource_requirements: {},
                    power_plant_settings: {},
                    city_creation_base_cost: 500000,
                    city_creation_scaling_factor: 1.5,
                    infrastructure_cost_per_point: 1000, 
                    infrastructure_scaling_factor: 1.02,
                    ...payload
                });
            }
            await loadConfig();
            setFeedback({ type: 'success', message: 'Power system settings updated.' });
        } catch (error) { 
            setFeedback({ type: 'error', message: 'Failed to save settings.' }); 
        }
        setIsSaving(false);
    };

    const handleChange = (plant, key, value) => {
        setSettings(prev => ({
            ...prev,
            [plant]: { ...prev[plant], [key]: parseFloat(value) || 0 }
        }));
    };

    const calculateInfraCostPreview = (points, baseLevel = 0) => {
        let totalCost = 0;
        const baseCost = parseFloat(infraCost) || 1000;
        const scalingFactor = parseFloat(infraScaling) || 1.02;

        for (let i = 0; i < points; i++) {
            const currentLevel = baseLevel + i;
            const pointCost = Math.floor(baseCost * Math.pow(scalingFactor, currentLevel));
            totalCost += pointCost;
        }
        return totalCost;
    };

    if (isLoading) return <p className="text-slate-400">Loading...</p>;

    return (
        <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
            <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                    <Zap className="w-5 h-5 text-yellow-400" />
                    Power & Infrastructure Configuration
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                {feedback && (
                    <div className={`p-3 rounded-lg text-sm ${feedback.type === 'success' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                        {feedback.message}
                    </div>
                )}
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                        <h3 className="text-lg font-medium text-white">Infrastructure Costs</h3>
                        <div className="space-y-2">
                            <Label htmlFor="infraCost" className="text-slate-300">Base Cost per Point ($)</Label>
                            <Input 
                                id="infraCost" 
                                type="number" 
                                value={infraCost} 
                                onChange={e => setInfraCost(e.target.value)} 
                                className="bg-slate-700 border-slate-600 text-white"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="infraScaling" className="text-slate-300">Scaling Factor</Label>
                            <Input 
                                id="infraScaling" 
                                type="number" 
                                step="0.001" 
                                value={infraScaling} 
                                onChange={e => setInfraScaling(e.target.value)} 
                                className="bg-slate-700 border-slate-600 text-white"
                            />
                            <p className="text-xs text-slate-400">Each point costs base_cost × (scaling_factor ^ current_infrastructure)</p>
                        </div>
                        
                        <div className="bg-slate-700/50 p-4 rounded-lg">
                            <h4 className="text-amber-400 font-medium mb-2">Cost Preview (50 points)</h4>
                            <div className="grid grid-cols-2 gap-2 text-sm">
                                <div className="text-slate-300">At 0 infra: ${calculateInfraCostPreview(50, 0).toLocaleString()}</div>
                                <div className="text-slate-300">At 100 infra: ${calculateInfraCostPreview(50, 100).toLocaleString()}</div>
                                <div className="text-slate-300">At 500 infra: ${calculateInfraCostPreview(50, 500).toLocaleString()}</div>
                                <div className="text-slate-300">At 1000 infra: ${calculateInfraCostPreview(50, 1000).toLocaleString()}</div>
                            </div>
                        </div>
                    </div>
                    
                    <div className="space-y-4">
                        <h3 className="text-lg font-medium text-white">Power Plants</h3>
                        <div>
                            <h4 className="text-slate-300 mb-2">Coal Power Plants</h4>
                            <div className="space-y-2">
                                <Label>Power Output</Label>
                                <Input 
                                    type="number" 
                                    value={settings.coal_power_plants?.power_output || ''} 
                                    onChange={e => handleChange('coal_power_plants', 'power_output', e.target.value)} 
                                    className="bg-slate-700 border-slate-600 text-white"
                                />
                                <Label>Pollution per Plant</Label>
                                <Input 
                                    type="number" 
                                    value={settings.coal_power_plants?.pollution_per_plant || ''} 
                                    onChange={e => handleChange('coal_power_plants', 'pollution_per_plant', e.target.value)} 
                                    className="bg-slate-700 border-slate-600 text-white"
                                />
                            </div>
                        </div>
                        <div>
                            <h4 className="text-slate-300 mb-2">Nuclear Power Plants</h4>
                            <div className="space-y-2">
                                <Label>Power Output</Label>
                                <Input 
                                    type="number" 
                                    value={settings.nuclear_power_plants?.power_output || ''} 
                                    onChange={e => handleChange('nuclear_power_plants', 'power_output', e.target.value)} 
                                    className="bg-slate-700 border-slate-600 text-white"
                                />
                                <Label>Pollution per Plant</Label>
                                <Input 
                                    type="number" 
                                    value={settings.nuclear_power_plants?.pollution_per_plant || ''} 
                                    onChange={e => handleChange('nuclear_power_plants', 'pollution_per_plant', e.target.value)} 
                                    className="bg-slate-700 border-slate-600 text-white"
                                />
                            </div>
                        </div>
                    </div>
                </div>
                <Button onClick={handleSave} disabled={isSaving} className="bg-blue-600 hover:bg-blue-700">
                    {isSaving ? "Saving..." : "Save Power & Infrastructure Settings"}
                </Button>
            </CardContent>
        </Card>
    );
}

function WarManagement() {
    const [config, setConfig] = useState(null);
    const [warSettings, setWarSettings] = useState({});
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [feedback, setFeedback] = useState(null);

    useEffect(() => {
        loadConfig();
    }, []);

    const loadConfig = async () => {
        setIsLoading(true);
        try {
            const gameConfigList = await GameConfig.list();
            const gameConfig = gameConfigList && gameConfigList.length > 0 ? gameConfigList[0] : null;
            setConfig(gameConfig);
            setWarSettings(gameConfig?.war_settings || {
                initial_resistance: 25,
                war_declaration_cost: 1000000,
                action_points_per_turn: 1, // Default value
                max_action_points_during_war: 3, // Default value
                war_declaration_action_points: 3, // New default value
            });
        } catch (error) {
            setFeedback({ type: 'error', message: 'Failed to load war settings.' });
        }
        setIsLoading(false);
    };

    const handleSave = async () => {
        setIsSaving(true);
        setFeedback(null);
        try {
            const payload = { 
                ...(config || {}), 
                war_settings: {...(config?.war_settings || {}), ...warSettings }
            };
            if (config?.id) {
                await GameConfig.update(config.id, payload);
            } else {
                await GameConfig.create({
                    turn_duration_minutes: 60,
                    resource_production_rates: {},
                    city_improvement_effects: {},
                    city_improvement_costs: {},
                    unit_costs: {},
                    unit_resource_requirements: {},
                    power_plant_settings: {},
                    city_creation_base_cost: 500000,
                    city_creation_scaling_factor: 1.5,
                    infrastructure_cost_per_point: 1000,
                    infrastructure_scaling_factor: 1.02,
                    ...payload
                });
            }
            await loadConfig();
            setFeedback({ type: 'success', message: 'War settings updated successfully!' });
        } catch (error) {
            setFeedback({ type: 'error', message: 'Failed to save war settings.' });
        }
        setIsSaving(false);
    };

    const handleChange = (key, value) => {
        setWarSettings(prev => ({
            ...prev,
            [key]: parseFloat(value) || 0
        }));
    };

    if (isLoading) {
        return <p className="text-slate-400">Loading war settings...</p>;
    }

    return (
        <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
            <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                    <Swords className="w-5 h-5 text-red-400" />
                    War System Configuration
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-8">
                {feedback && (
                    <div className={`p-3 rounded-lg text-sm ${feedback.type === 'success' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                        {feedback.message}
                    </div>
                )}
                
                <div>
                    <h4 className="text-lg font-semibold text-amber-400 mb-4">Core War Settings</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <Label htmlFor="initial-resistance" className="text-slate-300">Initial Resistance Points</Label>
                            <Input 
                                id="initial-resistance"
                                type="number" 
                                value={warSettings.initial_resistance || 25} 
                                onChange={e => handleChange('initial_resistance', e.target.value)} 
                                className="bg-slate-700 border-slate-600 text-white"
                            />
                            <p className="text-xs text-slate-400">Resistance points each nation starts a war with.</p>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="war-cost" className="text-slate-300">War Declaration Cost ($)</Label>
                            <Input 
                                id="war-cost"
                                type="number" 
                                value={warSettings.war_declaration_cost || 1000000} 
                                onChange={e => handleChange('war_declaration_cost', e.target.value)} 
                                className="bg-slate-700 border-slate-600 text-white"
                            />
                            <p className="text-xs text-slate-400">The treasury cost to initiate a new war.</p>
                        </div>
                    </div>
                </div>

                <div>
                    <h4 className="text-lg font-semibold text-amber-400 mb-4">Action Point Rules</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="space-y-2">
                            <Label htmlFor="ap-per-turn" className="text-slate-300">Action Points Per Turn</Label>
                            <Input 
                                id="ap-per-turn"
                                type="number" 
                                value={warSettings.action_points_per_turn || 1} 
                                onChange={e => handleChange('action_points_per_turn', e.target.value)} 
                                className="bg-slate-700 border-slate-600 text-white"
                            />
                            <p className="text-xs text-slate-400">AP gained by all nations each turn.</p>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="max-ap" className="text-slate-300">Max AP (During War)</Label>
                            <Input 
                                id="max-ap"
                                type="number" 
                                value={warSettings.max_action_points_during_war || 3} 
                                onChange={e => handleChange('max_action_points_during_war', e.target.value)} 
                                className="bg-slate-700 border-slate-600 text-white"
                            />
                            <p className="text-xs text-slate-400">Caps AP for warring nations to ensure fairness.</p>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="starting-ap" className="text-slate-300">Starting AP on Declaration</Label>
                            <Input 
                                id="starting-ap"
                                type="number" 
                                value={warSettings.war_declaration_action_points || 3} 
                                onChange={e => handleChange('war_declaration_action_points', e.target.value)} 
                                className="bg-slate-700 border-slate-600 text-white"
                            />
                            <p className="text-xs text-slate-400">AP granted to the attacker immediately.</p>
                        </div>
                    </div>
                </div>

                <div className="flex justify-end">
                    <Button onClick={handleSave} disabled={isSaving} className="bg-blue-600 hover:bg-blue-700">
                        {isSaving ? 'Saving...' : 'Save War Settings'}
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}

function WarfareMechanicsConfig() {
    const [config, setConfig] = useState(null);
    const [warSettings, setWarSettings] = useState({});
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [feedback, setFeedback] = useState(null);

    const attackTypes = ['ground_battle', 'air_strike', 'naval_battle', 'bombardment', 'nuclear_strike'];
    const attackLabels = {
        ground_battle: 'Ground Battle',
        air_strike: 'Air Strike',
        naval_battle: 'Naval Battle',
        bombardment: 'Bombardment',
        nuclear_strike: 'Nuclear Strike'
    };

    useEffect(() => {
        loadConfig();
    }, []);

    const loadConfig = async () => {
        setIsLoading(true);
        try {
            const gameConfigList = await GameConfig.list();
            const gameConfig = gameConfigList && gameConfigList.length > 0 ? gameConfigList[0] : {};
            setConfig(gameConfig);
            setWarSettings(gameConfig.war_settings || {});
        } catch (error) {
            setFeedback({ type: 'error', message: 'Failed to load war mechanics.' });
        }
        setIsLoading(false);
    };

    const handleSave = async () => {
        setIsSaving(true);
        setFeedback(null);
        try {
            const payload = { 
                ...config,
                war_settings: warSettings
            };
            if (config?.id) {
                await GameConfig.update(config.id, payload);
            } else {
                await GameConfig.create(payload);
            }
            await loadConfig();
            setFeedback({ type: 'success', message: 'Warfare mechanics updated successfully!' });
        }
        catch (error) {
            setFeedback({ type: 'error', message: 'Failed to save warfare mechanics.' });
        }
        setIsSaving(false);
    };

    const handleChange = (attackType, field, value) => {
        setWarSettings(prev => ({
            ...prev,
            [attackType]: {
                ...(prev[attackType] || {}),
                [field]: parseFloat(value) || 0
            }
        }));
    };

    const handleAPChange = (field, value) => {
        setWarSettings(prev => ({
            ...prev,
            [field]: parseFloat(value) || 0
        }));
    };

    if (isLoading) {
        return <p className="text-slate-400">Loading warfare mechanics...</p>;
    }

    return (
        <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
            <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                    <Crosshair className="w-5 h-5 text-orange-400" />
                    Warfare Mechanics & Damage
                </CardTitle>
                <CardDescription>
                    Configure the detailed outcomes of military actions, from resistance damage to collateral effects.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                {feedback && (
                    <div className={`p-3 rounded-lg text-sm ${feedback.type === 'success' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                        {feedback.message}
                    </div>
                )}
                
                <div className="p-4 bg-slate-700/50 rounded-lg">
                    <h3 className="text-lg font-medium text-white mb-4">Action Point Mechanics</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="space-y-2">
                            <Label htmlFor="action-points-per-turn" className="text-slate-300">Action Points Gained Per Turn</Label>
                            <Input
                                id="action-points-per-turn"
                                type="number"
                                value={warSettings.action_points_per_turn || ''}
                                onChange={e => handleAPChange('action_points_per_turn', e.target.value)}
                                className="bg-slate-600 border-slate-500 text-white"
                                placeholder="e.g., 1"
                            />
                            <p className="text-xs text-slate-400">How many action points a nation gains each turn.</p>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="max-action-points-during-war" className="text-slate-300">Max Action Points During War</Label>
                            <Input
                                id="max-action-points-during-war"
                                type="number"
                                value={warSettings.max_action_points_during_war || ''}
                                onChange={e => handleAPChange('max_action_points_during_war', e.target.value)}
                                className="bg-slate-600 border-slate-500 text-white"
                                placeholder="e.g., 3"
                            />
                            <p className="text-xs text-slate-400">Maximum accumulated points during a war to prevent offline abuse.</p>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="war-declaration-action-points" className="text-slate-300">Starting AP on War Declaration</Label>
                            <Input
                                id="war-declaration-action-points"
                                type="number"
                                value={warSettings.war_declaration_action_points || ''}
                                onChange={e => handleAPChange('war_declaration_action_points', e.target.value)}
                                className="bg-slate-600 border-slate-500 text-white"
                                placeholder="e.g., 3"
                            />
                            <p className="text-xs text-slate-400">Action points granted to the attacker immediately upon declaring war.</p>
                        </div>
                    </div>
                </div>

                <div className="space-y-8">
                    {attackTypes.map(type => (
                        <div key={type} className="p-4 bg-slate-700/50 rounded-lg">
                             <h3 className="text-lg font-medium text-white mb-4 capitalize">{attackLabels[type]}</h3>
                             <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                <div className="space-y-2">
                                    <Label className="text-slate-300 text-xs">Min Resistance Dmg</Label>
                                    <Input type="number" value={warSettings[type]?.min_damage || 0} onChange={e => handleChange(type, 'min_damage', e.target.value)} className="bg-slate-600 border-slate-500 text-white" />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-slate-300 text-xs">Max Resistance Dmg</Label>
                                    <Input type="number" value={warSettings[type]?.max_damage || 0} onChange={e => handleChange(type, 'max_damage', e.target.value)} className="bg-slate-600 border-slate-500 text-white" />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-slate-300 text-xs">Min Civilian Casualties</Label>
                                    <Input type="number" value={warSettings[type]?.min_civilian_casualties || 0} onChange={e => handleChange(type, 'min_civilian_casualties', e.target.value)} className="bg-slate-600 border-slate-500 text-white" />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-slate-300 text-xs">Max Civilian Casualties</Label>
                                    <Input type="number" value={warSettings[type]?.max_civilian_casualties || 0} onChange={e => handleChange(type, 'max_civilian_casualties', e.target.value)} className="bg-slate-600 border-slate-500 text-white" />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-slate-300 text-xs">Min Infra Slots Dmg</Label>
                                    <Input type="number" value={warSettings[type]?.min_infra_damage || 0} onChange={e => handleChange(type, 'min_infra_damage', e.target.value)} className="bg-slate-600 border-slate-500 text-white" />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-slate-300 text-xs">Max Infra Slots Dmg</Label>
                                    <Input type="number" value={warSettings[type]?.max_infra_damage || 0} onChange={e => handleChange(type, 'max_infra_damage', e.target.value)} className="bg-slate-600 border-slate-500 text-white" />
                                 </div>
                                 <div className="space-y-2">
                                    <Label className="text-slate-300 text-xs">Min Buildings Dmg</Label>
                                    <Input type="number" value={warSettings[type]?.min_improvement_damage || 0} onChange={e => handleChange(type, 'min_improvement_damage', e.target.value)} className="bg-slate-600 border-slate-500 text-white" />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-slate-300 text-xs">Max Buildings Dmg</Label>
                                    <Input type="number" value={warSettings[type]?.max_improvement_damage || 0} onChange={e => handleChange(type, 'max_improvement_damage', e.target.value)} className="bg-slate-600 border-slate-500 text-white" />
                                </div>
                                {(type !== 'bombardment' && type !== 'nuclear_strike') && (
                                    <>
                                        <div className="space-y-2">
                                            <Label className="text-slate-300 text-xs">Min Attacker Loss %</Label>
                                            <Input type="number" value={warSettings[type]?.min_attacker_casualties_percent || 0} onChange={e => handleChange(type, 'min_attacker_casualties_percent', e.target.value)} className="bg-slate-600 border-slate-500 text-white" />
                                        </div>
                                        <div className="space-y-2">
                                            <Label className="text-slate-300 text-xs">Max Attacker Loss %</Label>
                                            <Input type="number" value={warSettings[type]?.max_attacker_casualties_percent || 0} onChange={e => handleChange(type, 'max_attacker_casualties_percent', e.target.value)} className="bg-slate-600 border-slate-500 text-white" />
                                        </div>
                                        <div className="space-y-2">
                                            <Label className="text-slate-300 text-xs">Min Defender Loss %</Label>
                                            <Input type="number" value={warSettings[type]?.min_defender_casualties_percent || 0} onChange={e => handleChange(type, 'min_defender_casualties_percent', e.target.value)} className="bg-slate-600 border-slate-500 text-white" />
                                        </div>
                                        <div className="space-y-2">
                                            <Label className="text-slate-300 text-xs">Max Defender Loss %</Label>
                                            <Input type="number" value={warSettings[type]?.max_defender_casualties_percent || 0} onChange={e => handleChange(type, 'max_defender_casualties_percent', e.target.value)} className="bg-slate-600 border-slate-500 text-white" />
                                        </div>
                                    </>
                                )}
                             </div>
                        </div>
                    ))}
                </div>

                <Button onClick={handleSave} disabled={isSaving} className="bg-blue-600 hover:bg-blue-700">
                    {isSaving ? "Saving..." : "Save Warfare Mechanics"}
                </Button>
            </CardContent>
        </Card>
    );
}


function CityCostConfig() {
    const [config, setConfig] = useState(null);
    const [baseCost, setBaseCost] = useState(500000);
    const [scalingFactor, setScalingFactor] = useState(1.5);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [feedback, setFeedback] = useState(null);

    useEffect(() => {
        loadConfig();
    }, []);

    const loadConfig = async () => {
        setIsLoading(true);
        try {
            const gameConfigList = await GameConfig.list();
            const gameConfig = gameConfigList && gameConfigList.length > 0 ? gameConfigList[0] : null;
            setConfig(gameConfig);
            setBaseCost(gameConfig?.city_creation_base_cost || 500000);
            setScalingFactor(gameConfig?.city_creation_scaling_factor || 1.5);
        } catch (error) {
            setFeedback({ type: 'error', message: 'Failed to load city cost settings.' });
        }
        setIsLoading(false);
    };

    const handleSave = async () => {
        setIsSaving(true);
        setFeedback(null);
        try {
            const payload = { 
                ...(config || {}), 
                city_creation_base_cost: parseFloat(baseCost) || 500000,
                city_creation_scaling_factor: parseFloat(scalingFactor) || 1.5
            };
            if (config?.id) {
                await GameConfig.update(config.id, payload);
            } else {
                await GameConfig.create({
                    turn_duration_minutes: 60,
                    resource_production_rates: {},
                    city_improvement_effects: {},
                    city_improvement_costs: {},
                    unit_costs: {},
                    unit_resource_requirements: {},
                    power_plant_settings: {},
                    war_settings: {},
                    infrastructure_cost_per_point: 1000,
                    infrastructure_scaling_factor: 1.02,
                    ...payload
                });
            }
            await loadConfig();
            setFeedback({ type: 'success', message: 'City cost settings updated successfully!' });
        } catch (error) {
            setFeedback({ type: 'error', message: 'Failed to save city cost settings.' });
        }
        setIsSaving(false);
    };

    const calculateCityCostPreview = (cityNumber) => {
        const cost = parseFloat(baseCost) * Math.pow(parseFloat(scalingFactor), cityNumber - 1);
        return Math.floor(cost);
    };

    if (isLoading) {
        return <p className="text-slate-400">Loading city cost settings...</p>;
    }

    return (
        <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
            <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                    <Building className="w-5 h-5 text-green-400" />
                    City Creation Costs
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                {feedback && (
                    <div className={`p-3 rounded-lg text-sm ${feedback.type === 'success' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                        {feedback.message}
                    </div>
                )}
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="base-cost" className="text-slate-300">Base Cost ($)</Label>
                            <Input 
                                id="base-cost"
                                type="number" 
                                value={baseCost} 
                                onChange={e => setBaseCost(e.target.value)} 
                                className="bg-slate-700 border-slate-600 text-white"
                            />
                            <p className="text-xs text-slate-400">Cost of the first city</p>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="scaling-factor" className="text-slate-300">Scaling Factor</Label>
                            <Input 
                                id="scaling-factor"
                                type="number" 
                                step="0.1"
                                value={scalingFactor} 
                                onChange={e => setScalingFactor(e.target.value)} 
                                className="bg-slate-700 border-slate-600 text-white"
                            />
                            <p className="text-xs text-slate-400">Each city costs base_cost × (scaling_factor ^ (city_number - 1))</p>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <h3 className="text-lg font-medium text-white">Cost Preview</h3>
                        <div className="bg-slate-700/50 p-4 rounded-lg space-y-2">
                            {[2, 3, 4, 5, 10].map(cityNum => (
                                <div key={cityNum} className="flex justify-between text-sm">
                                    <span className="text-slate-300">City #{cityNum}:</span>
                                    <span className="text-amber-400 font-medium">
                                        ${calculateCityCostPreview(cityNum).toLocaleString()}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <Button onClick={handleSave} disabled={isSaving} className="bg-blue-600 hover:bg-blue-700">
                    {isSaving ? "Saving..." : "Save City Cost Settings"}
                </Button>
            </CardContent>
        </Card>
    );
}

function EconomicConfig() {
    const [config, setConfig] = useState(null);
    const [cityImprovementCosts, setCityImprovementCosts] = useState({});
    const [cityImprovementEffects, setCityImprovementEffects] = useState({});
    const [resourceProductionRates, setResourceProductionRates] = useState({});
    const [sellPercentage, setSellPercentage] = useState(75);
    const [landSellPercentage, setLandSellPercentage] = useState(50);
    const [infrastructureSellPercentage, setInfrastructureSellPercentage] = useState(50);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [feedback, setFeedback] = useState(null);

    const improvementTypes = [
        'banks', 'factories', 'shopping_malls', 'corporate_offices', 'logistics_hubs',
        'hospitals', 'schools', 'coal_power_plants', 'nuclear_power_plants',
        'uranium_mines', 'coal_mines', 'iron_mines', 'steel_mills', 'aluminum_smelters',
        'bauxite_mines', 'oil_wells', 'farms', 'copper_mines', 'gold_mines',
        'diamond_mines', 'military_bases', 'airports', 'seaports', 'forestry'
    ];

    const resourceTypes = [
        'uranium_mines', 'coal_mines', 'iron_mines', 'steel_mills', 'aluminum_smelters',
        'bauxite_mines', 'oil_wells', 'farms', 'copper_mines', 'gold_mines',
        'diamond_mines', 'forestry'
    ];

    useEffect(() => {
        loadConfig();
    }, []);

    const loadConfig = async () => {
        setIsLoading(true);
        try {
            const gameConfigList = await GameConfig.list();
            const gameConfig = gameConfigList[0];
            if (gameConfig) {
                setConfig(gameConfig);
                setCityImprovementCosts(gameConfig.city_improvement_costs || {});
                setCityImprovementEffects(gameConfig.city_improvement_effects || {});
                setResourceProductionRates(gameConfig.resource_production_rates || {});
                setSellPercentage(gameConfig.improvement_sell_percentage || 75);
                setLandSellPercentage(gameConfig.land_sell_percentage || 50);
                setInfrastructureSellPercentage(gameConfig.infrastructure_sell_percentage || 50);
            }
        } catch (error) {
            setFeedback({ type: 'error', message: 'Failed to load economic config.' });
        }
        setIsLoading(false);
    };

    const handleSave = async () => {
        setIsSaving(true);
        setFeedback(null);
        try {
            const payload = {
                ...(config || {}),
                city_improvement_costs: cityImprovementCosts,
                city_improvement_effects: cityImprovementEffects,
                resource_production_rates: resourceProductionRates,
                improvement_sell_percentage: sellPercentage,
                land_sell_percentage: landSellPercentage,
                infrastructure_sell_percentage: infrastructureSellPercentage
            };

            if (config?.id) {
                await GameConfig.update(config.id, payload);
            } else {
                await GameConfig.create({
                    turn_duration_minutes: 60,
                    war_settings: {},
                    unit_costs: {},
                    unit_resource_requirements: {},
                    power_plant_settings: {},
                    city_creation_base_cost: 500000,
                    city_creation_scaling_factor: 1.5,
                    infrastructure_cost_per_point: 1000,
                    infrastructure_scaling_factor: 1.02,
                    ...payload
                });
            }
            await loadConfig();
            setFeedback({ type: 'success', message: 'Economic settings updated successfully!' });
        } catch (error) {
            setFeedback({ type: 'error', message: 'Failed to save economic settings.' });
        }
        setIsSaving(false);
    };

    const handleCostChange = (improvement, value) => {
        setCityImprovementCosts(prev => ({
            ...prev,
            [improvement]: parseFloat(value) || 0
        }));
    };

    const handleEffectChange = (improvement, effect, value) => {
        setCityImprovementEffects(prev => ({
            ...prev,
            [improvement]: {
                ...prev[improvement],
                [effect]: parseFloat(value) || 0
            }
        }));
    };

    const handleProductionChange = (resource, value) => {
        setResourceProductionRates(prev => ({
            ...prev,
            [resource]: parseFloat(value) || 0
        }));
    };

    if (isLoading) {
        return <p className="text-slate-400">Loading economic configuration...</p>;
    }

    return (
        <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
            <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                    <Coins className="w-5 h-5 text-amber-400" />
                    Economic Configuration
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                {feedback && (
                    <div className={`p-3 rounded-lg text-sm ${feedback.type === 'success' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                        {feedback.message}
                    </div>
                )}
                
                <div className="p-4 bg-slate-700/50 rounded-lg">
                    <h3 className="text-lg font-medium text-white mb-4">Global Economic Settings</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="sell-percentage" className="text-slate-300">Building Sell Refund (%)</Label>
                            <Input
                                id="sell-percentage"
                                type="number"
                                value={sellPercentage}
                                onChange={(e) => setSellPercentage(Number(e.target.value))}
                                className="bg-slate-700 border-slate-600 text-white"
                                placeholder="e.g., 75"
                                min="0"
                                max="100"
                            />
                            <p className="text-xs text-slate-400">Percentage of cost refunded when selling buildings.</p>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="land-sell-percentage" className="text-slate-300">Land Sell Refund (%)</Label>
                            <Input
                                id="land-sell-percentage"
                                type="number"
                                value={landSellPercentage}
                                onChange={(e) => setLandSellPercentage(Number(e.target.value))}
                                className="bg-slate-700 border-slate-600 text-white"
                                placeholder="e.g., 50"
                                min="0"
                                max="100"
                            />
                            <p className="text-xs text-slate-400">Percentage of cost refunded when selling land.</p>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="infrastructure-sell-percentage" className="text-slate-300">Infrastructure Sell Refund (%)</Label>
                            <Input
                                id="infrastructure-sell-percentage"
                                type="number"
                                value={infrastructureSellPercentage}
                                onChange={(e) => setInfrastructureSellPercentage(Number(e.target.value))}
                                className="bg-slate-700 border-slate-600 text-white"
                                placeholder="e.g., 50"
                                min="0"
                                max="100"
                            />
                            <p className="text-xs text-slate-400">Percentage of cost refunded when selling infrastructure.</p>
                        </div>
                    </div>
                </div>

                <Tabs defaultValue="costs" className="w-full">
                    <TabsList className="grid w-full grid-cols-3 bg-slate-700">
                        <TabsTrigger value="costs">Building Costs</TabsTrigger>
                        <TabsTrigger value="effects">Building Effects</TabsTrigger>
                        <TabsTrigger value="production">Resource Production</TabsTrigger>
                    </TabsList>

                    <TabsContent value="costs" className="mt-6">
                        <h3 className="text-lg font-medium text-white mb-4">City Improvement Costs</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {improvementTypes.map(improvement => (
                                <div key={improvement} className="space-y-2">
                                    <Label className="text-slate-300 capitalize">
                                        {improvement.replace(/_/g, ' ')}
                                    </Label>
                                    <Input
                                        type="number"
                                        value={cityImprovementCosts[improvement] || ''}
                                        onChange={(e) => handleCostChange(improvement, e.target.value)}
                                        className="bg-slate-700 border-slate-600 text-white"
                                        placeholder="0"
                                    />
                                </div>
                            ))}
                        </div>
                    </TabsContent>

                    <TabsContent value="effects" className="mt-6">
                        <h3 className="text-lg font-medium text-white mb-4">City Improvement Effects</h3>
                        <div className="space-y-6">
                            {improvementTypes.map(improvement => (
                                <div key={improvement} className="p-4 bg-slate-700/50 rounded-lg">
                                    <h4 className="text-white font-medium mb-3 capitalize">
                                        {improvement.replace(/_/g, ' ')}
                                    </h4>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <div className="space-y-2">
                                            <Label className="text-slate-300">Income per Turn</Label>
                                            <Input
                                                type="number"
                                                value={cityImprovementEffects[improvement]?.income || ''}
                                                onChange={(e) => handleEffectChange(improvement, 'income', e.target.value)}
                                                className="bg-slate-600 border-slate-500 text-white"
                                                placeholder="0"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label className="text-slate-300">Happiness Effect</Label>
                                            <Input
                                                type="number"
                                                value={cityImprovementEffects[improvement]?.happiness || ''}
                                                onChange={(e) => handleEffectChange(improvement, 'happiness', e.target.value)}
                                                className="bg-slate-600 border-slate-500 text-white"
                                                placeholder="0"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label className="text-slate-300">Pollution Effect</Label>
                                            <Input
                                                type="number"
                                                value={cityImprovementEffects[improvement]?.pollution || ''}
                                                onChange={(e) => handleEffectChange(improvement, 'pollution', e.target.value)}
                                                className="bg-slate-600 border-slate-500 text-white"
                                                placeholder="0"
                                            />
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </TabsContent>

                    <TabsContent value="production" className="mt-6">
                        <h3 className="text-lg font-medium text-white mb-4">Resource Production Rates</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {resourceTypes.map(resource => (
                                <div key={resource} className="space-y-2">
                                    <Label className="text-slate-300 capitalize">
                                        {resource.replace(/_/g, ' ')} (per turn)
                                    </Label>
                                    <Input
                                        type="number"
                                        value={resourceProductionRates[resource] || ''}
                                        onChange={(e) => handleProductionChange(resource, e.target.value)}
                                        className="bg-slate-700 border-slate-600 text-white"
                                        placeholder="0"
                                    />
                                </div>
                            ))}
                        </div>
                    </TabsContent>
                </Tabs>

                <Button onClick={handleSave} disabled={isSaving} className="bg-blue-600 hover:bg-blue-700 mt-6">
                    {isSaving ? "Saving..." : "Save Economic Configuration"}
                </Button>
            </CardContent>
        </Card>
    );
}

function MilitaryConfig() {
    const [config, setConfig] = useState(null);
    const [unitCosts, setUnitCosts] = useState({});
    const [unitResourceRequirements, setUnitResourceRequirements] = useState({});
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [feedback, setFeedback] = useState(null);

    const unitTypes = ['soldiers', 'tanks', 'aircraft', 'warships', 'conventional_bombs', 'nuclear_weapons'];
    const resourceTypes = ['iron', 'steel', 'aluminum', 'oil', 'uranium', 'copper'];

    useEffect(() => {
        loadConfig();
    }, []);

    const loadConfig = async () => {
        setIsLoading(true);
        try {
            const gameConfigList = await GameConfig.list();
            const gameConfig = gameConfigList[0];
            if (gameConfig) {
                setConfig(gameConfig);
                setUnitCosts(gameConfig.unit_costs || {});
                setUnitResourceRequirements(gameConfig.unit_resource_requirements || {});
            }
        } catch (error) {
            setFeedback({ type: 'error', message: 'Failed to load military config.' });
        }
        setIsLoading(false);
    };

    const handleSave = async () => {
        setIsSaving(true);
        setFeedback(null);
        try {
            const payload = {
                ...(config || {}),
                unit_costs: unitCosts,
                unit_resource_requirements: unitResourceRequirements
            };

            if (config?.id) {
                await GameConfig.update(config.id, payload);
            } else {
                await GameConfig.create({
                    turn_duration_minutes: 60,
                    resource_production_rates: {},
                    city_improvement_effects: {},
                    city_improvement_costs: {},
                    war_settings: {},
                    power_plant_settings: {},
                    city_creation_base_cost: 500000,
                    city_creation_scaling_factor: 1.5,
                    infrastructure_cost_per_point: 1000,
                    infrastructure_scaling_factor: 1.02,
                    ...payload
                });
            }
            await loadConfig();
            setFeedback({ type: 'success', message: 'Military settings updated successfully!' });
        } catch (error) {
            setFeedback({ type: 'error', message: 'Failed to save military settings.' });
        }
        setIsSaving(false);
    };

    const handleCostChange = (unit, value) => {
        setUnitCosts(prev => ({
            ...prev,
            [unit]: parseFloat(value) || 0
        }));
    };

    const handleResourceRequirementChange = (unit, resource, value) => {
        setUnitResourceRequirements(prev => ({
            ...prev,
            [unit]: {
                ...prev[unit],
                [resource]: parseFloat(value) || 0
            }
        }));
    };

    if (isLoading) {
        return <p className="text-slate-400">Loading military configuration...</p>;
    }

    return (
        <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
            <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                    <Shield className="w-5 h-5 text-red-400" />
                    Military Production Configuration
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                {feedback && (
                    <div className={`p-3 rounded-lg text-sm ${feedback.type === 'success' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                        {feedback.message}
                    </div>
                )}

                <Tabs defaultValue="costs" className="w-full">
                    <TabsList className="grid w-full grid-cols-2 bg-slate-700">
                        <TabsTrigger value="costs">Unit Costs</TabsTrigger>
                        <TabsTrigger value="resources">Resource Requirements</TabsTrigger>
                    </TabsList>

                    <TabsContent value="costs" className="mt-6">
                        <h3 className="text-lg font-medium text-white mb-4">Unit Purchase Costs</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {unitTypes.map(unit => (
                                <div key={unit} className="space-y-2">
                                    <Label className="text-slate-300 capitalize">
                                        {unit.replace(/_/g, ' ')}
                                    </Label>
                                    <Input
                                        type="number"
                                        value={unitCosts[unit] || ''}
                                        onChange={(e) => handleCostChange(unit, e.target.value)}
                                        className="bg-slate-700 border-slate-600 text-white"
                                        placeholder="0"
                                    />
                                </div>
                            ))}
                        </div>
                    </TabsContent>

                    <TabsContent value="resources" className="mt-6">
                        <h3 className="text-lg font-medium text-white mb-4">Resource Requirements per Unit</h3>
                        <div className="space-y-6">
                            {unitTypes.map(unit => (
                                <div key={unit} className="p-4 bg-slate-700/50 rounded-lg">
                                    <h4 className="text-white font-medium mb-3 capitalize">
                                        {unit.replace(/_/g, ' ')}
                                    </h4>
                                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                                        {resourceTypes.map(resource => (
                                            <div key={resource} className="space-y-2">
                                                <Label className="text-slate-300 capitalize text-xs">
                                                    {resource}
                                                </Label>
                                                <Input
                                                    type="number"
                                                    value={unitResourceRequirements[unit]?.[resource] || ''}
                                                    onChange={(e) => handleResourceRequirementChange(unit, resource, e.target.value)}
                                                    className="bg-slate-600 border-slate-500 text-white"
                                                    placeholder="0"
                                                />
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </TabsContent>
                </Tabs>

                <Button onClick={handleSave} disabled={isSaving} className="bg-blue-600 hover:bg-blue-700 mt-6">
                    {isSaving ? "Saving..." : "Save Military Configuration"}
                </Button>
            </CardContent>
        </Card>
    );
}

function MarketplaceManagement() {
    const [listings, setListings] = useState([]);
    const [buyOrders, setBuyOrders] = useState([]);
    const [nations, setNations] = useState({});
    const [isLoading, setIsLoading] = useState(true);
    const [isDeleting, setIsDeleting] = useState({});
    const [feedback, setFeedback] = useState(null);

    useEffect(() => {
        loadMarketplaceData();
    }, []);

    const loadMarketplaceData = async () => {
        setIsLoading(true);
        try {
            const [listingsData, ordersData, nationsData] = await Promise.all([
                MarketListing.list('-created_date'),
                BuyOrder.list('-created_date'),
                Nation.list()
            ]);

            setListings(listingsData);
            setBuyOrders(ordersData);

            const nationMap = {};
            nationsData.forEach(n => {
                nationMap[n.id] = n.name;
            });
            setNations(nationMap);
        } catch (error) {
            console.error("Failed to load marketplace data", error);
            setFeedback({ type: 'error', message: 'Failed to load marketplace data.' });
        }
        setIsLoading(false);
    };

    const handleDeleteListing = async (listingId) => {
        setIsDeleting({ ...isDeleting, [listingId]: true });
        try {
            await MarketListing.delete(listingId);
            setFeedback({ type: 'success', message: 'Market listing deleted successfully.' });
            loadMarketplaceData();
        } catch (error) {
            console.error("Failed to delete listing", error);
            setFeedback({ type: 'error', message: 'Failed to delete listing.' });
        }
        setIsDeleting({ ...isDeleting, [listingId]: false });
    };

    const handleDeleteBuyOrder = async (orderId) => {
        setIsDeleting({ ...isDeleting, [orderId]: true });
        try {
            await BuyOrder.delete(orderId);
            setFeedback({ type: 'success', message: 'Buy order deleted successfully.' });
            loadMarketplaceData();
        } catch (error) {
            console.error("Failed to delete buy order", error);
            setFeedback({ type: 'error', message: 'Failed to delete buy order.' });
        }
        setIsDeleting({ ...isDeleting, [orderId]: false });
    };

    const handleClearAllListings = async () => {
        setIsLoading(true);
        setFeedback(null);
        try {
            const deletePromises = listings.map(listing => MarketListing.delete(listing.id));
            await Promise.all(deletePromises);
            setFeedback({ type: 'success', message: `Deleted ${listings.length} market listings.` });
            loadMarketplaceData();
        } catch (error) {
            console.error("Failed to clear listings", error);
            setFeedback({ type: 'error', message: 'Failed to clear all listings.' });
        }
        setIsLoading(false);
    };

    const handleClearAllOrders = async () => {
        setIsLoading(true);
        setFeedback(null);
        try {
            const deletePromises = buyOrders.map(order => BuyOrder.delete(order.id));
            await Promise.all(deletePromises);
            setFeedback({ type: 'success', message: `Deleted ${buyOrders.length} buy orders.` });
            loadMarketplaceData();
        } catch (error) {
            console.error("Failed to clear orders", error);
            setFeedback({ type: 'error', message: 'Failed to clear all orders.' });
        }
        setIsLoading(false);
    };

    if (isLoading) return <p className="text-slate-400">Loading marketplace data...</p>;

    return (
        <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
            <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                    <Settings className="w-5 h-5 text-purple-400" />
                    Marketplace Management
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                {feedback && (
                    <div className={`p-3 rounded-lg flex items-center gap-2 text-sm ${feedback.type === 'success' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                        {feedback.message}
                    </div>
                )}

                <div className="flex gap-4 mb-6">
                    <Button
                        onClick={handleClearAllListings}
                        disabled={isLoading || listings.length === 0}
                        variant="destructive"
                        className="bg-red-600 hover:bg-red-700"
                    >
                        Clear All Listings ({listings.length})
                    </Button>
                    <Button
                        onClick={handleClearAllOrders}
                        disabled={isLoading || buyOrders.length === 0}
                        variant="destructive"
                        className="bg-red-600 hover:bg-red-700"
                    >
                        Clear All Buy Orders ({buyOrders.length})
                    </Button>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                    <div>
                        <h3 className="text-lg font-medium text-white mb-4">Market Listings</h3>
                        <div className="space-y-3 max-h-96 overflow-y-auto">
                            {listings.length === 0 ? (
                                <p className="text-slate-400 text-sm">No market listings found.</p>
                            ) : (
                                listings.map((listing) => (
                                    <div key={listing.id} className="p-3 bg-slate-700/50 rounded-lg">
                                        <div className="flex justify-between items-start mb-2">
                                            <div>
                                                <span className="text-white font-medium capitalize">{listing.resource_type}</span>
                                                <Badge className={`ml-2 ${listing.status === 'active' ? 'bg-green-500/20 text-green-400' : 'bg-slate-500/20 text-slate-400'}`}>
                                                    {listing.status}
                                                </Badge>
                                            </div>
                                            <Button
                                                onClick={() => handleDeleteListing(listing.id)}
                                                disabled={isDeleting[listing.id]}
                                                variant="destructive"
                                                size="sm"
                                            >
                                                {isDeleting[listing.id] ? "Deleting..." : "Delete"}
                                            </Button>
                                        </div>
                                        <div className="text-sm text-slate-400">
                                            <div>Seller: {nations[listing.seller_nation_id] || 'Unknown Nation'}</div>
                                            <div>Quantity: {listing.quantity.toLocaleString()}</div>
                                            <div>Price: ${listing.price_per_unit.toLocaleString()}/unit</div>
                                            <div>Total: ${listing.total_value.toLocaleString()}</div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    <div>
                        <h3 className="text-lg font-medium text-white mb-4">Buy Orders</h3>
                        <div className="space-y-3 max-h-96 overflow-y-auto">
                            {buyOrders.length === 0 ? (
                                <p className="text-slate-400 text-sm">No buy orders found.</p>
                            ) : (
                                buyOrders.map((order) => (
                                    <div key={order.id} className="p-3 bg-slate-700/50 rounded-lg">
                                        <div className="flex justify-between items-start mb-2">
                                            <div>
                                                <span className="text-white font-medium capitalize">{order.resource_type}</span>
                                                <Badge className={`ml-2 ${order.status === 'active' ? 'bg-blue-500/20 text-blue-400' : 'bg-slate-500/20 text-slate-400'}`}>
                                                    {order.status}
                                                </Badge>
                                            </div>
                                            <Button
                                                onClick={() => handleDeleteBuyOrder(order.id)}
                                                disabled={isDeleting[order.id]}
                                                variant="destructive"
                                                size="sm"
                                            >
                                                {isDeleting[order.id] ? "Deleting..." : "Delete"}
                                            </Button>
                                        </div>
                                        <div className="text-sm text-slate-400">
                                            <div>Buyer: {nations[order.buyer_nation_id] || 'Unknown Nation'}</div>
                                            <div>Quantity: {order.quantity.toLocaleString()}</div>
                                            <div>Max Price: ${order.max_price_per_unit.toLocaleString()}/unit</div>
                                            <div>Budget: ${order.total_budget.toLocaleString()}</div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

function UserManagement() {
    const [users, setUsers] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isUpdating, setIsUpdating] = useState({});
    const [feedback, setFeedback] = useState(null);

    useEffect(() => {
        loadUsers();
    }, []);

    const loadUsers = async () => {
        setIsLoading(true);
        try {
            const userData = await User.list();
            setUsers(userData);
        } catch (error) {
            console.error("Failed to load users", error);
            setFeedback({ type: 'error', message: 'Failed to load users.' });
        }
        setIsLoading(false);
    };

    const handleRoleChange = async (userId, newRole) => {
        setIsUpdating({ ...isUpdating, [userId]: true });
        try {
            await User.update(userId, { role: newRole });
            setFeedback({ type: 'success', message: 'User role updated successfully!' });
            loadUsers();
        } catch (error) {
            console.error("Failed to update user role", error);
            setFeedback({ type: 'error', message: 'Failed to update user role.' });
        }
        setIsUpdating({ ...isUpdating, [userId]: false });
    };

    if (isLoading) return <p className="text-slate-400">Loading users...</p>;

    return (
        <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
            <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                    <Users className="w-5 h-5 text-blue-400" />
                    User Management
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                {feedback && (
                    <div className={`p-3 rounded-lg text-sm ${feedback.type === 'success' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                        {feedback.message}
                    </div>
                )}
                
                <div className="space-y-3">
                    {users.map((user) => (
                        <div key={user.id} className="flex items-center justify-between p-3 bg-slate-700/50 rounded-lg">
                            <div>
                                <div className="text-white font-medium">{user.full_name || user.email}</div>
                                <div className="text-sm text-slate-400">{user.email}</div>
                                {user.is_banned && (
                                    <Badge variant="destructive" className="mt-1 bg-red-500/20 text-red-400">Banned</Badge>
                                )}
                            </div>
                            <div className="flex items-center gap-2">
                                <Select 
                                    value={user.role || 'user'} 
                                    onValueChange={(newRole) => handleRoleChange(user.id, newRole)}
                                    disabled={isUpdating[user.id]}
                                >
                                    <SelectTrigger className="w-32 bg-slate-600 border-slate-500">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="user">User</SelectItem>
                                        <SelectItem value="admin">Admin</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}

function NationManagement() {
    const [nations, setNations] = useState([]);
    const [resources, setResources] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [feedback, setFeedback] = useState(null);
    const [editingNation, setEditingNation] = useState(null);
    const [editedData, setEditedData] = useState({});

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        setIsLoading(true);
        try {
            const [nationsData, resourcesData] = await Promise.all([
                Nation.list(),
                Resource.list()
            ]);
            // Display all nations, active or not, for admin purposes
            setNations(nationsData); 
            setResources(resourcesData);
        } catch (error) {
            setFeedback({ type: 'error', message: 'Failed to load nation data.' });
        }
        setIsLoading(false);
    };

    const handleEdit = (nation) => {
        const nationResources = resources.find(r => r.nation_id === nation.id) || {};
        setEditingNation(nation);
        setEditedData({ ...nation, resources: { ...nationResources } });
    };

    const handleSave = async () => {
        if (!editingNation) return;
        setIsLoading(true);
        try {
            const { resources: updatedResources, ...nationData } = editedData;
            
            const originalResource = resources.find(r => r.nation_id === editingNation.id);

            await Nation.update(editingNation.id, nationData);
            if (originalResource) {
                await Resource.update(originalResource.id, updatedResources);
            }

            setFeedback({ type: 'success', message: 'Nation updated successfully!' });
            setEditingNation(null);
            loadData();
        } catch (error) {
            setFeedback({ type: 'error', message: `Failed to save: ${error.message}` });
        }
        setIsLoading(false);
    };
    
    const handleFieldChange = (field, value) => {
        const numericFields = ['treasury', 'population', 'territory', 'cities', 'action_points'];
        
        let processedValue = value;
        if (numericFields.includes(field)) {
             processedValue = Number(value);
        }
        
        setEditedData(prev => ({ ...prev, [field]: processedValue }));
    };

    const handleResourceChange = (resource, value) => {
        setEditedData(prev => ({
            ...prev,
            resources: { ...prev.resources, [resource]: Number(value) }
        }));
    };

    const handleBanNation = async () => {
        if (!editingNation) return;
        if (!window.confirm(`Are you sure you want to ban the nation "${editingNation.name}"? This will deactivate the nation and prevent the user from re-joining.`)) return;

        setIsLoading(true);
        try {
            // Assuming nation.created_by stores the user's email
            const users = await User.filter({ email: editingNation.created_by });
            if (users.length === 0) {
                throw new Error("Could not find the user associated with this nation.");
            }
            const userToBan = users[0];

            await User.update(userToBan.id, { is_banned: true });
            await Nation.update(editingNation.id, { active: false });

            setFeedback({ type: 'success', message: `Nation "${editingNation.name}" has been banned.` });
            setEditingNation(null);
            loadData();
        } catch (error) {
            setFeedback({ type: 'error', message: `Failed to ban nation: ${error.message}` });
        }
        setIsLoading(false);
    };

    const filteredNations = nations.filter(n =>
        n.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        n.leader_name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div>
            <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
                <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                        <Globe className="w-5 h-5 text-green-400" />
                        Nation Management
                    </CardTitle>
                    <CardDescription>View and edit all active nations in the game.</CardDescription>
                </CardHeader>
                <CardContent>
                    {feedback && <div className={`mb-4 p-3 rounded-lg text-sm ${feedback.type === 'success' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>{feedback.message}</div>}
                    <Input
                        placeholder="Search for a nation..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="mb-4 bg-slate-700 border-slate-600"
                    />
                    <div className="space-y-2 max-h-96 overflow-y-auto">
                        {filteredNations.map(nation => (
                            <div key={nation.id} className="flex justify-between items-center bg-slate-700/50 p-3 rounded-lg">
                                <div>
                                    <p className="font-bold text-white">{nation.name} {nation.active ? '' : '(Inactive)'}</p>
                                    <p className="text-sm text-slate-400">{nation.leader_name}</p>
                                    <p className="text-xs text-slate-500">Created by: {nation.created_by}</p>
                                </div>
                                <Button onClick={() => handleEdit(nation)}>Edit</Button>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>

            {editingNation && (
                 <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[999]">
                    <Card className="w-full max-w-2xl bg-slate-800 border-slate-700">
                        <CardHeader>
                            <CardTitle>Editing: {editingNation.name}</CardTitle>
                        </CardHeader>
                        <CardContent className="max-h-[70vh] overflow-y-auto space-y-4">
                            <Tabs defaultValue="general">
                                <TabsList className="grid grid-cols-2 w-full">
                                    <TabsTrigger value="general">General Info</TabsTrigger>
                                    <TabsTrigger value="resources">Resources</TabsTrigger>
                                </TabsList>
                                <TabsContent value="general" className="pt-4 space-y-3">
                                    <div className="grid grid-cols-2 gap-4">
                                        <div><Label>Nation Name</Label><Input value={editedData.name} onChange={e => handleFieldChange('name', e.target.value)} className="bg-slate-700 border-slate-600"/></div>
                                        <div><Label>Leader Name</Label><Input value={editedData.leader_name} onChange={e => handleFieldChange('leader_name', e.target.value)} className="bg-slate-700 border-slate-600"/></div>
                                        <div><Label>Treasury</Label><Input type="number" value={editedData.treasury} onChange={e => handleFieldChange('treasury', e.target.value)} className="bg-slate-700 border-slate-600"/></div>
                                        <div><Label>Population</Label><Input type="number" value={editedData.population} onChange={e => handleFieldChange('population', e.target.value)} className="bg-slate-700 border-slate-600"/></div>
                                        <div><Label>Territory</Label><Input type="number" value={editedData.territory} onChange={e => handleFieldChange('territory', e.target.value)} className="bg-slate-700 border-slate-600"/></div>
                                        <div><Label>Cities</Label><Input type="number" value={editedData.cities} onChange={e => handleFieldChange('cities', e.target.value)} className="bg-slate-700 border-slate-600"/></div>
                                        <div><Label>Action Points</Label><Input type="number" value={editedData.action_points} onChange={e => handleFieldChange('action_points', e.target.value)} className="bg-slate-700 border-slate-600"/></div>
                                    </div>
                                </TabsContent>
                                <TabsContent value="resources" className="pt-4">
                                    <div className="grid grid-cols-3 gap-4">
                                        {Object.keys(Resource.schema().properties).filter(key => !['nation_id', 'id', 'created_date', 'updated_date'].includes(key)).map(resKey => (
                                             <div key={resKey}><Label className="capitalize">{resKey}</Label><Input type="number" value={editedData.resources?.[resKey] || 0} onChange={e => handleResourceChange(resKey, e.target.value)} className="bg-slate-700 border-slate-600"/></div>
                                        ))}
                                    </div>
                                </TabsContent>
                            </Tabs>
                            <div className="flex justify-between items-center pt-4 border-t border-slate-600">
                                <Button variant="destructive" onClick={handleBanNation} disabled={isLoading}>
                                    {isLoading ? 'Processing...' : 'Ban Nation'}
                                </Button>
                                <div className="flex gap-2">
                                    <Button variant="outline" onClick={() => setEditingNation(null)}>Cancel</Button>
                                    <Button onClick={handleSave} disabled={isLoading}>{isLoading ? 'Saving...' : 'Save Changes'}</Button>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                 </div>
            )}
        </div>
    );
}

function AllianceManagement() {
    const [alliances, setAlliances] = useState([]);
    const [nations, setNations] = useState({});
    const [isLoading, setIsLoading] = useState(true);
    const [isDisbanding, setIsDisbanding] = useState({});
    const [feedback, setFeedback] = useState(null);
    const [editingAlliance, setEditingAlliance] = useState(null);
    const [editedData, setEditedData] = useState({});

    useEffect(() => {
        loadAllianceData();
    }, []);

    const loadAllianceData = async () => {
        setIsLoading(true);
        try {
            const [allianceData, nationData] = await Promise.all([
                Alliance.list('-created_date'),
                Nation.list()
            ]);
            
            setAlliances(allianceData);
            const nationMap = nationData.reduce((acc, n) => ({ ...acc, [n.id]: n.name }), {});
            setNations(nationMap);
        } catch (error) {
            setFeedback({ type: 'error', message: 'Failed to load alliance data.' });
        }
        setIsLoading(false);
    };

    const handleDisbandAlliance = async (alliance) => {
        if (!window.confirm(`Are you sure you want to disband ${alliance.name}? All assets will be transferred to the founder.`)) return;
        
        setIsDisbanding({ ...isDisbanding, [alliance.id]: true });
        try {
            const founderNation = await Nation.get(alliance.founder_nation_id);
            const [founderResources] = await Resource.filter({ nation_id: alliance.founder_nation_id });

            if (founderNation && founderResources) {
                const newTreasury = founderNation.treasury + (alliance.treasury || 0);
                const newResources = { ...founderResources };
                for (const [res, amount] of Object.entries(alliance.resources || {})) {
                    if (res !== 'nation_id' && res !== 'id' && res !== 'created_date' && res !== 'updated_date') {
                        newResources[res] = (newResources[res] || 0) + amount;
                    }
                }
                await Nation.update(founderNation.id, { treasury: newTreasury });
                await Resource.update(founderResources.id, newResources);
            }
            
            await Alliance.delete(alliance.id);
            setFeedback({ type: 'success', message: 'Alliance disbanded and assets transferred.' });
            loadAllianceData();
        } catch (error) {
            setFeedback({ type: 'error', message: `Failed to disband: ${error.message}` });
        }
        setIsDisbanding({ ...isDisbanding, [alliance.id]: false });
    };

    const handleEdit = (alliance) => {
        setEditingAlliance(alliance);
        setEditedData({ ...alliance });
    };
    
    const handleSave = async () => {
        if (!editingAlliance) return;
        setIsLoading(true);
        try {
            const { id, ...updatePayload } = editedData;
            await Alliance.update(id, updatePayload);
            setFeedback({ type: 'success', message: 'Alliance updated successfully!' });
            setEditingAlliance(null);
            loadAllianceData();
        } catch (error) {
            setFeedback({ type: 'error', message: `Failed to save: ${error.message}` });
        }
        setIsLoading(false);
    };

    const handleFieldChange = (field, value) => {
        const isNumeric = ['treasury'].includes(field);
        setEditedData(prev => ({ ...prev, [field]: isNumeric ? Number(value) : value }));
    };

    const handleResourceChange = (resource, value) => {
        setEditedData(prev => ({
            ...prev,
            resources: { ...(prev.resources || {}), [resource]: Number(value) }
        }));
    };

    if (isLoading && alliances.length === 0) return <p className="text-slate-400">Loading alliances...</p>;

    return (
        <div>
            <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
                <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                        <Shield className="w-5 h-5 text-purple-400" />
                        Alliance Management
                    </CardTitle>
                    <CardDescription>Edit alliance details (including names), manage treasury, or disband alliances.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    {feedback && <div className={`p-3 rounded-lg text-sm ${feedback.type === 'success' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>{feedback.message}</div>}
                    <div className="space-y-4 max-h-96 overflow-y-auto">
                        {alliances.map((alliance) => (
                            <div key={alliance.id} className="p-4 bg-slate-700/50 rounded-lg">
                                <div className="flex justify-between items-start mb-3">
                                    <div>
                                        <h3 className="text-white font-medium text-lg">{alliance.name}</h3>
                                        <p className="text-slate-400 text-sm">Founder: {nations[alliance.founder_nation_id] || 'Unknown'}</p>
                                        <p className="text-slate-400 text-sm">Treasury: ${(alliance.treasury || 0).toLocaleString()}</p>
                                    </div>
                                    <div className="flex gap-2">
                                        <Button variant="outline" size="sm" onClick={() => handleEdit(alliance)}>
                                            Edit Details
                                        </Button>
                                        <Button onClick={() => handleDisbandAlliance(alliance)} disabled={isDisbanding[alliance.id]} variant="destructive" size="sm">
                                            {isDisbanding[alliance.id] ? "Disbanding..." : "Disband"}
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>

            {editingAlliance && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
                    <Card className="w-full max-w-2xl bg-slate-800 border-slate-700">
                        <CardHeader>
                            <CardTitle className="text-white">Editing Alliance: {editingAlliance.name}</CardTitle>
                        </CardHeader>
                        <CardContent className="max-h-[70vh] overflow-y-auto space-y-4">
                            <div className="space-y-2">
                                <Label className="text-slate-300 font-medium">Alliance Name</Label>
                                <Input 
                                    value={editedData.name || ''} 
                                    onChange={e => handleFieldChange('name', e.target.value)} 
                                    className="bg-slate-700 border-slate-600 text-white"
                                    placeholder="Enter alliance name"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-slate-300 font-medium">Description</Label>
                                <Input 
                                    value={editedData.description || ''} 
                                    onChange={e => handleFieldChange('description', e.target.value)} 
                                    className="bg-slate-700 border-slate-600 text-white"
                                    placeholder="Enter alliance description"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-slate-300 font-medium">Treasury ($)</Label>
                                <Input 
                                    type="number" 
                                    value={editedData.treasury || 0} 
                                    onChange={e => handleFieldChange('treasury', e.target.value)} 
                                    className="bg-slate-700 border-slate-600 text-white"
                                />
                            </div>
                            <div className="border-t border-slate-600 pt-4">
                                <h4 className="font-bold text-white mb-3">Alliance Resource Stockpile</h4>
                                <div className="grid grid-cols-3 gap-4">
                                    {Object.keys(Alliance.schema().properties.resources.properties).map(resKey => (
                                        <div key={resKey} className="space-y-1">
                                            <Label className="capitalize text-slate-300 text-sm">{resKey}</Label>
                                            <Input 
                                                type="number" 
                                                value={editedData.resources?.[resKey] || 0} 
                                                onChange={e => handleResourceChange(resKey, e.target.value)} 
                                                className="bg-slate-700 border-slate-600 text-white"
                                            />
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <div className="flex justify-end gap-2 pt-4 border-t border-slate-600">
                                <Button variant="outline" onClick={() => setEditingAlliance(null)} className="border-slate-600 text-slate-300">
                                    Cancel
                                </Button>
                                <Button onClick={handleSave} disabled={isLoading} className="bg-blue-600 hover:bg-blue-700">
                                    {isLoading ? 'Saving...' : 'Save Changes'}
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            )}
        </div>
    );
}

export default function AdminPage() {
    const [user, setUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [accessDenied, setAccessDenied] = useState(false);

    useEffect(() => {
        checkAdminAccess();
    }, []);

    const checkAdminAccess = async () => {
        try {
            const currentUser = await User.me();
            setUser(currentUser);

            if (currentUser.role !== 'admin') {
                setAccessDenied(true);
            }
        } catch (error) {
            console.error("Failed to check user access", error);
            setAccessDenied(true);
        }
        setIsLoading(false);
    };

    if (isLoading) {
        return (
            <div className="p-8">
                <div className="max-w-4xl mx-auto text-center">
                    <div className="animate-spin w-16 h-16 border-4 border-amber-400 border-t-transparent rounded-full mx-auto mb-4"></div>
                    <p className="text-slate-400">Checking permissions...</p>
                </div>
            </div>
        );
    }

    if (accessDenied) {
        return (
            <div className="p-8">
                <div className="max-w-4xl mx-auto text-center">
                    <Shield className="w-16 h-16 text-red-400 mx-auto mb-4" />
                    <h1 className="text-3xl font-bold text-white mb-4">Access Denied</h1>
                    <p className="text-xl text-slate-400 mb-8">
                        You must be an administrator to access this panel.
                    </p>
                    <Badge className="bg-red-500/20 text-red-400 border-red-500/30">
                        Current Role: {user?.role || 'Unknown'}
                    </Badge>
                </div>
            </div>
        );
    }

    return (
        <div className="p-6 md:p-8">
            <div className="max-w-7xl mx-auto">
                <div className="mb-8">
                    <div className="flex items-center justify-between mb-4">
                        <h1 className="text-4xl font-bold text-white">Game Administration</h1>
                        <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30">
                            Admin: {user?.full_name || user?.email}
                        </Badge>
                    </div>
                    <p className="text-xl text-slate-400">
                        Comprehensive control panel for managing the NationSim universe.
                    </p>
                </div>

                <Tabs defaultValue="turn-management" className="w-full">
                    <TabsList className="grid w-full grid-cols-1 md:grid-cols-7 bg-slate-800/50 mb-6">
                        <TabsTrigger value="turn-management" className="data-[state=active]:bg-slate-700">Turn Management</TabsTrigger>
                        <TabsTrigger value="game-config" className="data-[state=active]:bg-slate-700">Core Config</TabsTrigger>
                        <TabsTrigger value="economic-config" className="data-[state=active]:bg-slate-700">Economic Config</TabsTrigger>
                        <TabsTrigger value="military-config" className="data-[state=active]:bg-slate-700">Military Config</TabsTrigger>
                        <TabsTrigger value="warfare-mechanics" className="data-[state=active]:bg-slate-700">Warfare Mechanics</TabsTrigger>
                        <TabsTrigger value="user-management" className="data-[state=active]:bg-slate-700">User Management</TabsTrigger>
                        <TabsTrigger value="data-management" className="data-[state=active]:bg-slate-700">Data Management</TabsTrigger>
                    </TabsList>

                    <TabsContent value="turn-management" className="mt-6">
                        <TurnManagement />
                    </TabsContent>

                    <TabsContent value="game-config" className="mt-6 space-y-6">
                        <PowerSystemConfig />
                        <WarManagement />
                        <CityCostConfig />
                    </TabsContent>

                    <TabsContent value="economic-config" className="mt-6">
                        <EconomicConfig />
                    </TabsContent>

                    <TabsContent value="military-config" className="mt-6">
                        <MilitaryConfig />
                    </TabsContent>
                    
                    <TabsContent value="warfare-mechanics" className="mt-6">
                        <WarfareMechanicsConfig />
                    </TabsContent>

                    <TabsContent value="user-management" className="mt-6">
                        <UserManagement />
                    </TabsContent>

                    <TabsContent value="data-management" className="mt-6">
                        <div className="space-y-8">
                            <NationManagement />
                            <AllianceManagement />
                            <MarketplaceManagement />
                        </div>
                    </TabsContent>
                </Tabs>
            </div>
        </div>
    );
}
