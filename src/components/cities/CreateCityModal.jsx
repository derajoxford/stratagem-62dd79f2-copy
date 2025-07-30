
import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { City, Nation } from "@/api/entities";
import { Building2 } from "lucide-react";

const citySpecializations = [
  { value: "none", label: "No Specialization" },
  { value: "industrial", label: "Industrial" },
  { value: "commercial", label: "Commercial" },
  { value: "mining", label: "Mining" },
  { value: "agricultural", label: "Agricultural" },
  { value: "military", label: "Military" }
];

export default function CreateCityModal({ open, onOpenChange, nation, onCityCreated }) {
  const [cityData, setCityData] = useState({
    name: "",
    specialization: "none"
  });
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState(null);

  const handleCreateCity = async (e) => {
    e.preventDefault();
    if (!cityData.name.trim()) {
      setError("City name is required");
      return;
    }

    setIsCreating(true);
    setError(null); // Corresponds to setFeedback(null) from outline
    
    try {
      // Create new city
      const newCity = await City.create({
        nation_id: nation.id,
        name: cityData.name.trim(), // Corresponds to cityName from outline
        population: 50000, // Default for new city
        land_area: 100, // Default for new city
        infrastructure_slots: 100, // Starts with 100 infra points (2 building slots)
        power_capacity: 0,
        pollution_level: 0,
        happiness: 70 + Math.floor(Math.random() * 20),
        specialization: cityData.specialization,
        infrastructure: {
          banks: 0,
          factories: 0,
          shopping_malls: 0,
          corporate_offices: 0,
          logistics_hubs: 0,
          hospitals: 1,
          schools: 1,
          coal_power_plants: 0,
          nuclear_power_plants: 0,
          uranium_mines: 0,
          coal_mines: 0,
          steel_mills: 0,
          aluminum_smelters: 0,
          bauxite_mines: 0,
          oil_wells: 0,
          farms: 0,
          copper_mines: 0,
          gold_mines: 0,
          diamond_mines: 0,
          military_bases: 0,
          ground_armaments: 0,
          airports: 0,
          seaports: 0,
          forestry: 0,
          recycling_center: 0,
          stormwater_management: 0,
          public_transit: 0,
          ev_incentives: 0
        },
        income_per_turn: 5000,
        daily_production: {
          oil: 0,
          iron: 0,
          steel: 0,
          aluminum: 0,
          coal: 0,
          uranium: 0,
          food: 0,
          gold: 0,
          bauxite: 0,
          copper: 0,
          diamonds: 0,
          wood: 0
        }
      });

      // Deduct cost from treasury (comment from outline, no code provided for this)
      await Nation.update(nation.id, {
        cities: nation.cities + 1,
        population: nation.population + newCity.population,
        territory: nation.territory + newCity.land_area
      });

      setCityData({ name: "", specialization: "none" });
      onCityCreated();
    } catch (error) {
      console.error("Error creating city:", error);
      setError("Failed to create city. Please try again.");
    }
    setIsCreating(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-slate-800 border-slate-700">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <Building2 className="w-5 h-5 text-amber-400" />
            Found New City
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleCreateCity} className="space-y-6">
          {error && (
            <div className="p-3 bg-red-500/20 border border-red-500/30 rounded-lg text-red-400 text-sm">
              {error}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="cityName" className="text-slate-300">City Name</Label>
            <Input
              id="cityName"
              value={cityData.name}
              onChange={(e) => setCityData({...cityData, name: e.target.value})}
              placeholder="Enter city name"
              className="bg-slate-700 border-slate-600 text-white"
              required
            />
          </div>

          <div className="space-y-2">
            <Label className="text-slate-300">City Specialization</Label>
            <Select
              value={cityData.specialization}
              onValueChange={(value) => setCityData({...cityData, specialization: value})}
            >
              <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-slate-700 border-slate-600">
                {citySpecializations.map((spec) => (
                  <SelectItem key={spec.value} value={spec.value} className="text-white">
                    {spec.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="bg-slate-700/50 p-4 rounded-lg">
            <h4 className="text-amber-400 font-medium mb-2">New City Benefits</h4>
            <div className="grid grid-cols-2 gap-2 text-sm text-slate-300">
              <div>• Fixed Population: 50,000</div>
              <div>• Starting Infrastructure Slots: 100</div>
              <div>• Fixed Land Area: 100 acres</div>
              <div>• Base Income: $5,000/turn</div>
              <div>• Happiness: 70-90%</div>
              <div>• Clean Environment</div>
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="border-slate-600 text-slate-300"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isCreating || !cityData.name.trim()}
              className="bg-amber-500 hover:bg-amber-600 text-slate-900"
            >
              {isCreating ? "Creating..." : "Found City"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
