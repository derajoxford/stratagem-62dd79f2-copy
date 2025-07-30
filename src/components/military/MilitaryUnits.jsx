
import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  Users, 
  Truck, 
  Plane, 
  Ship, 
  Bomb, 
  Zap,
  Plus,
  Coins,
  Mountain,
  Fuel,
  Pickaxe,
  Drill,
  Hammer,
  Layers // Added Layers icon for aluminum
} from "lucide-react";
import { Military, Nation, Resource } from "@/api/entities";

const unitData = {
  soldiers: {
    name: "Soldiers",
    icon: Users,
    cost: 1000,
    description: "Infantry units",
    color: "text-green-400"
  },
  tanks: {
    name: "Tanks",
    icon: Truck,
    cost: 50000,
    description: "Armored vehicles",
    color: "text-blue-400"
  },
  aircraft: {
    name: "Aircraft",
    icon: Plane,
    cost: 100000,
    description: "Air force units",
    color: "text-purple-400"
  },
  warships: {
    name: "Warships",
    icon: Ship,
    cost: 200000,
    description: "Naval vessels",
    color: "text-cyan-400"
  },
  conventional_bombs: {
    name: "Conventional Bombs",
    icon: Bomb,
    cost: 25000,
    description: "Standard explosives",
    color: "text-orange-400"
  },
  nuclear_weapons: {
    name: "Nuclear Weapons",
    icon: Zap,
    cost: 1000000,
    description: "WMDs - Handle with care",
    color: "text-red-400"
  }
};

const resourceIcons = {
  iron: Mountain,
  steel: Hammer,
  aluminum: Layers, // Added aluminum resource icon
  oil: Fuel,
  uranium: Zap,
  bauxite: Mountain,
  copper: Drill
};

export default function MilitaryUnits({ nation, military, resources, gameConfig, onUpdate }) {
  const [quantities, setQuantities] = useState({});
  const [purchasing, setPurchasing] = useState({});

  const handlePurchase = async (unitType) => {
    const quantity = parseInt(quantities[unitType]) || 1;
    const unitCost = gameConfig?.unit_costs?.[unitType] || unitData[unitType].cost;
    const totalCost = unitCost * quantity;

    if (nation.treasury < totalCost) return;

    // Check resource requirements
    const resourceRequirements = gameConfig?.unit_resource_requirements?.[unitType] || {};
    const missingResources = [];
    
    for (const [resource, required] of Object.entries(resourceRequirements)) {
      const totalRequired = required * quantity;
      const available = resources?.[resource] || 0;
      if (totalRequired > 0 && available < totalRequired) {
        missingResources.push({ resource, required: totalRequired, available });
      }
    }

    if (missingResources.length > 0) {
      console.error("Insufficient resources:", missingResources);
      return;
    }

    setPurchasing({...purchasing, [unitType]: true});

    try {
      const promises = [];

      // Update military units
      if (military) {
        promises.push(Military.update(military.id, {
          [unitType]: (military[unitType] || 0) + quantity
        }));
      } else {
        const newMilitary = {
          nation_id: nation.id,
          soldiers: 0,
          tanks: 0,
          aircraft: 0,
          warships: 0,
          conventional_bombs: 0,
          nuclear_weapons: 0,
          military_investment: 0,
          training_level: 1
        };
        newMilitary[unitType] = quantity;
        promises.push(Military.create(newMilitary));
      }

      // Update nation treasury
      promises.push(Nation.update(nation.id, {
        treasury: nation.treasury - totalCost
      }));

      // Consume resources
      if (Object.keys(resourceRequirements).length > 0 && resources) {
        const updatedResources = { ...resources };
        for (const [resource, required] of Object.entries(resourceRequirements)) {
          if (required > 0) {
            updatedResources[resource] = (updatedResources[resource] || 0) - (required * quantity);
          }
        }
        
        // This logic was missing from the original. The resources object to update must have an id.
        if(resources.id) {
            promises.push(Resource.update(resources.id, updatedResources));
        } else {
            // This case should ideally not happen if a nation has resources, but as a fallback.
            promises.push(Resource.create({...updatedResources, nation_id: nation.id}));
        }

      }

      await Promise.all(promises);
      setQuantities({...quantities, [unitType]: 1});
      onUpdate();
    } catch (error) {
      console.error("Error purchasing units:", error);
    }

    setPurchasing({...purchasing, [unitType]: false});
  };

  const canAffordUnit = (unitType, quantity) => {
    const unitCost = gameConfig?.unit_costs?.[unitType] || unitData[unitType].cost;
    const totalCost = unitCost * quantity;
    
    if (nation.treasury < totalCost) return false;

    const resourceRequirements = gameConfig?.unit_resource_requirements?.[unitType] || {};
    for (const [resource, required] of Object.entries(resourceRequirements)) {
      const totalRequired = required * quantity;
      const available = resources?.[resource] || 0;
      if (totalRequired > 0 && available < totalRequired) {
        return false;
      }
    }
    
    return true;
  };

  return (
    <div className="space-y-6">
      <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="text-white">Military Arsenal</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {Object.entries(unitData).map(([unitType, data]) => {
              const Icon = data.icon;
              const currentCount = military?.[unitType] || 0;
              const unitCost = gameConfig?.unit_costs?.[unitType] || data.cost;
              const quantity = quantities[unitType] || 1;
              const totalCost = unitCost * quantity;
              const canAfford = canAffordUnit(unitType, quantity);
              const resourceRequirements = gameConfig?.unit_resource_requirements?.[unitType] || {};

              return (
                <div key={unitType} className="p-4 bg-slate-700/50 rounded-lg">
                  <div className="flex items-center gap-3 mb-3">
                    <Icon className={`w-6 h-6 ${data.color}`} />
                    <div>
                      <h4 className="text-white font-medium">{data.name}</h4>
                      <p className="text-slate-400 text-sm">{data.description}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between mb-3">
                    <span className="text-slate-300">Current:</span>
                    <Badge variant="outline" className="border-slate-500 text-slate-200">
                      {currentCount.toLocaleString()}
                    </Badge>
                  </div>

                  <div className="flex items-center gap-2 mb-3">
                    <Input
                      type="number"
                      min="1"
                      value={quantities[unitType] || 1}
                      onChange={(e) => setQuantities({
                        ...quantities, 
                        [unitType]: Math.max(1, parseInt(e.target.value) || 1)
                      })}
                      className="w-20 bg-slate-600 border-slate-500 text-white"
                    />
                    <span className="text-slate-400 text-sm">units</span>
                  </div>

                  <div className="flex items-center justify-between mb-3">
                    <span className="text-slate-400 text-sm">Total Cost:</span>
                    <div className="flex items-center gap-1">
                      <Coins className="w-4 h-4 text-amber-400" />
                      <span className={`font-medium ${nation.treasury >= totalCost ? 'text-green-400' : 'text-red-400'}`}>
                        ${totalCost.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {/* Resource Requirements */}
                  {Object.keys(resourceRequirements).length > 0 && (
                    <div className="mb-3 space-y-2">
                      <div className="text-xs text-slate-400">Resource Requirements:</div>
                      {Object.entries(resourceRequirements).map(([resource, required]) => {
                        if (required === 0) return null;
                        const totalRequired = required * quantity;
                        const available = resources?.[resource] || 0;
                        const ResourceIcon = resourceIcons[resource];
                        const hasEnough = available >= totalRequired;

                        return (
                          <div key={resource} className="flex items-center justify-between text-xs">
                            <div className="flex items-center gap-1">
                              {ResourceIcon && <ResourceIcon className="w-3 h-3 text-slate-400" />}
                              <span className="text-slate-400 capitalize">{resource}:</span>
                            </div>
                            <span className={hasEnough ? 'text-green-400' : 'text-red-400'}>
                              {totalRequired} ({available} available)
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <Button
                    onClick={() => handlePurchase(unitType)}
                    disabled={!canAfford || purchasing[unitType]}
                    className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-50"
                  >
                    {purchasing[unitType] ? "Purchasing..." : (
                      <>
                        <Plus className="w-4 h-4 mr-2" />
                        Purchase
                      </>
                    )}
                  </Button>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
