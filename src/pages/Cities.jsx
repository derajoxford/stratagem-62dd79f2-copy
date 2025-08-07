
import React, { useState, useEffect } from "react";
import { Nation } from "@/api/entities";
import { City } from "@/api/entities";
import { User } from "@/api/entities";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Building2, 
  Plus, 
  Users, 
  MapPin,
  TrendingUp,
  Factory,
  Smile,
  Loader2
} from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function CitiesPage() {
  const [nation, setNation] = useState(null);
  const [cities, setCities] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadCitiesData();
  }, []);

  const loadCitiesData = async () => {
    try {
      const user = await User.me();
      const nations = await Nation.filter({ created_by: user.email, active: true });
      
      if (nations.length > 0) {
        const userNation = nations[0];
        setNation(userNation);

        const cityData = await City.filter({ nation_id: userNation.id });
        setCities(cityData);
      }
    } catch (error) {
      console.error("Error loading cities data:", error);
      setError(error.message);
    }
    setIsLoading(false);
  };

  const handleCityClick = (cityId, cityName) => {
    // Store city ID in localStorage before navigation
    localStorage.setItem('selectedCityId', cityId);
    localStorage.setItem('selectedCityName', cityName);
    console.log(`Storing city ID ${cityId} in localStorage for ${cityName}`);
  };

  if (isLoading) {
    return (
      <div className="p-8 text-center">
        <Loader2 className="h-8 w-8 animate-spin text-amber-400 mx-auto mb-4" />
        <p className="text-white">Loading cities...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 text-center">
        <h1 className="text-2xl font-bold text-red-400 mb-4">Error Loading Cities</h1>
        <p className="text-slate-400 mb-4">{error}</p>
        <Button onClick={loadCitiesData} variant="outline">
          Try Again
        </Button>
      </div>
    );
  }

  if (!nation) {
    return (
      <div className="p-8">
        <div className="max-w-4xl mx-auto text-center">
          <Building2 className="w-16 h-16 text-amber-400 mx-auto mb-4" />
          <h1 className="text-3xl font-bold text-white mb-4">No Nation Found</h1>
          <p className="text-slate-400">Please create a nation first to manage cities.</p>
          <Link to={createPageUrl("Dashboard")}>
            <Button className="mt-4 bg-amber-600 hover:bg-amber-700">Go to Dashboard</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">
              City Management
            </h1>
            <p className="text-slate-400 text-lg">
              Develop and customize your {nation.name} cities
            </p>
          </div>
          <div className="flex gap-3">
            <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30">
              {cities.length} Cities
            </Badge>
          </div>
        </div>

        {cities.length === 0 ? (
          <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
            <CardContent className="py-12 text-center">
              <Building2 className="w-16 h-16 text-slate-400 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-white mb-2">No Cities Yet</h3>
              <p className="text-slate-400 mb-6">
                Your nation doesn't have any cities yet. Cities are created automatically when you buy them from the Dashboard.
              </p>
              <Link to={createPageUrl("Dashboard")}>
                <Button className="bg-amber-600 hover:bg-amber-700">
                  <Plus className="w-4 h-4 mr-2" />
                  Go to Dashboard
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {cities
              .filter(city => city && city.id) // Defensive filter for cities with no ID
              .map((city) => {
                return (
                  <Link 
                    key={city.id} 
                    to={createPageUrl("CityDetails")}
                    onClick={() => handleCityClick(city.id, city.name)}
                  >
                    <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm hover:border-amber-500/50 transition-colors duration-300 h-full">
                      <CardHeader>
                        <div className="flex justify-between items-start">
                          <CardTitle className="text-white text-xl">{city.name}</CardTitle>
                          <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/30">
                            <MapPin className="w-3 h-3 mr-1" />
                            {city.land_area || 0} Acres
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2 text-slate-400">
                            <Users className="w-4 h-4" />
                            <span>Population</span>
                          </div>
                          <span className="text-white font-medium">{(city.population || 0).toLocaleString()}</span>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2 text-slate-400">
                            <TrendingUp className="w-4 h-4" />
                            <span>Income</span>
                          </div>
                          <span className="text-green-400 font-medium">${(city.income_per_turn || 0).toLocaleString()}/turn</span>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2 text-slate-400">
                            <Smile className="w-4 h-4" />
                            <span>Happiness</span>
                          </div>
                          <span className="text-white font-medium">{city.happiness || 0}%</span>
                        </div>
                        <div className="text-xs text-slate-500 pt-3 mt-3 border-t border-slate-700">
                          Click to manage city
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                );
              })}
          </div>
        )}
      </div>
    </div>
  );
}
