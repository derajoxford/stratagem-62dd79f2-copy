import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Building2, 
  Factory, 
  Zap, 
  Pickaxe,
  Shield,
  Plane,
  Leaf
} from "lucide-react";

import BuildingCategory from "./BuildingCategory";

export default function CityInfrastructure({ city, nation, gameConfig, onUpdate }) {
  const [selectedCategory, setSelectedCategory] = useState("economic");

  const categories = {
    economic: {
      icon: Building2,
      color: "text-green-400",
      buildings: ['banks', 'factories', 'shopping_malls', 'corporate_offices', 'logistics_hubs']
    },
    power: {
      icon: Zap,
      color: "text-yellow-400", 
      buildings: ['coal_power_plants', 'nuclear_power_plants']
    },
    resource: {
      icon: Pickaxe,
      color: "text-orange-400",
      buildings: ['uranium_mines', 'coal_mines', 'iron_mines', 'steel_mills', 'aluminum_smelters', 'bauxite_mines', 'oil_wells', 'farms', 'copper_mines', 'gold_mines', 'diamond_mines', 'forestry']
    },
    public: {
      icon: Building2,
      color: "text-blue-400",
      buildings: ['hospitals', 'schools']
    },
    military: {
      icon: Shield,
      color: "text-red-400",
      buildings: ['military_bases']
    },
    transport: {
      icon: Plane,
      color: "text-purple-400",
      buildings: ['airports', 'seaports']
    },
    environmental: {
      icon: Leaf,
      color: "text-emerald-400",
      buildings: ['recycling_center', 'stormwater_management', 'public_transit', 'ev_incentives']
    }
  };

  const totalBuildings = Object.values(city.infrastructure || {}).reduce((sum, count) => sum + count, 0);
  const availableSlots = Math.floor((city.infrastructure_slots || 0) / 50) - totalBuildings;

  return (
    <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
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
          <TabsList className="grid grid-cols-4 lg:grid-cols-7 bg-slate-700 mb-6">
            {Object.entries(categories).map(([key, category]) => {
              const IconComponent = category.icon;
              return (
                <TabsTrigger 
                  key={key} 
                  value={key}
                  className="data-[state=active]:bg-slate-600"
                >
                  <IconComponent className={`w-4 h-4 ${category.color}`} />
                </TabsTrigger>
              );
            })}
          </TabsList>

          {Object.entries(categories).map(([key, category]) => (
            <TabsContent key={key} value={key}>
              <BuildingCategory
                categoryName={key}
                buildings={category.buildings}
                city={city}
                nation={nation}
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