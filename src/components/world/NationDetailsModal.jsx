import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Nation, Military, Resource, City, Alliance } from "@/api/entities";
import { Badge } from "@/components/ui/badge";
import { 
    Users, Banknote, Building, Shield, Globe, Crown, Map, Box, Plane, Ship, Truck, Zap, Bomb,
    Fuel, Gem, Wheat, Mountain, Pickaxe, Drill, Trees, Hammer, Layers, Coins as GoldIcon,
    Hourglass
} from "lucide-react";

const resourceIcons = {
  oil: Fuel, iron: Mountain, steel: Hammer, aluminum: Layers, coal: Pickaxe, uranium: Zap,
  food: Wheat, gold: GoldIcon, bauxite: Mountain, copper: Drill, diamonds: Gem, wood: Trees
};

const unitIcons = {
  soldiers: Users, tanks: Truck, aircraft: Plane, warships: Ship,
  conventional_bombs: Bomb, nuclear_weapons: Zap
};

export default function NationDetailsModal({ nationId, isOpen, onClose }) {
    const [nation, setNation] = useState(null);
    const [military, setMilitary] = useState(null);
    const [resources, setResources] = useState(null);
    const [cities, setCities] = useState([]);
    const [alliance, setAlliance] = useState(null);
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        if (nationId) {
            loadNationDetails();
        }
    }, [nationId]);

    const loadNationDetails = async () => {
        setIsLoading(true);
        try {
            const [
                nationData,
                militaryData,
                resourceData,
                cityData,
                alliancesData
            ] = await Promise.all([
                Nation.get(nationId),
                Military.filter({ nation_id: nationId }),
                Resource.filter({ nation_id: nationId }),
                City.filter({ nation_id: nationId }),
                Alliance.list()
            ]);

            setNation(nationData);
            setMilitary(militaryData[0] || null);
            setResources(resourceData[0] || null);
            setCities(cityData);
            
            const nationAlliance = alliancesData.find(a => 
                a.founder_nation_id === nationId || a.member_nations.includes(nationId)
            );
            setAlliance(nationAlliance || null);

        } catch (error) {
            console.error("Error loading nation details:", error);
        }
        setIsLoading(false);
    };
    
    if (!nation) {
        return null;
    }

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-4xl bg-slate-800 border-slate-700 text-white">
                <DialogHeader>
                    <DialogTitle className="text-2xl text-amber-400">{nation?.name}</DialogTitle>
                    <DialogDescription className="text-slate-400">
                        A detailed overview of {nation?.leader_name}'s nation.
                    </DialogDescription>
                </DialogHeader>

                {isLoading ? (
                    <div className="h-96 flex items-center justify-center">
                        <Hourglass className="w-8 h-8 animate-spin text-amber-400" />
                    </div>
                ) : (
                    <Tabs defaultValue="overview" className="w-full mt-4">
                        <TabsList className="grid w-full grid-cols-4 bg-slate-900/50">
                            <TabsTrigger value="overview">Overview</TabsTrigger>
                            <TabsTrigger value="military">Military</TabsTrigger>
                            <TabsTrigger value="economy">Economy</TabsTrigger>
                            <TabsTrigger value="cities">Cities</TabsTrigger>
                        </TabsList>
                        
                        <TabsContent value="overview" className="mt-4 p-4 bg-slate-700/30 rounded-lg">
                            <div className="grid grid-cols-2 gap-4">
                                <div><strong className="text-slate-400">Leader:</strong> {nation.leader_name}</div>
                                <div><strong className="text-slate-400">Government:</strong> {nation.government_type}</div>
                                <div><strong className="text-slate-400">Population:</strong> {nation.population.toLocaleString()}</div>
                                <div><strong className="text-slate-400">Treasury:</strong> ${nation.treasury.toLocaleString()}</div>
                                <div><strong className="text-slate-400">Territory:</strong> {nation.territory.toLocaleString()} acres</div>
                                <div><strong className="text-slate-400">Cities:</strong> {nation.cities}</div>
                                <div>
                                    <strong className="text-slate-400">Alliance:</strong> 
                                    {alliance ? (
                                        <Badge className="ml-2 bg-purple-500/20 text-purple-400">{alliance.name}</Badge>
                                    ) : (
                                        <span className="text-slate-500"> None</span>
                                    )}
                                </div>
                            </div>
                        </TabsContent>

                        <TabsContent value="military" className="mt-4 p-4 bg-slate-700/30 rounded-lg">
                           {military ? (
                               <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                   {Object.keys(unitIcons).map(unit => {
                                       const Icon = unitIcons[unit];
                                       const count = military[unit] || 0;
                                       if (count === 0) return null;
                                       return (
                                           <div key={unit} className="flex items-center gap-2">
                                               <Icon className="w-5 h-5 text-red-400" />
                                               <span className="capitalize">{unit.replace('_', ' ')}:</span>
                                               <span className="font-bold">{count.toLocaleString()}</span>
                                           </div>
                                       )
                                   })}
                               </div>
                           ) : <p className="text-slate-400">No military data available.</p>}
                        </TabsContent>

                        <TabsContent value="economy" className="mt-4 p-4 bg-slate-700/30 rounded-lg">
                            {resources ? (
                               <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                   {Object.keys(resourceIcons).map(res => {
                                       const Icon = resourceIcons[res];
                                       const amount = resources[res] || 0;
                                       if (amount === 0 && !resources.daily_production?.[res]) return null;
                                       return (
                                           <div key={res} className="flex items-center gap-2 text-sm">
                                               <Icon className="w-4 h-4 text-amber-400" />
                                               <span className="capitalize">{res}:</span>
                                               <span className="font-bold">{amount.toLocaleString()}</span>
                                                {resources.daily_production?.[res] > 0 && <span className="text-green-400 text-xs">(+{resources.daily_production[res]})</span>}
                                           </div>
                                       )
                                   })}
                               </div>
                           ) : <p className="text-slate-400">No resource data available.</p>}
                        </TabsContent>
                        
                        <TabsContent value="cities" className="mt-4 p-4 bg-slate-700/30 rounded-lg max-h-64 overflow-y-auto">
                            {cities.length > 0 ? (
                                <div className="space-y-2">
                                    {cities.map(city => (
                                        <div key={city.id} className="flex justify-between items-center bg-slate-800/50 p-2 rounded">
                                            <span className="font-medium">{city.name}</span>
                                            <div className="flex gap-4 text-sm">
                                                <span><Users className="w-4 h-4 inline mr-1"/>{city.population.toLocaleString()}</span>
                                                <span><Map className="w-4 h-4 inline mr-1"/>{city.land_area.toLocaleString()} acres</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : <p className="text-slate-400">No city data available.</p>}
                        </TabsContent>

                    </Tabs>
                )}
            </DialogContent>
        </Dialog>
    );
}