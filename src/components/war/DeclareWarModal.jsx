import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Swords, DollarSign, AlertTriangle, Target, Shield, Loader2 } from "lucide-react";
import { declareWar } from "@/api/functions";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function DeclareWarModal({ isOpen, onClose, myNation, targetNation, gameConfig, onUpdate }) {
    const [warName, setWarName] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [feedback, setFeedback] = useState(null);
    const navigate = useNavigate();

    if (!isOpen) return null;

    const warCost = gameConfig?.war_settings?.war_declaration_cost || 1000000;
    const canAffordWar = myNation.treasury >= warCost;
    const tacticalPointsOnStart = gameConfig?.war_settings?.tactical_points_on_war_start || 3;

    const handleDeclareWar = async () => {
        if (!warName.trim()) {
            setFeedback({ type: 'error', message: 'Please enter a name for this war.' });
            return;
        }

        if (!canAffordWar) {
            setFeedback({ type: 'error', message: "Insufficient funds to declare war." });
            return;
        }

        setIsLoading(true);
        setFeedback(null);

        try {
            const response = await declareWar({
                attackerNationId: myNation.id,
                defenderNationId: targetNation.id,
                warName: warName.trim(),
            });

            if (response.data.success) {
                setFeedback({ type: 'success', message: response.data.message });
                setTimeout(() => {
                    onUpdate();
                    onClose();
                }, 1500);
            } else {
                // This path is for controlled backend errors (success: false)
                setFeedback({ type: 'error', message: response.data.error || 'An unknown error occurred.' });
            }
        } catch (error) {
            // This path is for network errors or HTTP statuses like 400, 500 etc.
            console.error("Declare War function caught an exception:", error);
            let errorMessage = 'An unexpected server error occurred.';
            if (error.response?.data?.error) {
                errorMessage = error.response.data.error;
                if(error.response.data.details){
                     errorMessage += `\n\nDetails: ${error.response.data.details}`;
                }
            } else if (error.message) {
                errorMessage = error.message;
            }
            
            console.log("Setting feedback message to:", errorMessage);
            setFeedback({ type: 'error', message: errorMessage });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
            <Card className="w-full max-w-2xl bg-slate-800 border-slate-700">
                <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                        <Swords className="w-5 h-5 text-red-400" />
                        Declare War on {targetNation?.name}
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                    {feedback && (
                        <div className={`p-4 rounded-lg flex items-start gap-3 text-sm ${
                            feedback.type === 'success' ? 'bg-green-500/20 text-green-400 border border-green-500/30' : 'bg-red-500/20 text-red-400 border border-red-500/30'
                        }`}>
                            <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                            <div>
                                <div className="font-medium mb-1">
                                    {feedback.type === 'success' ? 'Success' : 'War Declaration Failed'}
                                </div>
                                <div className="whitespace-pre-line">{feedback.message}</div>
                            </div>
                        </div>
                    )}

                    <div className="p-4 bg-slate-700/50 rounded-lg">
                        <h3 className="text-white font-bold mb-3 flex items-center gap-2">
                            <Target className="w-5 h-5 text-red-400" />
                            War Declaration Details
                        </h3>
                        <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                                <p className="text-slate-400">Target Nation:</p>
                                <p className="text-white font-medium">{targetNation?.name}</p>
                            </div>
                            <div>
                                <p className="text-slate-400">Target Leader:</p>
                                <p className="text-white font-medium">{targetNation?.leader_name}</p>
                            </div>
                            <div>
                                <p className="text-slate-400">Declaration Cost:</p>
                                <p className="text-green-400 font-medium">${warCost.toLocaleString()}</p>
                            </div>
                            <div>
                                <p className="text-slate-400">Initial Tactical Points:</p>
                                <p className="text-amber-400 font-medium">{tacticalPointsOnStart}</p>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="warName" className="text-slate-300">War Name</Label>
                        <Input
                            id="warName"
                            value={warName}
                            onChange={(e) => setWarName(e.target.value)}
                            placeholder="Enter a name for this conflict..."
                            className="bg-slate-700 border-slate-600 text-white"
                            disabled={isLoading}
                        />
                        <p className="text-xs text-slate-400">
                            This name will be used to identify the conflict in battle logs and history.
                        </p>
                    </div>

                    <div className="p-4 bg-slate-700/50 rounded-lg">
                        <h3 className="text-white font-bold mb-3 flex items-center gap-2">
                            <Shield className="w-5 h-5 text-blue-400" />
                            Your Nation Status
                        </h3>
                        <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                                <p className="text-slate-400">Treasury:</p>
                                <p className={`font-medium ${canAffordWar ? 'text-green-400' : 'text-red-400'}`}>
                                    ${myNation?.treasury?.toLocaleString() || 0}
                                </p>
                            </div>
                            <div>
                                <p className="text-slate-400">Can Afford War:</p>
                                <p className={`font-medium ${canAffordWar ? 'text-green-400' : 'text-red-400'}`}>
                                    {canAffordWar ? 'Yes' : 'No'}
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="flex justify-end gap-3">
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
                            disabled={isLoading || !canAffordWar}
                            className="bg-red-600 hover:bg-red-700 disabled:opacity-50"
                        >
                            {isLoading ? (
                                <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    Declaring...
                                </>
                            ) : (
                                <>
                                    <Swords className="w-4 h-4 mr-2" />
                                    Declare War
                                </>
                            )}
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}