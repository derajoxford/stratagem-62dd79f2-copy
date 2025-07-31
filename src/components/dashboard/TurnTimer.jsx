import React, { useState, useEffect } from 'react';
import { GameState } from "@/api/entities";
import { GameConfig } from "@/api/entities";
import { User } from "@/api/entities";
import { Nation } from "@/api/entities";
import { City } from "@/api/entities";
import { Resource } from "@/api/entities";
import { War } from "@/api/entities";
import { Clock, Play, AlertTriangle } from 'lucide-react';

export default function TurnTimer() {
    const [gameState, setGameState] = useState(null);
    const [gameConfig, setGameConfig] = useState(null);
    const [timeRemaining, setTimeRemaining] = useState(0);
    const [isProcessing, setIsProcessing] = useState(false);
    const [error, setError] = useState(null);

    useEffect(() => {
        loadGameData();
        const interval = setInterval(() => {
            updateTimer();
        }, 1000);

        return () => clearInterval(interval);
    }, []);

    const loadGameData = async () => {
        try {
            const [gameStateList, gameConfigList] = await Promise.all([
                GameState.list(),
                GameConfig.list()
            ]);

            let currentGameState = gameStateList[0];
            const currentGameConfig = gameConfigList[0];

            if (!currentGameState) {
                const now = new Date();
                currentGameState = await GameState.create({
                    current_turn_number: 1,
                    last_turn_processed_at: now.toISOString(),
                    is_processing: false,
                });
            }

            if (!currentGameConfig) {
                setError("Game configuration not found. Please contact an administrator.");
                return;
            }

            setGameState(currentGameState);
            setGameConfig(currentGameConfig);

            // Check if we need to process missed turns
            await processMissedTurns(currentGameState, currentGameConfig);
        } catch (error) {
            console.error("Failed to load game data:", error);
            setError("Failed to load game timer.");
        }
    };

    const processMissedTurns = async (currentGameState, currentGameConfig) => {
        if (!currentGameState || !currentGameConfig || currentGameState.is_processing) {
            return;
        }

        try {
            const lastProcessedTime = new Date(currentGameState.last_turn_processed_at).getTime();
            const currentTime = Date.now();
            const turnDuration = (currentGameConfig.turn_duration_minutes || 60) * 60 * 1000;
            const timeSinceLastTurn = currentTime - lastProcessedTime;
            const missedTurns = Math.floor(timeSinceLastTurn / turnDuration);

            if (missedTurns > 0) {
                console.log(`Processing ${missedTurns} missed turns...`);
                await processTurns(missedTurns, currentGameState, currentGameConfig);
            }
        } catch (error) {
            console.error("Failed to process missed turns:", error);
        }
    };

    const processTurns = async (turnsToProcess, currentGameState, currentGameConfig) => {
        if (currentGameState.is_processing) {
            return;
        }

        setIsProcessing(true);
        try {
            // Set processing flag
            await GameState.update(currentGameState.id, { is_processing: true });

            const nations = await Nation.filter({ active: true });
            const improvementEffects = currentGameConfig.city_improvement_effects || {};
            const productionRates = currentGameConfig.resource_production_rates || {};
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

            for (let turn = 0; turn < turnsToProcess; turn++) {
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
                                const effect = improvementEffects[building];
                                if (effect && effect.income) {
                                    cityIncome += (effect.income * count);
                                }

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

                        const actionPointsPerTurn = currentGameConfig?.war_settings?.action_points_per_turn || 1;
                        const maxActionPointsDuringWar = currentGameConfig?.war_settings?.max_action_points_during_war || null;

                        let newActionPoints = (nation.action_points || 0) + actionPointsPerTurn;
                        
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
                    } catch (nationError) {
                        console.error(`Error processing nation ${nation.name}:`, nationError);
                    }
                }
            }

            // Update game state
            const newTurnNumber = currentGameState.current_turn_number + turnsToProcess;
            const updatedGameState = await GameState.update(currentGameState.id, {
                current_turn_number: newTurnNumber,
                last_turn_processed_at: new Date().toISOString(),
                is_processing: false
            });

            setGameState(updatedGameState);
        } catch (error) {
            console.error("Failed to process turns:", error);
            setError(`Failed to process turns: ${error.message}`);
            
            // Reset processing flag on error
            try {
                await GameState.update(currentGameState.id, { is_processing: false });
            } catch (resetError) {
                console.error("Failed to reset processing flag:", resetError);
            }
        } finally {
            setIsProcessing(false);
        }
    };

    const updateTimer = () => {
        if (!gameState || !gameConfig) return;

        const lastProcessedTime = new Date(gameState.last_turn_processed_at).getTime();
        const turnDuration = (gameConfig.turn_duration_minutes || 60) * 60 * 1000;
        const nextTurnTime = lastProcessedTime + turnDuration;
        const timeLeft = Math.max(0, nextTurnTime - Date.now());

        setTimeRemaining(timeLeft);

        // Auto-process if time is up and we're not already processing
        if (timeLeft === 0 && !gameState.is_processing && !isProcessing) {
            processTurns(1, gameState, gameConfig);
        }
    };

    const formatTime = (milliseconds) => {
        const totalSeconds = Math.floor(milliseconds / 1000);
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;
        return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    };

    if (error) {
        return (
            <div className="bg-red-500/20 border border-red-500/30 rounded-lg p-3">
                <div className="flex items-center gap-2 text-red-400 text-sm">
                    <AlertTriangle className="w-4 h-4" />
                    <span>{error}</span>
                </div>
            </div>
        );
    }

    if (!gameState || !gameConfig) {
        return (
            <div className="bg-slate-700/50 rounded-lg p-3">
                <div className="flex items-center gap-2 text-slate-400 text-sm">
                    <Clock className="w-4 h-4 animate-spin" />
                    <span>Loading game timer...</span>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-slate-700/50 rounded-lg p-3">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-slate-300 text-sm">
                    <Clock className="w-4 h-4" />
                    <span>Turn {gameState.current_turn_number}</span>
                </div>
                <div className="flex items-center gap-2">
                    {isProcessing && <Play className="w-3 h-3 animate-pulse text-amber-400" />}
                    <span className="text-amber-400 font-mono text-sm">
                        {formatTime(timeRemaining)}
                    </span>
                </div>
            </div>
        </div>
    );
}