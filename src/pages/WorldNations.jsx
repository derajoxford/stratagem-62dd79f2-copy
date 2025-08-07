
import React, { useState, useEffect } from "react";
import { Nation, Military, Resource, GameConfig, User } from "@/api/entities";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Globe, Search, Users, BarChart, Banknote, Loader2, Crown, Coins, Shield } from "lucide-react";
import NationCard from "../components/world/NationCard";
import NationDetailsModal from "../components/world/NationDetailsModal";
import DeclareWarModal from "../components/war/DeclareWarModal";

export default function WorldNationsPage() {
    const [data, setData] = useState({
        nations: [],
        militaries: [],
        resources: [],
        myNation: null,
        myMilitary: null,
        myResources: null,
        gameConfig: null,
    });
    const [isLoading, setIsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedNation, setSelectedNation] = useState(null);
    const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
    const [isWarModalOpen, setIsWarModalOpen] = useState(false);
    const [warTarget, setWarTarget] = useState(null);

    const loadData = async () => {
        setIsLoading(true);
        try {
            const currentUser = await User.me();
            const [nationsData, militariesData, resourcesData, gameConfigData] = await Promise.all([
                Nation.list(),
                Military.list(),
                Resource.list(),
                GameConfig.list(),
            ]);

            const playerNation = nationsData.find(n => n.created_by_id === currentUser.id && n.active);

            setData({
                nations: nationsData,
                militaries: militariesData,
                resources: resourcesData,
                gameConfig: gameConfigData[0] || null,
                myNation: playerNation,
                myMilitary: playerNation ? militariesData.find(m => m.nation_id === playerNation.id) : null,
                myResources: playerNation ? resourcesData.find(r => r.nation_id === playerNation.id) : null,
            });
        } catch (error) {
            console.error("Error loading world data:", error);
        }
        setIsLoading(false);
    };

    useEffect(() => {
        loadData();
    }, []);

    const handleViewDetails = (nation) => {
        setSelectedNation(nation);
        setIsDetailsModalOpen(true);
    };

    const handleDeclareWar = (nation) => {
        setWarTarget(nation);
        setIsWarModalOpen(true);
    };

    const handleCloseWarModal = () => {
        setIsWarModalOpen(false);
        setWarTarget(null);
        // loadData(); // Refresh data after war declaration - This is replaced by onUpdate prop
    };

    if (isLoading) {
        return (
            <div className="p-8 flex justify-center items-center h-full">
                <Loader2 className="w-12 h-12 text-amber-400 animate-spin" />
            </div>
        );
    }

    if (!data.myNation) {
        return (
            <div className="p-8 text-center">
                <Globe className="w-16 h-16 mx-auto text-slate-500 mb-4" />
                <h2 className="text-2xl font-bold text-white mb-2">Create Your Nation First</h2>
                <p className="text-slate-400">You need a nation to view the world stage.</p>
            </div>
        );
    }

    const filteredNations = data.nations.filter(nation => 
        nation.active && 
        nation.id !== data.myNation.id &&
        (nation.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
         nation.leader_name.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    const activeNations = data.nations.filter(n => n.active);
    const mostPopulous = activeNations.length > 0 ? activeNations.reduce((prev, current) => (prev.population > current.population) ? prev : current) : { population: 0, name: "N/A" };
    const strongestMilitary = data.militaries.length > 0 ? data.militaries.reduce((prev, current) => {
        const prevNation = data.nations.find(n => n.id === prev.nation_id);
        const currentNation = data.nations.find(n => n.id === current.nation_id);
        if (!prevNation || !currentNation) return prev;
        return prevNation.military_strength > currentNation.military_strength ? prev : current;
    }, data.militaries[0]) : { nation_id: null };
    const strongestNation = data.nations.find(n => n.id === strongestMilitary.nation_id);

    return (
        <div className="p-6 md:p-8">
            <div className="max-w-7xl mx-auto">
                <div className="mb-8">
                    <h1 className="text-4xl font-bold text-white mb-2">World Stage</h1>
                    <p className="text-xl text-slate-400">Survey all nations, view their power, and plan your moves.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                    <Card className="bg-slate-800/50 border-slate-700">
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium text-slate-400">Active Nations</CardTitle>
                            <Globe className="w-4 h-4 text-slate-500" />
                        </CardHeader>
                        <CardContent><div className="text-2xl font-bold text-white">{activeNations.length}</div></CardContent>
                    </Card>
                    <Card className="bg-slate-800/50 border-slate-700">
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium text-slate-400">Most Populous</CardTitle>
                            <Users className="w-4 h-4 text-slate-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-white">{mostPopulous.name}</div>
                            <p className="text-xs text-slate-400">{mostPopulous.population?.toLocaleString()} citizens</p>
                        </CardContent>
                    </Card>
                    <Card className="bg-slate-800/50 border-slate-700">
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium text-slate-400">Top Military</CardTitle>
                            <Shield className="w-4 h-4 text-slate-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-white">{strongestNation?.name || 'N/A'}</div>
                            <p className="text-xs text-slate-400">{strongestNation?.military_strength?.toLocaleString()} power</p>
                        </CardContent>
                    </Card>
                    <Card className="bg-slate-800/50 border-slate-700">
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium text-slate-400">Your Nation</CardTitle>
                            <Crown className="w-4 h-4 text-amber-500" />
                        </CardHeader>
                        <CardContent><div className="text-2xl font-bold text-white">{data.myNation.name}</div></CardContent>
                    </Card>
                </div>
                
                <div className="mb-6">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                        <Input 
                            placeholder="Search by nation or leader name..."
                            className="bg-slate-800 border-slate-700 pl-10"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {filteredNations.map(nation => {
                        const military = data.militaries.find(m => m.nation_id === nation.id);
                        const resources = data.resources.find(r => r.nation_id === nation.id);
                        return (
                            <NationCard 
                                key={nation.id}
                                nation={nation}
                                military={military}
                                resources={resources}
                                onViewDetails={handleViewDetails}
                                onDeclareWar={handleDeclareWar}
                            />
                        );
                    })}
                </div>
            </div>

            {isDetailsModalOpen && selectedNation && (
                <NationDetailsModal 
                    isOpen={isDetailsModalOpen}
                    onClose={() => setIsDetailsModalOpen(false)}
                    nation={selectedNation}
                    military={data.militaries.find(m => m.nation_id === selectedNation.id)}
                    resources={data.resources.find(r => r.nation_id === selectedNation.id)}
                />
            )}

            {isWarModalOpen && warTarget && (
                <DeclareWarModal
                    isOpen={isWarModalOpen}
                    onClose={handleCloseWarModal}
                    myNation={data.myNation}
                    myMilitary={data.myMilitary}
                    targetNation={warTarget}
                    gameConfig={data.gameConfig}
                    onUpdate={loadData}
                />
            )}
        </div>
    );
}
