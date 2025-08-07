
import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Building2,
  Factory,
  Zap,
  Shield,
  Wrench,
  Banknote // New icon
} from "lucide-react";

import BuildingCategory from "./BuildingCategory";

export default function CityInfrastructure({ city, nation, gameConfig, onUpdate, myResources }) {
  const [selectedCategory, setSelectedCategory] = useState("Economy & Population"); // Updated initial state

  // Defensive check - don't render if essential data is missing
  if (!city || !gameConfig) {
    return (
      <Card className="bg-slate-900/50 border-slate-800 text-white">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Building2 className="w-5 h-5 text-amber-400" />
            City Infrastructure
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 text-center text-slate-400">
          Loading infrastructure data...
        </CardContent>
      </Card>
    );
  }

  const buildingCategories = [
    {
        name: 'Economy & Population',
        icon: Banknote,
        color: 'text-green-400',
        buildings: ['banks', 'factories', 'shopping_malls', 'corporate_offices', 'logistics_hubs', 'hospitals', 'schools']
    },
    {
        name: 'Resource Production',
        icon: Factory,
        color: 'text-orange-400',
        buildings: ['uranium_mines', 'coal_mines', 'iron_mines', 'bauxite_mines', 'oil_wells', 'farms', 'copper_mines', 'gold_mines', 'diamond_mines', 'forestry']
    },
    {
        name: 'Resource Processing',
        icon: Wrench,
        color: 'text-yellow-400',
        buildings: ['steel_mills', 'aluminum_smelters', 'oil_refineries', 'ammunition_factories']
    },
    {
        name: 'Power & Environment',
        icon: Zap,
        color: 'text-cyan-400',
        buildings: ['coal_power_plants', 'nuclear_power_plants', 'recycling_center', 'stormwater_management', 'public_transit', 'ev_incentives']
    },
    {
        name: 'Military & Defense',
        icon: Shield,
        color: 'text-red-400',
        buildings: ['military_bases', 'ground_armaments', 'airports', 'seaports', 'bomb_factories', 'high_energy_weapons_center']
    }
  ];

  const totalBuildings = Object.values(city.infrastructure || {}).reduce((sum, count) => sum + count, 0);
  const availableSlots = Math.floor((city.infrastructure_slots || 0) / 50) - totalBuildings;

  return (
    <Card className="bg-slate-900/50 border-slate-800 text-white">
      <CardHeader>
        <div className="flex justify-between items-center">
          <CardTitle className="text-white flex items-center gap-2">
            <Building2 className="w-5 h-5 text-amber-400" />
            City Infrastructure
          </CardTitle>
          <Badge className={`${availableSlots <= 0 ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'}`}>
            {availableSlots} slots available
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Tabs value={selectedCategory} onValueChange={setSelectedCategory}>
          <TabsList className="grid grid-cols-5 bg-slate-700 mb-6">
            {buildingCategories.map((category) => (
              <TabsTrigger
                key={category.name}
                value={category.name}
                className="data-[state=active]:bg-slate-600"
              >
                <category.icon className="w-5 h-5" />
              </TabsTrigger>
            ))}
          </TabsList>

          {buildingCategories.map((category) => (
            <TabsContent key={category.name} value={category.name}>
              <BuildingCategory
                categoryName={category.name}
                buildings={category.buildings}
                city={city}
                nation={nation}
                myResources={myResources}
                gameConfig={gameConfig}
                onUpdate={onUpdate}
                availableSlots={availableSlots}
              />
            </TabsContent>
          ))}
        </Tabs>
      </CardContent>
    </Card>
  );
}
