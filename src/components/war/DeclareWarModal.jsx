
import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { War, Nation } from "@/api/entities";
import { Swords, Users, Coins, Shield, AlertTriangle } from "lucide-react";

export default function DeclareWarModal({ isOpen, onClose, myNation, targetNation, gameConfig, onUpdate }) {
    const [warName, setWarName] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");

    const warCost = gameConfig?.war_settings?.war_declaration_cost || 1000000;
    const initialResistance = gameConfig?.war_settings?.initial_resistance || 25;
    const startingActionPoints = gameConfig?.war_settings?.war_declaration_action_points || 3;
    const canAfford = myNation.treasury >= warCost;

    const handleDeclareWar = async () => {
        if (!warName.trim()) {
            setError("Please enter a name for this war");
            return;
        }

        if (!canAfford) {
            setError("Insufficient funds to declare war");
            return;
        }

        setIsLoading(true);
        setError("");

        try {
            // Create the war
            await War.create({
                attacker_nation_id: myNation.id,
                defender_nation_id: targetNation.id,
                war_name: warName.trim(),
                status: "active",
                attacker_resistance_points: initialResistance,
                defender_resistance_points: initialResistance,
                turns_remaining: 100,
                attacker_casualties: {},
                defender_casualties: {},
                battle_log: [{
                    turn: 1,
                    action: `${myNation.name} has declared war on ${targetNation.name}!`,
                    outcome: "War has begun. Both nations prepare for battle.",
                    timestamp: new Date().toISOString()
                }]
            });

            // Deduct war cost from attacker and grant starting action points
            await Nation.update(myNation.id, {
                treasury: myNation.treasury - warCost,
                action_points: myNation.action_points + startingActionPoints // Assuming existing action_points should be preserved and new ones added
            });

            onUpdate();
            onClose();
        } catch (error) {
            console.error("Error declaring war:", error);
            setError("Failed to declare war. Please try again.");
        }

        setIsLoading(false);
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="bg-slate-800 border-slate-700 text-white max-w-2xl">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-2xl">
                        <Swords className="w-6 h-6 text-red-400" />
                        Declare War
                    </DialogTitle>
                    <DialogDescription className="text-slate-400">
                        You are about to declare war on {targetNation.name}. This action cannot be undone.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-6">
                    {/* War Cost Warning */}
                    <div className="bg-red-500/20 border border-red-500/30 rounded-lg p-4">
                        <div className="flex items-center gap-3">
                            <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0" />
                            <div>
                                <p className="text-red-400 font-medium">War Declaration Cost</p>
                                <p className="text-slate-300 text-sm">
                                    ${warCost.toLocaleString()} will be deducted from your treasury
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Nation Comparison */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-slate-700/50 rounded-lg p-4">
                            <h3 className="font-bold text-green-400 mb-3 flex items-center gap-2">
                                <Shield className="w-4 h-4" />
                                {myNation.name} (You)
                            </h3>
                            <div className="space-y-2 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-slate-400">Population:</span>
                                    <span className="text-white">{myNation.population.toLocaleString()}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-400">Treasury:</span>
                                    <span className="text-green-400">${myNation.treasury.toLocaleString()}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-400">Military:</span>
                                    <span className="text-red-400">{myNation.military_strength.toLocaleString()}</span>
                                </div>
                            </div>
                        </div>

                        <div className="bg-slate-700/50 rounded-lg p-4">
                            <h3 className="font-bold text-red-400 mb-3 flex items-center gap-2">
                                <Swords className="w-4 h-4" />
                                {targetNation.name} (Target)
                            </h3>
                            <div className="space-y-2 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-slate-400">Population:</span>
                                    <span className="text-white">{targetNation.population.toLocaleString()}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-400">Treasury:</span>
                                    <span className="text-green-400">${targetNation.treasury.toLocaleString()}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-400">Military:</span>
                                    <span className="text-red-400">{targetNation.military_strength.toLocaleString()}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* War Name Input */}
                    <div className="space-y-2">
                        <Label htmlFor="war-name" className="text-slate-300">
                            War Name
                        </Label>
                        <Input
                            id="war-name"
                            value={warName}
                            onChange={(e) => setWarName(e.target.value)}
                            placeholder={`The ${myNation.name}-${targetNation.name} Conflict`}
                            className="bg-slate-700 border-slate-600 text-white"
                        />
                    </div>

                    {/* War Settings Info */}
                    <div className="bg-slate-700/50 rounded-lg p-4 space-y-2">
                        <h4 className="font-medium text-amber-400">War Settings</h4>
                        <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                                <span className="text-slate-400">Initial Resistance:</span>
                                <span className="text-white ml-2">{initialResistance} points</span>
                            </div>
                            <div>
                                <span className="text-slate-400">Action Points/Turn:</span>
                                <span className="text-white ml-2">{gameConfig?.war_settings?.action_points_per_turn || 1}</span>
                            </div>
                            <div>
                                <span className="text-slate-400">Starting Action Points (Upon Declaration):</span>
                                <span className="text-white ml-2">{startingActionPoints} points</span>
                            </div>
                        </div>
                    </div>

                    {error && (
                        <div className="bg-red-500/20 border border-red-500/30 rounded-lg p-3">
                            <p className="text-red-400 text-sm">{error}</p>
                        </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex gap-3 justify-end">
                        <Button 
                            variant="outline" 
                            onClick={onClose}
                            disabled={isLoading}
                            className="border-slate-600 text-slate-300 hover:bg-slate-700"
                        >
                            Cancel
                        </Button>
                        <Button 
                            onClick={handleDeclareWar}
                            disabled={!canAfford || isLoading || !warName.trim()}
                            className="bg-red-600 hover:bg-red-700 disabled:opacity-50"
                        >
                            {isLoading ? "Declaring War..." : "Declare War"}
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
