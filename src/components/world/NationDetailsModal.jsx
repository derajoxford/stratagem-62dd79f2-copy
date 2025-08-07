import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { X, Users, Coins, Shield, Map, Building, Atom, Bomb, Ship, Plane } from 'lucide-react';

export default function NationDetailsModal({ isOpen, onClose, nation, military, resources }) {
    if (!isOpen || !nation) return null;

    const militaryDetails = [
        { name: 'Soldiers', value: military?.soldiers, icon: Users },
        { name: 'Tanks', value: military?.tanks, icon: Shield },
        { name: 'Aircraft', value: military?.aircraft, icon: Plane },
        { name: 'Warships', value: military?.warships, icon: Ship },
        { name: 'Conventional Bombs', value: military?.conventional_bombs, icon: Bomb },
        { name: 'Nuclear Weapons', value: military?.nuclear_weapons, icon: Atom },
    ];
    
    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
            <Card className="w-full max-w-2xl bg-slate-800 border-slate-700 max-h-[90vh]">
                <CardHeader className="flex flex-row items-start justify-between">
                    <div>
                        <CardTitle className="text-white text-2xl">{nation.name}</CardTitle>
                        <CardDescription className="text-slate-400">Detailed intelligence report</CardDescription>
                    </div>
                    <Button variant="ghost" size="icon" onClick={onClose}>
                        <X className="w-5 h-5 text-slate-400" />
                    </Button>
                </CardHeader>
                <CardContent className="space-y-6 overflow-y-auto max-h-[calc(90vh-80px)]">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                        <div className="bg-slate-700/50 p-3 rounded-lg">
                            <Users className="w-6 h-6 mx-auto text-blue-400 mb-2"/>
                            <p className="text-sm text-slate-400">Population</p>
                            <p className="font-bold text-white">{nation.population?.toLocaleString()}</p>
                        </div>
                        <div className="bg-slate-700/50 p-3 rounded-lg">
                            <Coins className="w-6 h-6 mx-auto text-green-400 mb-2"/>
                            <p className="text-sm text-slate-400">Treasury</p>
                            <p className="font-bold text-white">${nation.treasury?.toLocaleString()}</p>
                        </div>
                         <div className="bg-slate-700/50 p-3 rounded-lg">
                            <Building className="w-6 h-6 mx-auto text-indigo-400 mb-2"/>
                            <p className="text-sm text-slate-400">Cities</p>
                            <p className="font-bold text-white">{nation.cities}</p>
                        </div>
                        <div className="bg-slate-700/50 p-3 rounded-lg">
                            <Map className="w-6 h-6 mx-auto text-orange-400 mb-2"/>
                            <p className="text-sm text-slate-400">Territory</p>
                            <p className="font-bold text-white">{nation.territory?.toLocaleString()} ac</p>
                        </div>
                    </div>

                    <div>
                        <h3 className="text-lg font-bold text-white mb-3">Military Forces</h3>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                            {militaryDetails.map(item => (
                                <div key={item.name} className="flex items-center gap-3 p-2 bg-slate-700/50 rounded-md">
                                    <item.icon className="w-5 h-5 text-red-400"/>
                                    <div>
                                        <p className="text-sm text-slate-400">{item.name}</p>
                                        <p className="font-medium text-white">{item.value?.toLocaleString() || 0}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}