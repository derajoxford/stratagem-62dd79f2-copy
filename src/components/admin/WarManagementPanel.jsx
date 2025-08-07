
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { War, Nation } from "@/api/entities";
import { Swords, Check, X, Hourglass } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { applyWarConclusionLoot } from '@/api/functions/applyWarConclusionLoot'; // Updated import path and function name


export default function WarManagementPanel({ onUpdate = () => {} }) {
    const [wars, setWars] = useState([]);
    const [allNations, setAllNations] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    // Removed feedback state as handleUpdateWarStatus is removed
    // const [feedback, setFeedback] = useState(null); 

    useEffect(() => {
        loadWars();
    }, []);

    const loadWars = async () => {
        setIsLoading(true);
        try {
            const [warsData, nationsData] = await Promise.all([
                War.list('-created_date'),
                Nation.list()
            ]);
            setWars(warsData);
            setAllNations(nationsData);
        } catch (error) {
            console.error("Failed to load wars:", error);
        }
        setIsLoading(false);
    };
    
    // Helper function to check for any other active blockades
    const checkAndLiftBlockade = async (nationId) => {
        const otherWarsAsDefender = await War.filter({ status: 'active', defender_nation_id: nationId });
        const isStillBlockaded = otherWarsAsDefender.some(w => w.blockade_details?.is_active);

        if (!isStillBlockaded) {
            await Nation.update(nationId, { is_blockaded: false });
        }
    };


    const handleEndWar = async (war, newStatus) => {
        if (!newStatus) return;
        try {
            // First, clear any active blockades related to this war
            if (war.blockade_details?.is_active) {
                const blockadedNationId = war.attacker_nation_id === war.blockade_details.blockading_nation_id ? war.defender_nation_id : war.attacker_nation_id;
                await checkAndLiftBlockade(blockadedNationId);
            }
            
            // Then, update the war status and set end_date
            await War.update(war.id, { status: newStatus, end_date: new Date().toISOString(), blockade_details: { is_active: false, blockading_nation_id: null } });
            
            // Apply war conclusion loot if there is a victor
            if (newStatus === 'attacker_victory' || newStatus === 'defender_victory') {
                await applyWarConclusionLoot({ warId: war.id });
            }

            // Also reset action points for both nations
            await Nation.update(war.attacker_nation_id, { action_points: 5 });
            await Nation.update(war.defender_nation_id, { action_points: 5 });
            
            loadWars(); // Refresh the list
        } catch (error) {
            console.error(`Failed to end war ${war.id}:`, error);
        }
    };

    // handleUpdateWarStatus function was removed as its logic is now consolidated into handleEndWar
    // const handleUpdateWarStatus = async (warId, newStatus) => { ... } 

    const getNationName = (id) => allNations.find(n => n.id === id)?.name || 'Unknown';

    return (
        <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
            <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                    <Swords className="w-5 h-5 text-red-400" />
                    War Management
                </CardTitle>
                <CardDescription>View and manage all ongoing and past conflicts.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                    {wars.map(war => (
                        <div key={war.id} className="flex flex-col md:flex-row items-center justify-between p-4 bg-slate-700/50 rounded-lg">
                            <div className="flex-1 mb-4 md:mb-0">
                                <h4 className="font-bold text-white">{war.war_name}</h4>
                                <p className="text-sm text-slate-300">
                                    {getNationName(war.attacker_nation_id)} vs {getNationName(war.defender_nation_id)}
                                </p>
                                <p className="text-xs text-slate-400">Status: <span className="font-medium capitalize">{war.status}</span></p>
                                {war.blockade_details?.is_active && (
                                     <p className="text-xs text-red-400">Blockade Active</p>
                                )}
                            </div>
                            {war.status === 'active' && (
                                <div className="flex items-center gap-2">
                                    <Select onValueChange={(value) => handleEndWar(war, value)}>
                                        <SelectTrigger className="w-[200px]">
                                            <SelectValue placeholder="End War As..." />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="attacker_victory">Attacker Victory</SelectItem>
                                            <SelectItem value="defender_victory">Defender Victory</SelectItem>
                                            <SelectItem value="ceasefire">Ceasefire</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}
