import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { City, Nation } from "@/api/entities";
import { Plus, Minus, Loader2 } from "lucide-react";

const buildingNames = {
    banks: "Bank",
    factories: "Factory",
    shopping_malls: "Shopping Mall",
    corporate_offices: "Corporate Office",
    logistics_hubs: "Logistics Hub",
    hospitals: "Hospital",
    schools: "School",
    coal_power_plants: "Coal Power Plant",
    nuclear_power_plants: "Nuclear Power Plant",
    uranium_mines: "Uranium Mine",
    coal_mines: "Coal Mine",
    iron_mines: "Iron Mine",
    steel_mills: "Steel Mill",
    aluminum_smelters: "Aluminum Smelter",
    bauxite_mines: "Bauxite Mine",
    oil_wells: "Oil Well",
    farms: "Farm",
    copper_mines: "Copper Mine",
    gold_mines: "Gold Mine",
    diamond_mines: "Diamond Mine",
    military_bases: "Military Base",
    airports: "Airport",
    seaports: "Seaport",
    forestry: "Forestry",
    recycling_center: "Recycling Center",
    stormwater_management: "Stormwater Management",
    public_transit: "Public Transit",
    ev_incentives: "EV Incentives",
};

export default function BuildingCategory({ categoryName, buildings, city, nation, gameConfig, onUpdate, availableSlots }) {
  const [processingBuilding, setProcessingBuilding] = useState(null);

  const getBuildingCost = (buildingKey) => {
    return gameConfig?.city_improvement_costs?.[buildingKey] || 0;
  };
  
  const handleBuild = async (buildingKey) => {
    setProcessingBuilding(buildingKey);
    const cost = getBuildingCost(buildingKey);

    if (nation.treasury < cost || availableSlots <= 0) {
      alert("Insufficient funds or building slots.");
      setProcessingBuilding(null);
      return;
    }

    try {
      const currentCount = city.infrastructure?.[buildingKey] || 0;
      const newInfrastructure = { ...city.infrastructure, [buildingKey]: currentCount + 1 };
      
      let updates = {
        city: { infrastructure: newInfrastructure },
        nation: { treasury: nation.treasury - cost }
      };

      if (categoryName === 'power') {
        const powerOutput = gameConfig.power_plant_settings?.[buildingKey]?.power_output || 0;
        updates.city.power_capacity = (city.power_capacity || 0) + powerOutput;
      }

      await Promise.all([
        City.update(city.id, updates.city),
        Nation.update(nation.id, updates.nation)
      ]);

      await onUpdate();
    } catch (error) {
      console.error(`Failed to build ${buildingKey}:`, error);
      alert(`Failed to build ${buildingKey}.`);
    } finally {
      setProcessingBuilding(null);
    }
  };
  
  const handleSell = async (buildingKey) => {
    setProcessingBuilding(buildingKey);
    const currentCount = city.infrastructure?.[buildingKey] || 0;
    if (currentCount <= 0) {
      setProcessingBuilding(null);
      return;
    }

    const cost = getBuildingCost(buildingKey);
    const sellPercentage = gameConfig?.improvement_sell_percentage || 75;
    const refund = Math.floor(cost * (sellPercentage / 100));

    try {
      const newInfrastructure = { ...city.infrastructure, [buildingKey]: currentCount - 1 };
      
      let updates = {
        city: { infrastructure: newInfrastructure },
        nation: { treasury: nation.treasury + refund }
      };

      if (categoryName === 'power') {
        const powerOutput = gameConfig.power_plant_settings?.[buildingKey]?.power_output || 0;
        updates.city.power_capacity = Math.max(0, (city.power_capacity || 0) - powerOutput);
      }

      await Promise.all([
        City.update(city.id, updates.city),
        Nation.update(nation.id, updates.nation)
      ]);
      
      await onUpdate();
    } catch (error) {
      console.error(`Failed to sell ${buildingKey}:`, error);
      alert(`Failed to sell ${buildingKey}.`);
    } finally {
      setProcessingBuilding(null);
    }
  };

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-white capitalize">{categoryName} Buildings</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {buildings.map((key) => {
          const cost = getBuildingCost(key);
          const currentCount = city.infrastructure?.[key] || 0;
          const isProcessing = processingBuilding === key;

          return (
            <div key={key} className="p-4 bg-slate-700/50 rounded-lg flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-center">
                    <h4 className="font-bold text-white">{buildingNames[key] || key}</h4>
                    <p className="text-xl font-bold text-white">{currentCount}</p>
                </div>
                <p className="text-sm text-green-400">${cost.toLocaleString()}</p>
              </div>
              <div className="flex gap-2 mt-3">
                <Button
                  size="sm"
                  className="w-full bg-slate-600 hover:bg-slate-500"
                  onClick={() => handleSell(key)}
                  disabled={isProcessing || currentCount <= 0}
                >
                  {isProcessing && currentCount > 0 ? <Loader2 className="w-4 h-4 animate-spin" /> : <Minus className="w-4 h-4" />}
                </Button>
                <Button
                  size="sm"
                  className="w-full bg-amber-600 hover:bg-amber-700"
                  onClick={() => handleBuild(key)}
                  disabled={isProcessing || nation.treasury < cost || availableSlots <= 0}
                >
                  {isProcessing && currentCount === 0 ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}