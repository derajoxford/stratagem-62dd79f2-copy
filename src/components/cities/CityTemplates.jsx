
import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  Copy,
  Building2,
  Factory,
  Zap,
  AlertTriangle
} from "lucide-react";
import { City, Nation, GameConfig } from "@/api/entities";

export default function CityTemplates({ cities, nation, onUpdate }) {
  const [sourceCity, setSourceCity] = useState("");
  const [targetCities, setTargetCities] = useState([]);
  const [gameConfig, setGameConfig] = useState(null);
  const [isApplying, setIsApplying] = useState(false);

  React.useEffect(() => {
    loadGameConfig();
  }, []);

  const loadGameConfig = async () => {
    try {
      const [config] = await GameConfig.list();
      setGameConfig(config);
    } catch (error) {
      console.error("Error loading game config:", error);
    }
  };

  const getAvailableSlots = (city) => {
    const totalBuildings = Object.values(city.infrastructure || {}).reduce((sum, count) => sum + count, 0);
    const availableSlots = Math.floor(city.infrastructure_slots / 50);
    return Math.max(0, availableSlots - totalBuildings);
  };

  const calculateTemplateCost = () => {
    if (!sourceCity || !gameConfig?.city_improvement_costs) return 0;

    const source = cities.find(c => c.id === sourceCity);
    if (!source) return 0;

    let totalCost = 0;
    Object.entries(source.infrastructure || {}).forEach(([buildingType, count]) => {
      const cost = gameConfig.city_improvement_costs[buildingType] || 0;
      totalCost += cost * count;
    });

    return totalCost * targetCities.length;
  };

  const getBuildingsNeeded = (targetCity, sourceInfra) => {
    const needed = {};
    Object.entries(sourceInfra || {}).forEach(([buildingType, sourceCount]) => {
      const currentCount = targetCity.infrastructure?.[buildingType] || 0;
      const needCount = Math.max(0, sourceCount - currentCount);
      if (needCount > 0) {
        needed[buildingType] = needCount;
      }
    });
    return needed;
  };

  const canApplyTemplate = (targetCity, sourceInfra) => {
    const buildingsNeeded = getBuildingsNeeded(targetCity, sourceInfra);
    const totalBuildingsNeeded = Object.values(buildingsNeeded).reduce((sum, count) => sum + count, 0);
    const availableSlots = getAvailableSlots(targetCity);
    return totalBuildingsNeeded <= availableSlots;
  };

  const handleCityToggle = (cityId) => {
    setTargetCities(prev =>
      prev.includes(cityId)
        ? prev.filter(id => id !== cityId)
        : [...prev, cityId]
    );
  };

  const handleApplyTemplate = async () => {
    if (!sourceCity || targetCities.length === 0) return;

    const source = cities.find(c => c.id === sourceCity);
    if (!source) return;

    const totalCost = calculateTemplateCost();
    if (nation.treasury < totalCost) return;

    setIsApplying(true);
    try {
      const updatePromises = [];

      for (const cityId of targetCities) {
        const targetCity = cities.find(c => c.id === cityId);
        if (!targetCity) continue;

        const buildingsNeeded = getBuildingsNeeded(targetCity, source.infrastructure);
        if (Object.keys(buildingsNeeded).length === 0) continue;

        // Calculate new infrastructure
        const newInfrastructure = { ...targetCity.infrastructure };
        Object.entries(buildingsNeeded).forEach(([buildingType, count]) => {
          newInfrastructure[buildingType] = (targetCity.infrastructure?.[buildingType] || 0) + count;
        });

        // Calculate effects
        let incomeChange = 0;
        let happinessChange = 0;
        let pollutionChange = 0;
        let powerCapacityChange = 0;

        Object.entries(buildingsNeeded).forEach(([buildingType, count]) => {
          const effects = gameConfig?.city_improvement_effects?.[buildingType] || {};
          incomeChange += (effects.income || 0) * count;
          happinessChange += (effects.happiness || 0) * count;

          const powerPlantSettings = gameConfig.power_plant_settings;
          if (buildingType === 'coal_power_plants' && powerPlantSettings?.coal_power_plants) {
              pollutionChange += (powerPlantSettings.coal_power_plants.pollution_per_plant || 0) * count;
              powerCapacityChange += (powerPlantSettings.coal_power_plants.power_output || 0) * count;
          } else if (buildingType === 'nuclear_power_plants' && powerPlantSettings?.nuclear_power_plants) {
              pollutionChange += (powerPlantSettings.nuclear_power_plants.pollution_per_plant || 0) * count;
              powerCapacityChange += (powerPlantSettings.nuclear_power_plants.power_output || 0) * count;
          } else {
              pollutionChange += (effects.pollution || 0) * count;
          }
        });

        const cityUpdatePayload = {
          infrastructure: newInfrastructure,
          income_per_turn: (targetCity.income_per_turn || 0) + incomeChange,
          happiness: Math.max(0, Math.min(100, (targetCity.happiness || 75) + happinessChange)),
          pollution_level: Math.max(0, Math.min(100, (targetCity.pollution_level || 0) + pollutionChange)),
          power_capacity: (targetCity.power_capacity || 0) + powerCapacityChange,
        };

        updatePromises.push(City.update(cityId, cityUpdatePayload));
      }

      // Update nation treasury
      updatePromises.push(
        Nation.update(nation.id, {
          treasury: nation.treasury - totalCost
        })
      );

      await Promise.all(updatePromises);

      setSourceCity("");
      setTargetCities([]);
      onUpdate();
    } catch (error) {
      console.error("Error applying city template:", error);
    }
    setIsApplying(false);
  };

  const source = cities.find(c => c.id === sourceCity);
  const totalCost = calculateTemplateCost();
  const canAfford = nation.treasury >= totalCost;

  return (
    <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Copy className="w-6 h-6 text-purple-400" />
          City Templates
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-slate-300 text-sm font-medium">Template Source</label>
              <Select value={sourceCity} onValueChange={setSourceCity}>
                <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                  <SelectValue placeholder="Choose a city to copy from..." />
                </SelectTrigger>
                <SelectContent className="bg-slate-700 border-slate-600">
                  {cities.map((city) => {
                    const totalBuildings = Object.values(city.infrastructure || {}).reduce((sum, count) => sum + count, 0);
                    return (
                      <SelectItem key={city.id} value={city.id} className="text-white">
                        {city.name} ({totalBuildings} buildings)
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>

            {source && (
              <div className="p-4 bg-slate-700/50 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Building2 className="w-5 h-5 text-purple-400" />
                  <span className="text-white font-medium">{source.name} Template</span>
                </div>
                <div className="space-y-1 text-sm">
                  {Object.entries(source.infrastructure || {}).map(([buildingType, count]) => {
                    if (count === 0) return null;
                    return (
                      <div key={buildingType} className="flex justify-between">
                        <span className="text-slate-400 capitalize">{buildingType.replace(/_/g, ' ')}</span>
                        <span className="text-white">{count}</span>
                      </div>
                    );
                  })}
                </div>
                <div className="flex justify-between font-medium border-t border-slate-600 pt-2 mt-2">
                  <span className="text-slate-300">Cost per city:</span>
                  <span className="text-amber-400">
                    ${gameConfig ? (calculateTemplateCost() / Math.max(1, targetCities.length)).toLocaleString() : '0'}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <label className="text-slate-300 text-sm font-medium">Target Cities</label>
              <span className="text-xs text-slate-400">{targetCities.length} selected</span>
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto">
              {cities.filter(city => city.id !== sourceCity).map((city) => {
                const isSelected = targetCities.includes(city.id);
                const availableSlots = getAvailableSlots(city);
                const canApply = source ? canApplyTemplate(city, source.infrastructure) : true;
                const buildingsNeeded = source ? getBuildingsNeeded(city, source.infrastructure) : {};
                const buildingsNeededCount = Object.values(buildingsNeeded).reduce((sum, count) => sum + count, 0);

                return (
                  <div
                    key={city.id}
                    className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                      isSelected
                        ? 'border-purple-500 bg-purple-500/10'
                        : canApply
                          ? 'border-slate-600 bg-slate-700/50 hover:border-slate-500'
                          : 'border-red-600/50 bg-red-900/20'
                    }`}
                    onClick={() => canApply && handleCityToggle(city.id)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          disabled={!canApply}
                          onChange={() => canApply && handleCityToggle(city.id)}
                          className="rounded"
                        />
                        <div>
                          <div className="text-white font-medium">{city.name}</div>
                          <div className="text-xs text-slate-400">
                            {availableSlots} slots available
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        {buildingsNeededCount > 0 ? (
                          <div className="text-xs">
                            <div className={canApply ? "text-green-400" : "text-red-400"}>
                              +{buildingsNeededCount} buildings
                            </div>
                            {!canApply && (
                              <div className="text-red-400 text-xs">
                                Need {buildingsNeededCount - availableSlots} more slots
                              </div>
                            )}
                          </div>
                        ) : (
                          <Badge className="bg-green-500/20 text-green-400 text-xs">
                            Already built
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex justify-between items-center pt-4 border-t border-slate-700">
          <div className="text-sm">
            <span className="text-slate-400">Total Cost: </span>
            <span className={`font-medium ${canAfford ? 'text-green-400' : 'text-red-400'}`}>
              ${totalCost.toLocaleString()}
            </span>
          </div>
          <Button
            onClick={handleApplyTemplate}
            disabled={isApplying || !canAfford || !sourceCity || targetCities.length === 0}
            className="bg-purple-600 hover:bg-purple-700 disabled:opacity-50"
          >
            {isApplying ? "Applying..." : (
              <>
                <Copy className="w-4 h-4 mr-2" />
                Apply Template to {targetCities.length} Cities
              </>
            )}
          </Button>
        </div>

        {!canAfford && totalCost > 0 && (
          <div className="flex items-center gap-2 p-3 bg-red-500/20 border border-red-500/30 rounded-lg">
            <AlertTriangle className="w-4 h-4 text-red-400" />
            <span className="text-red-400 text-sm">Insufficient funds</span>
          </div>
        )}

        <div className="p-3 bg-blue-500/20 border border-blue-500/30 rounded-lg mt-4">
          <p className="text-blue-400 text-sm">
            <strong>City Templates:</strong> Copy the infrastructure layout from one city to others.
            Only missing buildings will be constructed - existing buildings won't be duplicated.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
