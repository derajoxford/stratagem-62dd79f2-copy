
import React, { useState, useEffect } from "react";
import { Nation, City, User } from "@/api/entities";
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
  Smile
} from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

import CityCard from "../components/cities/CityCard";
import CreateCityModal from "../components/cities/CreateCityModal";
import CityTemplates from "../components/cities/CityTemplates";

export default function CitiesPage() {
  const [nation, setNation] = useState(null);
  const [cities, setCities] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    loadCitiesData();
  }, []);

  const loadCitiesData = async () => {
    try {
      const user = await User.me();
      const nations = await Nation.filter({ created_by: user.email });
      
      if (nations.length > 0) {
        const userNation = nations[0];
        setNation(userNation);

        const cityData = await City.filter({ nation_id: userNation.id });
        setCities(cityData);
      }
    } catch (error) {
      console.error("Error loading cities data:", error);
    }
    setIsLoading(false);
  };

  const handleCityCreated = () => {
    setShowCreateModal(false);
    loadCitiesData();
  };

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-slate-700 rounded w-64"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array(3).fill(0).map((_, i) => (
                <div key={i} className="h-64 bg-slate-700 rounded"></div>
              ))}
            </div>
          </div>
        </div>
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
        </div>
      </div>
    );
  }

  const totalPopulation = cities.reduce((sum, city) => sum + (city.population || 0), 0);
  const avgHappiness = cities.length > 0 ? cities.reduce((sum, city) => sum + (city.happiness || 0), 0) / cities.length : 0;
  const totalIncome = cities.reduce((sum, city) => sum + (city.income_per_turn || 0), 0);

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
            <Button 
              onClick={() => setShowCreateModal(true)}
              className="bg-amber-600 hover:bg-amber-700"
            >
              <Plus className="w-4 h-4 mr-2" />
              Found New City
            </Button>
          </div>
        </div>

        {/* Overview Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-slate-300 text-sm font-medium">Total Population</CardTitle>
                <Users className="w-5 h-5 text-blue-400" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">
                {totalPopulation.toLocaleString()}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-slate-300 text-sm font-medium">Average Happiness</CardTitle>
                <Smile className="w-5 h-5 text-green-400" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">
                {avgHappiness.toFixed(1)}%
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-slate-300 text-sm font-medium">City Income</CardTitle>
                <TrendingUp className="w-5 h-5 text-amber-400" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">
                ${totalIncome.toLocaleString()}/turn
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-slate-300 text-sm font-medium">Development</CardTitle>
                <Factory className="w-5 h-5 text-purple-400" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">
                {cities.filter(city => city.specialization !== 'none').length}/{cities.length}
              </div>
              <div className="text-xs text-slate-400 mt-1">Specialized</div>
            </CardContent>
          </Card>
        </div>

        {/* City Templates Section */}
        {cities.length > 1 && (
          <div className="mb-8">
            <CityTemplates 
              cities={cities}
              nation={nation}
              onUpdate={loadCitiesData}
            />
          </div>
        )}

        {/* Cities Grid */}
        {cities.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {cities.map((city) => (
              <CityCard 
                key={city.id} 
                city={city} 
                nation={nation}
                onUpdate={loadCitiesData}
              />
            ))}
          </div>
        ) : (
          <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
            <CardContent className="text-center py-12">
              <MapPin className="w-16 h-16 text-slate-500 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">No Cities Founded</h3>
              <p className="text-slate-400 mb-6">
                Start building your empire by founding your first city.
              </p>
              <Button 
                onClick={() => setShowCreateModal(true)}
                className="bg-amber-600 hover:bg-amber-700"
              >
                <Plus className="w-4 h-4 mr-2" />
                Found Your First City
              </Button>
            </CardContent>
          </Card>
        )}

        <CreateCityModal 
          open={showCreateModal}
          onOpenChange={setShowCreateModal}
          nation={nation}
          onCityCreated={handleCityCreated}
        />
      </div>
    </div>
  );
}
