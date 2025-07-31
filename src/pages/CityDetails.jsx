
import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { City } from "@/api/entities";
import { Nation } from "@/api/entities";
import { GameConfig } from "@/api/entities";
import { createPageUrl } from "@/utils";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

import ManageInfrastructure from "../components/cities/ManageInfrastructure";
import ManageLand from "../components/cities/ManageLand";
import CityInfrastructure from "../components/cities/CityInfrastructure";
import CityStats from "../components/cities/CityStats";

export default function CityDetailsPage() {
  const [city, setCity] = useState(null);
  const [nation, setNation] = useState(null);
  const [gameConfig, setGameConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const location = useLocation();

  const cityId = new URLSearchParams(location.search).get("id");

  const loadCityData = async () => {
    setLoading(true);
    setError(null);
    
    if (!cityId) {
      setError("No city ID found in URL.");
      setLoading(false);
      return;
    }
    
    try {
      const cityData = await City.get(cityId);
      if (!cityData) {
        setError("City not found.");
        setLoading(false);
        return;
      }
      setCity(cityData);

      const [nationData, gameConfigList] = await Promise.all([
        Nation.get(cityData.nation_id),
        GameConfig.list()
      ]);
      
      if (!nationData) {
        setError("Nation data not found.");
        setLoading(false);
        return;
      }
      
      setNation(nationData);
      setGameConfig(gameConfigList && gameConfigList.length > 0 ? gameConfigList[0] : null);

    } catch (error) {
      console.error("Failed to load city details:", error);
      setError(`Failed to load city details: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (cityId) {
      loadCityData();
    }
  }, [cityId]);

  if (loading) {
    return (
      <div className="p-8 text-center flex flex-col items-center justify-center min-h-[calc(100vh-100px)]">
        <Loader2 className="h-8 w-8 animate-spin text-amber-400 mb-4" />
        <p className="text-white text-lg">Loading city details...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 text-center">
        <h1 className="text-2xl font-bold text-red-400 mb-4">Error</h1>
        <p className="text-slate-400 mb-4">{error}</p>
        <Link to={createPageUrl("Cities")}>
          <Button variant="outline" className="border-slate-600 hover:bg-slate-700">
            Back to Cities
          </Button>
        </Link>
      </div>
    );
  }

  if (!city || !nation) {
    return (
      <div className="p-8 text-center">
        <h1 className="text-2xl font-bold text-red-400">Error</h1>
        <p className="text-slate-400">Could not load city or nation data. Please try again.</p>
        <Link to={createPageUrl("Cities")}>
          <Button variant="outline" className="mt-4 border-slate-600 hover:bg-slate-700">Back to Cities</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <Link to={createPageUrl("Cities")}>
              <Button variant="outline" className="border-slate-600 hover:bg-slate-700">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Cities
              </Button>
            </Link>
            <div>
              <h1 className="text-3xl md:text-4xl font-bold text-white">{city.name}</h1>
              <p className="text-slate-400 text-lg">A burgeoning metropolis in {nation.name}</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1 space-y-8">
            <CityStats city={city} />
            <ManageInfrastructure city={city} nation={nation} gameConfig={gameConfig} onUpdate={loadCityData} />
            <ManageLand city={city} nation={nation} onUpdate={loadCityData} />
          </div>
          <div className="lg:col-span-2 space-y-8">
            <CityInfrastructure 
              city={city} 
              nation={nation}
              gameConfig={gameConfig}
              onUpdate={loadCityData}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
