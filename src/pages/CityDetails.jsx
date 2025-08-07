
import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { City, Nation, GameConfig, Resource } from "@/api/entities";
import { createPageUrl } from "@/utils";
import { ArrowLeft, Loader2, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

import ManageInfrastructure from "../components/cities/ManageInfrastructure";
import ManageLand from "../components/cities/ManageLand";
import CityInfrastructure from "../components/cities/CityInfrastructure";
import CityStats from "../components/cities/CityStats";

export default function CityDetailsPage() {
  const [city, setCity] = useState(null);
  const [nation, setNation] = useState(null);
  const [myResources, setMyResources] = useState(null);
  const [gameConfig, setGameConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadCityData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Get city ID from localStorage
      const cityId = localStorage.getItem('selectedCityId');
      const cityName = localStorage.getItem('selectedCityName');

      console.log("Retrieved from localStorage:", { cityId, cityName });

      if (!cityId) {
        throw new Error(`No City ID found. Please select a city from the Cities page.`);
      }

      // --- Sequential Data Loading to prevent network errors ---

      // 1. Fetch City Data
      console.log("Fetching city data with ID:", cityId);
      const cityData = await City.get(cityId);
      if (!cityData) {
        throw new Error("City with the provided ID not found.");
      }
      setCity(cityData);
      console.log("City data loaded:", cityData);

      // 2. Fetch Game Config
      console.log("Fetching game configuration...");
      const gameConfigList = await GameConfig.list();
      setGameConfig(gameConfigList?.[0] || null);
      console.log("Game config loaded:", gameConfigList?.[0]);
      
      // 3. Fetch Nation Data
      console.log("Fetching nation data for nation_id:", cityData.nation_id);
      const nationData = await Nation.get(cityData.nation_id);
      if (!nationData) {
        throw new Error("Could not find the nation associated with this city.");
      }
      setNation(nationData);
      console.log("Nation data loaded:", nationData);

      // 4. Fetch Resource Data
      console.log("Fetching resource data for nation_id:", cityData.nation_id);
      const resourceList = await Resource.filter({ nation_id: cityData.nation_id });
      setMyResources(resourceList?.[0] || null);
      console.log("Resource data loaded:", resourceList?.[0]);

    } catch (err) {
      console.error("Failed to load city details:", err);
      const errorMessage = err.message || "An unexpected network error occurred.";
      setError(`Failed to load city details. ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCityData();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-100px)] p-8">
        <Loader2 className="h-10 w-10 animate-spin text-amber-400 mb-4" />
        <p className="text-white text-lg">Loading city details...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-100px)] p-8">
         <AlertTriangle className="h-12 w-12 text-red-500 mb-4" />
        <h1 className="text-2xl font-bold text-red-400 mb-2">An Error Occurred</h1>
        <p className="text-slate-400 text-center max-w-md mb-6">{error}</p>
        <div className="flex gap-4">
          <Button onClick={loadCityData} variant="outline" className="border-slate-600 hover:bg-slate-700">
            Try Again
          </Button>
          <Link to={createPageUrl("Cities")}>
            <Button variant="outline" className="border-slate-600 hover:bg-slate-700">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Return to Cities
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  if (!city || !nation || !myResources) {
    return (
       <div className="flex flex-col items-center justify-center min-h-[calc(100vh-100px)] p-8">
         <AlertTriangle className="h-12 w-12 text-amber-500 mb-4" />
        <h1 className="text-2xl font-bold text-amber-400 mb-2">Data Missing</h1>
        <p className="text-slate-400 text-center max-w-md mb-6">Could not load complete city, nation, or resource data. Please try again.</p>
        <div className="flex gap-4">
          <Button onClick={loadCityData} variant="outline" className="border-slate-600 hover:bg-slate-700">
            Retry Loading
          </Button>
          <Link to={createPageUrl("Cities")}>
            <Button variant="outline" className="border-slate-600 hover:bg-slate-700">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Cities
            </Button>
          </Link>
        </div>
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
            <ManageInfrastructure 
              city={city} 
              nation={nation} 
              gameConfig={gameConfig} 
              onUpdate={loadCityData} 
            />
            <ManageLand 
              city={city} 
              nation={nation} 
              gameConfig={gameConfig} 
              onUpdate={loadCityData} 
            />
          </div>
          <div className="lg:col-span-2 space-y-8">
            <CityInfrastructure 
              city={city} 
              nation={nation}
              myResources={myResources}
              gameConfig={gameConfig}
              onUpdate={loadCityData}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
