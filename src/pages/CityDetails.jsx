
import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { City, Nation, User } from "@/api/entities";
import { createPageUrl } from "@/utils";
import { ArrowLeft, Building2, BarChart2 } from "lucide-react"; // BarChart2 added
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"; // Card components added

// CityStats component moved into this file as per outline
function CityStats({ city }) {
  if (!city) return null;

  // totalBuildings computation retained from outline
  const totalBuildings = Object.values(city.infrastructure || {}).reduce((sum, count) => sum + count, 0);

  return (
    <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <BarChart2 className="w-5 h-5 text-blue-400" />
          City Statistics
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex justify-between items-center text-sm">
          <span className="text-slate-400">Population</span>
          <span className="text-white font-medium">{city.population?.toLocaleString()}</span>
        </div>
        <div className="flex justify-between items-center text-sm">
          <span className="text-slate-400">Income</span>
          <span className="text-green-400 font-medium">
            ${(city.income_per_turn || 0).toLocaleString()}/turn
          </span>
        </div>
        <div className="flex justify-between items-center text-sm">
          <span className="text-slate-400">Total Buildings</span>
          <span className="text-white font-medium">{totalBuildings.toLocaleString()}</span>
        </div>
        {city.land_area && (
          <div className="flex justify-between items-center text-sm">
            <span className="text-slate-400">Land Area</span>
            <span className="text-white font-medium">{city.land_area.toLocaleString()} sq km</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// Original imports for other components, not removed as they are still external
import BuyInfrastructure from "../components/cities/BuyInfrastructure";
import BuyLand from "../components/cities/BuyLand";
import CityInfrastructure from "../components/cities/CityInfrastructure";

export default function CityDetailsPage() {
  const [city, setCity] = useState(null);
  const [nation, setNation] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const location = useLocation();

  const getCityId = () => {
    const params = new URLSearchParams(location.search);
    return params.get("id");
  };

  useEffect(() => {
    loadData();
  }, [location.search]);

  const loadData = async () => {
    setIsLoading(true);
    const cityId = getCityId();
    if (cityId) {
      try {
        const cityData = await City.get(cityId);
        setCity(cityData);

        const user = await User.me();
        const nations = await Nation.filter({ created_by: user.email });
        if (nations.length > 0) {
          setNation(nations[0]);
        }
      } catch (error) {
        console.error("Error loading city details:", error);
      }
    }
    setIsLoading(false);
  };

  if (isLoading) {
    return (
      <div className="p-8 text-center">
        <p className="text-white">Loading city details...</p>
      </div>
    );
  }

  if (!city || !nation) {
    return (
      <div className="p-8 text-center">
        <h1 className="text-2xl font-bold text-red-400">Error</h1>
        <p className="text-slate-400">Could not load city or nation data.</p>
        <Link to={createPageUrl("Cities")}>
          <Button variant="outline" className="mt-4">Back to Cities</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <Link to={createPageUrl("Cities")} className="flex items-center gap-2 text-sm text-slate-400 hover:text-amber-400 transition-colors mb-4">
            <ArrowLeft className="w-4 h-4" />
            Back to City Management
          </Link>
          <div className="flex items-center gap-4">
            <Building2 className="w-10 h-10 text-amber-400" />
            <div>
              <h1 className="text-3xl md:text-4xl font-bold text-white">{city.name}</h1>
              <p className="text-slate-400 text-lg">A city of {nation.name}</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 space-y-6">
            {/* CityStats component is now defined within this file */}
            <CityStats city={city} />
            <BuyInfrastructure city={city} nation={nation} onUpdate={loadData} />
            <BuyLand city={city} nation={nation} onUpdate={loadData} />
          </div>
          <div className="lg:col-span-2">
            <CityInfrastructure city={city} nation={nation} onUpdate={loadData} />
          </div>
        </div>
      </div>
    </div>
  );
}
