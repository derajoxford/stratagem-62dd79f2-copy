import React, { useState, useEffect } from "react";
import { Nation } from "@/api/entities";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Globe, Search, Users, BarChart, Banknote } from "lucide-react";
import NationCard from "../components/world/NationCard";
import NationDetailsModal from "../components/world/NationDetailsModal";

export default function WorldNationsPage() {
    const [nations, setNations] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [selectedNationId, setSelectedNationId] = useState(null);

    useEffect(() => {
        loadNationsData();
    }, []);

    const loadNationsData = async () => {
        setIsLoading(true);
        try {
            const allNations = await Nation.filter({ active: true });
            setNations(allNations);
        } catch (error) {
            console.error("Error loading nations data:", error);
        }
        setIsLoading(false);
    };

    const filteredNations = nations.filter(nation =>
        nation.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        nation.leader_name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const mostPopulous = nations.reduce((prev, current) => (prev.population > current.population) ? prev : current, { population: 0 });
    const largestTreasury = nations.reduce((prev, current) => (prev.treasury > current.treasury) ? prev : current, { treasury: 0 });

    if (isLoading) {
        return (
            <div className="p-8">
                <div className="max-w-7xl mx-auto">
                    <div className="animate-pulse space-y-6">
                        <div className="h-8 bg-slate-700 rounded w-64"></div>
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                            {Array(4).fill(0).map((_, i) => <div key={i} className="h-24 bg-slate-700 rounded"></div>)}
                        </div>
                        <div className="h-10 bg-slate-700 rounded w-full"></div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {Array(6).fill(0).map((_, i) => <div key={i} className="h-48 bg-slate-700 rounded"></div>)}
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="p-6 md:p-8">
            <div className="max-w-7xl mx-auto">
                <div className="mb-8">
                    <h1 className="text-3xl md:text-4xl font-bold text-white mb-2 flex items-center gap-3">
                        <Globe className="w-8 h-8 text-amber-400" />
                        World Nations
                    </h1>
                    <p className="text-slate-400 text-lg">
                        Survey the landscape of active nations across the globe.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                    <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium text-slate-300">Total Nations</CardTitle>
                            <Users className="w-4 h-4 text-blue-400" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-white">{nations.length}</div>
                        </CardContent>
                    </Card>
                    <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium text-slate-300">Most Populous</CardTitle>
                            <BarChart className="w-4 h-4 text-purple-400" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-white">{mostPopulous.name || 'N/A'}</div>
                            <p className="text-xs text-slate-400">{mostPopulous.population?.toLocaleString()} citizens</p>
                        </CardContent>
                    </Card>
                    <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium text-slate-300">Largest Treasury</CardTitle>
                            <Banknote className="w-4 h-4 text-green-400" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-white">{largestTreasury.name || 'N/A'}</div>
                            <p className="text-xs text-slate-400">${largestTreasury.treasury?.toLocaleString()}</p>
                        </CardContent>
                    </Card>
                </div>

                <div className="mb-6">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                        <Input
                            placeholder="Search nations by name or leader..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-10 bg-slate-700 border-slate-600 text-white w-full"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredNations.map((nation) => (
                        <NationCard
                            key={nation.id}
                            nation={nation}
                            onViewDetails={() => setSelectedNationId(nation.id)}
                        />
                    ))}
                </div>

                {filteredNations.length === 0 && (
                    <Card className="bg-slate-800/80 border-slate-700">
                        <CardContent className="py-12 text-center text-slate-400">
                            No nations found matching your search.
                        </CardContent>
                    </Card>
                )}
            </div>
            
            <NationDetailsModal
                nationId={selectedNationId}
                isOpen={!!selectedNationId}
                onClose={() => setSelectedNationId(null)}
            />
        </div>
    );
}