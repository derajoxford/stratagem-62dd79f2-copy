
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { War, Nation, Military } from "@/api/entities";
import BattleLog from "./BattleLog";
import {
  Swords,
  Target,
  Shield,
  Users,
  Truck,
  Crosshair,
  Hourglass,
  Coins,
Eye,
  Activity,
  Zap,
  Trophy,
  ShieldOff,
  HeartCrack,
  UserCheck,
  Landmark,
  Scale,
  TrendingDown,
  Loader2,
  Shell,
  AlertTriangle,
  Plane,
  Ship,
  Bomb,
  ShieldBan,
  ShieldX,
  Clock, // Added Clock for ceasefire proposal sent message
  HandHeart // Added HandHeart for diplomatic options
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { combatResolver } from "@/api/functions"; // Changed from battleResolver to combatResolver
import ActionPointsBar from './ActionPointsBar';
import CeasefireNotification from './CeasefireNotification';
import ProposeCeasefireModal from './ProposeceaseFireModal';
import { proposeCeasefire } from '@/api/functions';
import { respondToCeasefireProposal } from '@/api/functions';

export default function ActiveConflict({ 
    war, 
    myNation, 
    myMilitary, 
    allNations, 
    allMilitaries, 
    allResources, 
    gameConfig, 
    ceasefireProposals = [], 
    onUpdate 
}) {
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null); // Retained for general error display
    const [lastBattleResult, setLastBattleResult] = useState(null);
    const [soldiersToCommit, setSoldiersToCommit] = useState(0);
    const [tanksToCommit, setTanksToCommit] = useState(0);
    const [aircraftToCommit, setAircraftToCommit] = useState(0);
    const [warshipsToCommit, setWarshipsToCommit] = useState(0);
    const [bombsToCommit, setBombsToCommit] = useState(0);
    const [nukesToCommit, setNukesToCommit] = useState(0);
    const [attackType, setAttackType] = useState('ground_battle');
    const [airStrikeTarget, setAirStrikeTarget] = useState('aircraft');
    const [navalBattleTarget, setNavalBattleTarget] = useState('naval_fleet');
    const [showConfirmation, setShowConfirmation] = useState(false); // Unused, can be removed if not needed elsewhere
    const [battleSimulation, setBattleSimulation] = useState(null); // Unused, can be removed if not needed elsewhere
    const [feedback, setFeedback] = useState(null);
    const [cooldownTimeLeft, setCooldownTimeLeft] = useState(0);

    // New state for ceasefire system
    const [showCeasefireModal, setShowCeasefireModal] = useState(false);
    const [isProposingCeasefire, setIsProposingCeasefire] = useState(false);
    const [isRespondingToCeasefire, setIsRespondingToCeasefire] = useState(false);

    useEffect(() => {
        if (!war || !gameConfig) return;

        const cooldownSeconds = gameConfig.war_settings?.combat_action_cooldown_seconds || 30;
        const lastBattle = war.battle_log?.[war.battle_log.length - 1];
        let initialTimeRemaining = 0;

        if (lastBattle?.timestamp) {
            const lastBattleTime = new Date(lastBattle.timestamp).getTime();
            const now = new Date().getTime();
            const secondsSinceLastBattle = (now - lastBattleTime) / 1000;
            initialTimeRemaining = Math.max(0, cooldownSeconds - secondsSinceLastBattle);
        }
        
        setCooldownTimeLeft(initialTimeRemaining);

        const intervalId = setInterval(() => {
            setCooldownTimeLeft(prev => Math.max(0, prev - 1));
        }, 1000);

        return () => clearInterval(intervalId);
    }, [war, gameConfig]);

    if (!war || !myNation || !gameConfig) {
        return (
            <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
                <CardContent className="text-center py-12">
                    <Loader2 className="w-16 h-16 text-amber-500 mx-auto mb-4 animate-spin" />
                    <p className="text-slate-400">Preparing War Room data...</p>
                </CardContent>
            </Card>
        );
    }

    // Determine if this player is involved in the war
    const isPlayerInWar = myNation.id === war.attacker_nation_id || myNation.id === war.defender_nation_id;
    if (!isPlayerInWar) {
        return (
            <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
                <CardContent className="text-center py-12">
                    <ShieldX className="w-16 h-16 text-slate-500 mx-auto mb-4" />
                    <p className="text-slate-400">You are not involved in this conflict.</p>
                </CardContent>
            </Card>
        );
    }

    // Determine opponent and roles
    const isOriginalAttacker = myNation.id === war.attacker_nation_id;
    const opponentNationId = isOriginalAttacker ? war.defender_nation_id : war.attacker_nation_id;
    const opponentNation = allNations.find(n => n.id === opponentNationId);
    const opponentMilitary = allMilitaries.find(m => m.nation_id === opponentNationId);
    
    const myResources = allResources.find(r => r.nation_id === myNation.id) || { ammo: 0, gasoline: 0 };

    // Game config values with fallbacks
    const ammoSettings = gameConfig?.war_settings?.ammo_effectiveness_settings || {};
    const gasolineSettings = gameConfig?.war_settings?.gasoline_effectiveness_settings || {};
    const attackerAmmoRates = gameConfig?.war_settings?.ammo_consumption_rates || { soldiers: 0.5, tanks: 1, aircraft: 2, warships: 3, bombs: 0 };
    const attackerGasolineRates = gameConfig?.war_settings?.gasoline_consumption_rates || { tanks: 0.5, aircraft: 1.5, warships: 2, bombs: 0 };
    const ammoPenaltyPercent = ammoSettings.insufficient_ammo_penalty_percent || 50;
    const gasolinePenaltyPercent = gasolineSettings.insufficient_gasoline_penalty_percent || 50;
    
    const calculateResourceRequirements = () => {
        let calculatedAmmoRequired = 0;
        let calculatedGasolineRequired = 0;

        if (attackType === 'ground_battle') {
            calculatedAmmoRequired = (soldiersToCommit || 0) * (attackerAmmoRates.soldiers || 0.5) + (tanksToCommit || 0) * (attackerAmmoRates.tanks || 1);
            calculatedGasolineRequired = (tanksToCommit || 0) * (attackerGasolineRates.tanks || 0.5);
        } else if (attackType === 'air_strike') {
            calculatedAmmoRequired = (aircraftToCommit || 0) * (attackerAmmoRates.aircraft || 2);
            calculatedGasolineRequired = (aircraftToCommit || 0) * (attackerGasolineRates.aircraft || 1.5);
        } else if (attackType === 'naval_battle') {
            calculatedAmmoRequired = (warshipsToCommit || 0) * (attackerAmmoRates.warships || 3);
            calculatedGasolineRequired = (warshipsToCommit || 0) * (attackerGasolineRates.warships || 2);
        } else if (attackType === 'bombardment') {
            calculatedAmmoRequired = (bombsToCommit || 0) * (attackerAmmoRates.bombs || 0);
            calculatedGasolineRequired = (bombsToCommit || 0) * (attackerGasolineRates.bombs || 0);
        }
        
        return { ammoRequired: calculatedAmmoRequired, gasolineRequired: calculatedGasolineRequired };
    };

    const { ammoRequired, gasolineRequired } = calculateResourceRequirements();

    const hasInsufficientAmmo = myResources.ammo < ammoRequired;
    const hasInsufficientGasoline = myResources.gasoline < gasolineRequired;
    const hasResourceDeficit = hasInsufficientAmmo || hasInsufficientGasoline;

    const handleSimulation = () => {
        setFeedback({ type: 'info', message: 'Battle simulation feature coming soon!' });
    };

    const handleMaxCommit = (unitType) => {
        if (unitType === 'soldiers') {
            setSoldiersToCommit(myMilitary?.soldiers || 0);
        } else if (unitType === 'tanks') {
            setTanksToCommit(myMilitary?.tanks || 0);
        } else if (unitType === 'aircraft') {
            setAircraftToCommit(myMilitary?.aircraft || 0);
        } else if (unitType === 'warships') {
            setWarshipsToCommit(myMilitary?.warships || 0);
        } else if (unitType === 'conventional_bombs') {
            setBombsToCommit(Math.min(1, myMilitary?.conventional_bombs || 0));
        }
    };
    
    const handleAttack = async () => {
        setFeedback(null);
        setError(null); // Clear general error state as well

        // Defensive checks based on outline's implied logic
        if (isLoading || cooldownTimeLeft > 0) {
            if (isLoading) {
                setFeedback({ type: 'error', message: 'A battle is already in progress. Please wait.' });
            } else if (cooldownTimeLeft > 0) {
                setFeedback({ type: 'error', message: 'Action is on cooldown. Please wait.' });
            }
            return;
        }

        if (attackType === 'ground_battle' && soldiersToCommit === 0 && tanksToCommit === 0) {
            setFeedback({ type: 'error', message: 'You must commit at least some ground units to attack.' });
            return;
        }
        if (attackType === 'air_strike' && aircraftToCommit === 0) {
            setFeedback({ type: 'error', message: 'You must commit at least some aircraft for an air strike.' });
            return;
        }
        if (attackType === 'naval_battle' && warshipsToCommit === 0) {
            setFeedback({ type: 'error', message: 'You must commit at least some warships for a naval battle.' });
            return;
        }
        if (attackType === 'bombardment' && bombsToCommit === 0) {
            setFeedback({ type: 'error', message: 'You must commit conventional bombs for a bombardment.' });
            return;
        }
        if (attackType === 'nuclear_strike' && nukesToCommit !== 1) { 
            setFeedback({ type: 'error', message: 'You must commit exactly one nuclear weapon to launch a strike.' });
            return;
        }

        const actionPointCost = gameConfig?.war_settings?.action_point_costs?.[attackType] || 1;
        const currentTacticalPoints = isOriginalAttacker ? (war.attacker_tactical_points || 0) : (war.defender_tactical_points || 0);
        if ((currentTacticalPoints || 0) < actionPointCost) {
            setFeedback({ type: 'error', message: `Not enough Tactical Points for this war. Need ${actionPointCost}, have ${currentTacticalPoints || 0}.` });
            return;
        }

        if (hasResourceDeficit) {
            const deficitMessages = [];
            if (hasInsufficientAmmo) deficitMessages.push(`ammunition (need ${ammoRequired.toLocaleString()}, have ${(myResources?.ammo || 0).toLocaleString()})`);
            if (hasInsufficientGasoline) deficitMessages.push(`gasoline (need ${gasolineRequired.toLocaleString()}, have ${(myResources?.gasoline || 0).toLocaleString()})`);
            
            let totalPenalty = 0;
            if (hasInsufficientAmmo) totalPenalty += ammoPenaltyPercent;
            if (hasInsufficientGasoline) totalPenalty += gasolinePenaltyPercent;

            const confirmMessage = `Warning: Insufficient ${deficitMessages.join(' and ')}. Your combat effectiveness will be reduced by ${totalPenalty}% due to resource penalties. Continue anyway?`;
            
            if (!window.confirm(confirmMessage)) {
                return;
            }
        }
        
        setIsLoading(true);
        setLastBattleResult(null); // Clear previous battle result at the start of a new attempt
        try {
            const payload = {
                warId: war.id,
                attackerNationId: myNation.id, // Current player becomes the attacker for this strike
                attackType,
                committedUnits: {
                    soldiers: soldiersToCommit,
                    tanks: tanksToCommit,
                    aircraft: aircraftToCommit,
                    warships: warshipsToCommit,
                    conventional_bombs: bombsToCommit,
                    nuclear_weapons: nukesToCommit,
                },
                targetType: attackType === 'air_strike' ? airStrikeTarget : attackType === 'naval_battle' ? navalBattleTarget : undefined,
            };

            const result = await combatResolver(payload); // Changed from battleResolver to combatResolver

            if (result.data.success) {
                setLastBattleResult(result.data.battle);
                setFeedback({ type: 'success', message: 'Battle completed successfully!' });
                
                // Reset unit commitments
                setSoldiersToCommit(0);
                setTanksToCommit(0);
                setAircraftToCommit(0);
                setWarshipsToCommit(0);
                setBombsToCommit(0);
                setNukesToCommit(0);
                
                // Refresh data
                onUpdate();
            } else {
                setFeedback({ type: 'error', message: result.data.error || 'Battle failed' });
            }
        } catch (error) {
            console.error('Battle error:', error);
            let feedbackMessage = `Battle failed: ${error.message}`;

            if (error.message === 'Network Error') {
                feedbackMessage = 'A network error occurred. The battle server might be down or experiencing issues. Please refresh and try again later.';
            } else if (error.response?.data?.message) { // Prioritize 'message' as per outline
                feedbackMessage = `Battle failed: ${error.response.data.message}`;
            } else if (error.response?.data?.error) { // Fallback to 'error'
                feedbackMessage = `Battle failed: ${error.response.data.error}`;
            }

            setFeedback({ type: 'error', message: feedbackMessage });
            setError(feedbackMessage); // Set general error state
        } finally {
                setIsLoading(false);
        }
    };

    // Find relevant ceasefire proposal for this war
    const relevantProposal = ceasefireProposals.find(p => p.war_id === war.id);
    const isRecipient = relevantProposal && relevantProposal.recipient_nation_id === myNation.id;
    const isProposer = relevantProposal && relevantProposal.proposer_nation_id === myNation.id;

    const handleProposeCeasefire = async (message) => {
        setIsProposingCeasefire(true);
        try {
            const response = await proposeCeasefire({ warId: war.id, message });
            if (response.data.success) {
                setShowCeasefireModal(false);
                onUpdate();
                setFeedback({ type: 'success', message: 'Ceasefire proposal sent!' });
            } else {
                setFeedback({ type: 'error', message: response.data.error || 'Failed to send ceasefire proposal.' });
            }
        } catch (error) {
            console.error("Error proposing ceasefire:", error);
            setFeedback({ type: 'error', message: 'Error sending ceasefire proposal.' });
        }
        setIsProposingCeasefire(false);
    };

    const handleRespondToCeasefire = async (isAccepted) => {
        setIsRespondingToCeasefire(true);
        try {
            const responseStatus = isAccepted ? 'accepted' : 'rejected';
            const result = await respondToCeasefireProposal({ 
                proposalId: relevantProposal.id, 
                response: responseStatus 
            });
            if (result.data.success) {
                onUpdate();
                setFeedback({ type: 'success', message: `Ceasefire proposal ${responseStatus}!` });
            } else {
                setFeedback({ type: 'error', message: result.data.error || 'Failed to respond to ceasefire proposal.' });
            }
        } catch (error) {
            console.error("Error responding to ceasefire:", error);
            setFeedback({ type: 'error', message: 'Error responding to ceasefire proposal.' });
        }
        setIsRespondingToCeasefire(false);
    };

    if (!opponentNation) {
        return (
            <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
                <CardContent className="text-center py-12">
                    <Hourglass className="w-16 h-16 text-slate-500 mx-auto mb-4 animate-spin" />
                    <p className="text-slate-400">Loading opponent data...</p>
                </CardContent>
            </Card>
        );
    }

    const warIsActive = war.status === 'active';
    const maxActionPoints = gameConfig?.war_settings?.max_tactical_points || 10;
    const currentActionPointCost = gameConfig?.war_settings?.action_point_costs?.[attackType] || 1;
    const currentTacticalPoints = isOriginalAttacker ? (war.attacker_tactical_points || 0) : (war.defender_tactical_points || 0);
    
    const startingResistance = gameConfig?.war_settings?.initial_resistance || 100;
    const currentAttackerResistance = war.attacker_resistance_points ?? startingResistance;
    const currentDefenderResistance = war.defender_resistance_points ?? startingResistance;

    // Display resistance based on which side the current player is on
    const displayResistancePoints = isOriginalAttacker ? currentDefenderResistance : currentAttackerResistance;
    const resistancePercentage = Math.max(0, Math.min(100, (displayResistancePoints / startingResistance) * 100));

    const opponentIsBlockaded = opponentNation?.is_blockaded && war.blockade_details?.is_active;

    const attackOptions = [
        { type: 'ground_battle', label: 'Ground Battle', icon: Swords },
        { type: 'air_strike', label: 'Air Strike', icon: Plane },
        { type: 'naval_battle', label: 'Naval Battle', icon: Ship },
        { type: 'bombardment', label: 'Bombardment', icon: Bomb },
        { type: 'nuclear_strike', label: 'Nuclear Strike', icon: ShieldBan, disabled: (myMilitary?.nuclear_weapons || 0) === 0 },
    ];

    const canLaunchAttack = (currentTacticalPoints || 0) >= currentActionPointCost;
    const isOnCooldown = cooldownTimeLeft > 0;

    return (
        <div className="space-y-6">
            {/* Ceasefire Notification for Recipients */}
            {isRecipient && (
                <CeasefireNotification
                    proposal={relevantProposal}
                    onRespond={handleRespondToCeasefire}
                    isResponding={isRespondingToCeasefire}
                    opponentName={opponentNation.name}
                />
            )}

            {/* Pending Proposal Status for Proposers */}
            {isProposer && relevantProposal && (
                <Card className="bg-amber-900/50 border-amber-500/50">
                    <CardContent className="p-4">
                        <div className="flex items-center gap-3">
                            <Clock className="w-6 h-6 text-amber-400" />
                            <div>
                                <h3 className="font-bold text-amber-300">Ceasefire Proposal Sent</h3>
                                <p className="text-amber-200 text-sm">
                                    Waiting for {opponentNation.name}'s response. Expires in {
                                        relevantProposal.expires_at ? Math.floor(Math.max(0, (new Date(relevantProposal.expires_at).getTime() - new Date().getTime()) / (1000 * 60 * 60))) : 'N/A'
                                    } hours.
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                    <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
                        <CardHeader>
                            <CardTitle className="text-white flex items-center justify-between">
                                <span>Strategic Operations</span>
                                <Badge variant="destructive" className="border-red-500/50 text-red-300">WAR</Badge>
                            </CardTitle>
                            <CardDescription>Direct your forces and execute tactical maneuvers against {opponentNation.name}.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            {/* Player and Opponent Info Cards */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
                                    <CardContent className="p-6 text-center">
                                        <h3 className="text-xl font-bold text-white mb-2">{myNation.name}</h3>
                                        <Badge variant="outline" className="border-blue-500/50 text-blue-300">
                                            {isOriginalAttacker ? 'Original Attacker' : 'Original Defender'}
                                        </Badge>
                                    </CardContent>
                                </Card>

                                <Card className={`bg-slate-800/80 border-slate-700 backdrop-blur-sm ${opponentIsBlockaded ? 'border-red-500/50' : ''}`}>
                                    <CardContent className="p-6 text-center">
                                        <h3 className="text-xl font-bold text-white mb-2">{opponentNation.name}</h3>
                                        <div className="flex items-center justify-center gap-2">
                                            <Badge variant="outline" className="border-red-500/50 text-red-300">
                                                {isOriginalAttacker ? 'Original Defender' : 'Original Attacker'}
                                            </Badge>
                                            {opponentIsBlockaded && (
                                                <Badge variant="destructive" className="bg-red-900/80 border-red-500/50 text-red-300 animate-pulse">
                                                    <ShieldBan className="w-3 h-3 mr-1" />
                                                    Blockaded
                                                </Badge>
                                            )}
                                        </div>
                                    </CardContent>
                                </Card>
                            </div>

                            {/* Tactical Action Points Card */}
                            <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
                                <CardHeader>
                                    <CardTitle className="text-white flex items-center gap-3 text-xl">
                                        <Activity className="w-6 h-6 text-amber-400" />
                                        Your Tactical Points (This War)
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <ActionPointsBar 
                                        currentAP={currentTacticalPoints}
                                        maxAP={maxActionPoints}
                                    />
                                    <div className="mt-2 text-sm text-slate-400 text-center">
                                        {currentTacticalPoints} / {maxActionPoints} points available
                                    </div>
                                </CardContent>
                            </Card>

                            {/* Enemy Resistance Status */}
                            <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
                                <CardHeader>
                                    <CardTitle className="text-white flex items-center gap-3 text-xl">
                                        <Shield className="w-6 h-6 text-red-400" />
                                        Enemy Resistance
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-3">
                                        <div className="flex justify-between items-center">
                                            <span className="text-slate-300">Resistance Points:</span>
                                            <span className="text-white font-bold text-lg">
                                                {displayResistancePoints.toFixed(1)} / {startingResistance}
                                            </span>
                                        </div>
                                        <div className="w-full bg-slate-700 rounded-full h-3 overflow-hidden">
                                            <div 
                                                className="bg-red-500 h-full rounded-full transition-all duration-300"
                                                style={{ width: `${resistancePercentage}%` }}
                                            />
                                        </div>
                                        <p className="text-xs text-slate-400">
                                            Reduce enemy resistance to 0 to achieve victory
                                        </p>
                                    </div>
                                </CardContent>
                            </Card>
                            
                            {/* Launch Attack Section - Available to all participants in active wars */}
                            {warIsActive && (
                                <div className="p-4 bg-slate-900/50 rounded-lg border border-slate-700">
                                    <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                                        <Crosshair className="w-5 h-5 text-red-400" /> 
                                        Launch Strike Against {opponentNation.name}
                                    </h3>

                                    <div className="mb-4">
                                        <Label className="text-slate-300 mb-2 block">Select Operation Type</Label>
                                        <div className="flex flex-wrap gap-2">
                                            {attackOptions.map(opt => (
                                                <Button
                                                    key={opt.type}
                                                    variant={attackType === opt.type ? 'default' : 'outline'}
                                                    onClick={() => {
                                                        setAttackType(opt.type);
                                                        setNukesToCommit(0);
                                                        setSoldiersToCommit(0);
                                                        setTanksToCommit(0);
                                                        setAircraftToCommit(0);
                                                        setWarshipsToCommit(0);
                                                        setBombsToCommit(0);
                                                    }}
                                                    disabled={opt.disabled || isLoading}
                                                    className={`
                                                        ${attackType === opt.type ? 'bg-amber-600 hover:bg-amber-700 border-amber-600' : 'border-slate-600 text-slate-300 hover:bg-slate-700 hover:text-white'}
                                                        ${opt.disabled ? 'opacity-50 cursor-not-allowed' : ''}
                                                    `}
                                                >
                                                    <opt.icon className="w-4 h-4 mr-2" />
                                                    {opt.label}
                                                </Button>
                                            ))}
                                        </div>
                                    </div>
                                    
                                    {/* Unit Commitment Sections */}
                                    {attackType === 'ground_battle' && (
                                        <div className="space-y-4 p-4 border border-slate-700 rounded-md">
                                            <h4 className="text-md font-semibold text-white">Commit Ground Units</h4>
                                            <div className="space-y-2">
                                                <Label htmlFor="soldiers" className="text-slate-400 text-sm">Soldiers to Commit (Max: {myMilitary?.soldiers?.toLocaleString() || 0})</Label>
                                                <div className="flex items-center gap-2">
                                                    <Input
                                                        id="soldiers"
                                                        type="number"
                                                        value={soldiersToCommit}
                                                        onChange={(e) => setSoldiersToCommit(Math.min(Math.max(0, Number(e.target.value)), myMilitary?.soldiers || 0))}
                                                        className="bg-slate-700 border-slate-600"
                                                        max={myMilitary?.soldiers || 0}
                                                    />
                                                    <Button variant="outline" className="border-slate-600" onClick={() => handleMaxCommit('soldiers')}>Max</Button>
                                                </div>
                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="tanks" className="text-slate-400 text-sm">Tanks to Commit (Max: {myMilitary?.tanks?.toLocaleString() || 0})</Label>
                                                <div className="flex items-center gap-2">
                                                    <Input
                                                        id="tanks"
                                                        type="number"
                                                        value={tanksToCommit}
                                                        onChange={(e) => setTanksToCommit(Math.min(Math.max(0, Number(e.target.value)), myMilitary?.tanks || 0))}
                                                        className="bg-slate-700 border-slate-600"
                                                        max={myMilitary?.tanks || 0}
                                                    />
                                                    <Button variant="outline" className="border-slate-600" onClick={() => handleMaxCommit('tanks')}>Max</Button>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {attackType === 'air_strike' && (
                                        <div className="space-y-4 p-4 border border-slate-700 rounded-md">
                                            <h4 className="text-md font-semibold text-white">Commit Aircraft</h4>
                                            <div className="space-y-2">
                                                <Label htmlFor="aircraft" className="text-slate-400 text-sm">Aircraft to Commit (Max: {myMilitary?.aircraft?.toLocaleString() || 0})</Label>
                                                <div className="flex items-center gap-2">
                                                    <Input
                                                        id="aircraft"
                                                        type="number"
                                                        value={aircraftToCommit}
                                                        onChange={(e) => setAircraftToCommit(Math.min(Math.max(0, Number(e.target.value)), myMilitary?.aircraft || 0))}
                                                        className="bg-slate-700 border-slate-600"
                                                        max={myMilitary?.aircraft || 0}
                                                    />
                                                    <Button variant="outline" className="border-slate-600" onClick={() => handleMaxCommit('aircraft')}>Max</Button>
                                                </div>
                                            </div>

                                            <div className="space-y-2">
                                                <Label className="text-slate-400 text-sm">Primary Target</Label>
                                                <div className="grid grid-cols-2 gap-2">
                                                    <Button
                                                        variant={airStrikeTarget === 'aircraft' ? 'default' : 'outline'}
                                                        onClick={() => setAirStrikeTarget('aircraft')}
                                                        className={airStrikeTarget === 'aircraft' ? 'bg-blue-600 hover:bg-blue-700 text-xs' : 'border-slate-600 text-xs'}
                                                    >
                                                        <Plane className="w-3 h-3 mr-1" />
                                                        Aircraft
                                                    </Button>
                                                    <Button
                                                        variant={airStrikeTarget === 'tanks' ? 'default' : 'outline'}
                                                        onClick={() => setAirStrikeTarget('tanks')}
                                                        className={airStrikeTarget === 'tanks' ? 'bg-blue-600 hover:bg-blue-700 text-xs' : 'border-slate-600 text-xs'}
                                                    >
                                                        <Shield className="w-3 h-3 mr-1" />
                                                        Tanks
                                                    </Button>
                                                    <Button
                                                        variant={airStrikeTarget === 'warships' ? 'default' : 'outline'}
                                                        onClick={() => setAirStrikeTarget('warships')}
                                                        className={airStrikeTarget === 'warships' ? 'bg-blue-600 hover:bg-blue-700 text-xs' : 'border-slate-600 text-xs'}
                                                    >
                                                        <Ship className="w-3 h-3 mr-1" />
                                                        Warships
                                                    </Button>
                                                    <Button
                                                        variant={airStrikeTarget === 'military_improvements' ? 'default' : 'outline'}
                                                        onClick={() => setAirStrikeTarget('military_improvements')}
                                                        className={airStrikeTarget === 'military_improvements' ? 'bg-blue-600 hover:bg-blue-700 text-xs' : 'border-slate-600 text-xs'}
                                                    >
                                                        <Landmark className="w-3 h-3 mr-1" />
                                                        Military Sites
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {attackType === 'naval_battle' && (
                                        <div className="space-y-4 p-4 border border-slate-700 rounded-md">
                                            <h4 className="text-md font-semibold text-white">Commit Warships</h4>
                                            <div className="space-y-2">
                                                <Label htmlFor="warships" className="text-slate-400 text-sm">Warships to Commit (Max: {myMilitary?.warships?.toLocaleString() || 0})</Label>
                                                <div className="flex items-center gap-2">
                                                    <Input
                                                        id="warships"
                                                        type="number"
                                                        value={warshipsToCommit}
                                                        onChange={(e) => setWarshipsToCommit(Math.min(Math.max(0, Number(e.target.value)), myMilitary?.warships || 0))}
                                                        className="bg-slate-700 border-slate-600"
                                                        max={myMilitary?.warships || 0}
                                                    />
                                                    <Button variant="outline" className="border-slate-600" onClick={() => handleMaxCommit('warships')}>Max</Button>
                                                </div>
                                            </div>

                                            <div className="space-y-2">
                                                <Label className="text-slate-400 text-sm">Primary Target</Label>
                                                <div className="grid grid-cols-2 gap-2">
                                                    <Button
                                                        variant={navalBattleTarget === 'naval_fleet' ? 'default' : 'outline'}
                                                        onClick={() => setNavalBattleTarget('naval_fleet')}
                                                        className={navalBattleTarget === 'naval_fleet' ? 'bg-cyan-600 hover:bg-cyan-700 text-xs' : 'border-slate-600 text-xs'}
                                                    >
                                                        <Ship className="w-3 h-3 mr-1" />
                                                        Naval Fleet
                                                    </Button>
                                                    <Button
                                                        variant={navalBattleTarget === 'city_infrastructure' ? 'default' : 'outline'}
                                                        onClick={() => setNavalBattleTarget('city_infrastructure')}
                                                        className={navalBattleTarget === 'city_infrastructure' ? 'bg-cyan-600 hover:bg-cyan-700 text-xs' : 'border-slate-600 text-xs'}
                                                    >
                                                        <Landmark className="w-3 h-3 mr-1" />
                                                        City Infrastructure
                                                    </Button>
                                                    <Button
                                                        variant={navalBattleTarget === 'aircraft' ? 'default' : 'outline'}
                                                        onClick={() => setNavalBattleTarget('aircraft')}
                                                        className={navalBattleTarget === 'aircraft' ? 'bg-cyan-600 hover:bg-cyan-700 text-xs' : 'border-slate-600 text-xs'}
                                                    >
                                                        <Plane className="w-3 h-3 mr-1" />
                                                        Aircraft
                                                    </Button>
                                                    <Button
                                                        variant={navalBattleTarget === 'army_bases' ? 'default' : 'outline'}
                                                        onClick={() => setNavalBattleTarget('army_bases')}
                                                        className={navalBattleTarget === 'army_bases' ? 'bg-cyan-600 hover:bg-cyan-700 text-xs' : 'border-slate-600 text-xs'}
                                                    >
                                                        <Shield className="w-3 h-3 mr-1" />
                                                        Army Bases
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {attackType === 'bombardment' && (
                                        <div className="space-y-4 p-4 border border-slate-700 rounded-md">
                                            <h4 className="text-md font-semibold text-white">Commit Conventional Bombs</h4>
                                            <div className="flex items-end gap-2">
                                                <div className="flex-1">
                                                    <Label htmlFor="bombs" className="text-slate-400 text-sm">Bombs to use</Label>
                                                    <Input 
                                                        id="bombs" 
                                                        type="number" 
                                                        value={bombsToCommit}
                                                        onChange={e => setBombsToCommit(Math.min(Math.max(0, parseInt(e.target.value, 10) || 0), myMilitary?.conventional_bombs || 0, 1))}
                                                        max={1}
                                                        min={0}
                                                        className="bg-slate-700 border-slate-600"
                                                    />
                                                </div>
                                                <Button variant="outline" className="border-slate-600" onClick={() => handleMaxCommit('conventional_bombs')}>Max (1)</Button>
                                            </div>
                                            <p className="text-xs text-slate-400">You have {(myMilitary?.conventional_bombs || 0).toLocaleString()} bombs available. Only one can be used per strike.</p>
                                        </div>
                                    )}

                                    {attackType === 'nuclear_strike' && (
                                        <div className="p-4 border border-red-500/50 bg-red-900/30 rounded-md text-center">
                                            <h4 className="text-md font-semibold text-red-300 flex items-center justify-center gap-2 mb-2"><AlertTriangle className="w-5 h-5" /> Nuclear Strike Warning!</h4>
                                            <p className="text-sm text-red-200">
                                                Launching a nuclear strike will have devastating consequences. This action is irreversible. You have {(myMilitary?.nuclear_weapons || 0)} available.
                                            </p>
                                            <div className="mt-4">
                                                <Button 
                                                    onClick={() => setNukesToCommit(1)} 
                                                    disabled={(myMilitary?.nuclear_weapons || 0) < 1 || nukesToCommit === 1}
                                                    className="bg-red-800 hover:bg-red-700">
                                                    Commit 1 Nuclear Weapon
                                                </Button>
                                                {nukesToCommit === 1 && <p className="text-green-400 text-sm mt-2">1 nuclear weapon committed.</p>}
                                            </div>
                                        </div>
                                    )}
                                    
                                    {/* Resource Check */}
                                    {(ammoRequired > 0 || gasolineRequired > 0) && (
                                        <div className="mt-4 p-3 bg-slate-700/50 rounded-lg">
                                            <h4 className="text-white font-medium mb-3 flex items-center gap-2">
                                                <Shell className="w-4 h-4" />
                                                Resource Requirements
                                            </h4>
                                            <div className="grid grid-cols-2 gap-4 text-sm">
                                                {ammoRequired > 0 && (
                                                    <div className={`flex justify-between ${hasInsufficientAmmo ? 'text-red-400' : 'text-slate-300'}`}>
                                                        <span>Ammunition:</span>
                                                        <span>{ammoRequired.toLocaleString()} / ${(myResources?.ammo || 0).toLocaleString()}</span>
                                                    </div>
                                                )}
                                                {gasolineRequired > 0 && (
                                                    <div className={`flex justify-between ${hasInsufficientGasoline ? 'text-red-400' : 'text-slate-300'}`}>
                                                        <span>Gasoline:</span>
                                                        <span>{gasolineRequired.toLocaleString()} / ${(myResources?.gasoline || 0).toLocaleString()}</span>
                                                    </div>
                                                )}
                                            </div>
                                            {hasResourceDeficit && (
                                                <div className="mt-3 p-2 bg-amber-500/20 border border-amber-500/30 rounded text-amber-300 text-xs">
                                                    <AlertTriangle className="w-3 h-3 inline mr-1" />
                                                    Insufficient resources will reduce combat effectiveness
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* Feedback Messages */}
                                    {feedback && (
                                        <div className={`mt-4 p-3 rounded-lg ${feedback.type === 'error' ? 'bg-red-500/20 text-red-400' : feedback.type === 'success' ? 'bg-green-500/20 text-green-400' : 'bg-blue-500/20 text-blue-400'}`}>
                                            {feedback.message}
                                        </div>
                                    )}

                                    <Button
                                        onClick={handleAttack}
                                        disabled={isLoading || !canLaunchAttack || isOnCooldown ||
                                            (attackType === 'ground_battle' && soldiersToCommit === 0 && tanksToCommit === 0) ||
                                            (attackType === 'air_strike' && aircraftToCommit === 0) ||
                                            (attackType === 'naval_battle' && warshipsToCommit === 0) ||
                                            (attackType === 'bombardment' && bombsToCommit === 0) ||
                                            (attackType === 'nuclear_strike' && nukesToCommit !== 1)
                                        }
                                        className="w-full mt-4 bg-red-600 hover:bg-red-700 disabled:bg-slate-600 disabled:cursor-not-allowed"
                                    >
                                        {isLoading ? <Loader2 className="animate-spin w-5 h-5 mr-2" /> : ''}
                                        {isOnCooldown
                                            ? `Action Cooldown (${Math.ceil(cooldownTimeLeft)}s)`
                                            : `Launch ${attackType.replace(/_/g, ' ')} (Cost: ${currentActionPointCost} AP)`
                                        }
                                    </Button>
                                    {!canLaunchAttack && !isOnCooldown && <p className="text-red-400 text-xs text-center mt-2">Not enough Tactical Points to launch this attack.</p>}
                                    {isOnCooldown && <p className="text-slate-400 text-xs text-center mt-2">Cannot perform action while on cooldown.</p>}
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Ceasefire Actions */}
                    {!relevantProposal && (
                        <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
                            <CardHeader>
                                <CardTitle className="text-white flex items-center gap-2">
                                    <HandHeart className="w-5 h-5 text-blue-400" />
                                    Diplomatic Options
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-slate-400 text-sm mb-4">
                                    End this conflict through diplomatic means.
                                </p>
                                <Button 
                                    onClick={() => setShowCeasefireModal(true)}
                                    className="bg-blue-600 hover:bg-blue-700"
                                >
                                    <HandHeart className="w-4 h-4 mr-2" />
                                    Propose Ceasefire
                                </Button>
                            </CardContent>
                        </Card>
                    )}
                </div>
                {/* Battle Log Column */}
                <div className="lg:col-span-1">
                    <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm h-full">
                        <CardHeader>
                            <CardTitle className="text-white flex items-center gap-2 text-xl">
                                <Eye className="w-6 h-6 text-indigo-400" />
                                Battle Log
                            </CardTitle>
                            <CardDescription>Recent combat engagements in this war.</CardDescription>
                        </CardHeader>
                        <CardContent className="h-[calc(100%-100px)] overflow-y-auto">
                            {/* The BattleLog component now fetches its own data based on warId for display */}
                            <BattleLog warId={war.id} />
                        </CardContent>
                    </Card>
                </div>
            </div>

            {/* Ceasefire Proposal Modal */}
            <ProposeCeasefireModal
                isOpen={showCeasefireModal}
                onClose={() => setShowCeasefireModal(false)}
                onPropose={handleProposeCeasefire}
                isProposing={isProposingCeasefire}
                opponentName={opponentNation.name}
            />
        </div>
    );
}
