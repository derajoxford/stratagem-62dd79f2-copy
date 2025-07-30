import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { 
  Users, 
  Crown, 
  Shield, 
  Search, 
  Calendar,
  DollarSign,
  UserPlus
} from "lucide-react";
import { format } from "date-fns";
import { Nation } from "@/api/entities";

export default function AllianceDirectory({ alliances, nation, myAlliance, onUpdate }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [allianceNations, setAllianceNations] = useState({});
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    loadAllianceMembers();
  }, [alliances]);

  const loadAllianceMembers = async () => {
    setIsLoading(true);
    const nationData = {};
    
    try {
      const allNations = await Nation.list();
      allNations.forEach(n => {
        nationData[n.id] = n;
      });
      setAllianceNations(nationData);
    } catch (error) {
      console.error("Error loading alliance members:", error);
    }
    setIsLoading(false);
  };

  const filteredAlliances = alliances.filter(alliance =>
    alliance.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    alliance.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getAllianceFounder = (alliance) => {
    return allianceNations[alliance.founder_nation_id];
  };

  const getAllianceMembers = (alliance) => {
    return alliance.member_nations.map(nationId => allianceNations[nationId]).filter(Boolean);
  };

  if (isLoading && alliances.length > 0) {
    return (
      <div className="space-y-6">
        {Array(3).fill(0).map((_, i) => (
          <div key={i} className="bg-slate-700 rounded-lg h-48 animate-pulse"></div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Search Bar */}
      <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
            <Input
              placeholder="Search alliances by name or description..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-slate-700 border-slate-600 text-white"
            />
          </div>
        </CardContent>
      </Card>

      {/* Alliance List */}
      {filteredAlliances.length === 0 ? (
        <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
          <CardContent className="text-center py-12">
            <Users className="w-16 h-16 text-slate-500 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-white mb-2">
              {searchTerm ? "No Alliances Found" : "No Alliances Formed"}
            </h3>
            <p className="text-slate-400 mb-6">
              {searchTerm 
                ? "Try adjusting your search terms" 
                : "Be the first to create an alliance and unite nations under a common cause."
              }
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6">
          {filteredAlliances.map((alliance) => {
            const founder = getAllianceFounder(alliance);
            const members = getAllianceMembers(alliance);
            const totalMembers = members.length + 1; // +1 for founder
            const isMyAlliance = myAlliance && myAlliance.id === alliance.id;

            return (
              <Card key={alliance.id} className={`bg-slate-800/80 border-slate-700 backdrop-blur-sm hover:border-purple-500/50 transition-colors ${isMyAlliance ? 'ring-2 ring-purple-500/50' : ''}`}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-white text-xl flex items-center gap-2">
                        {alliance.name}
                        {isMyAlliance && (
                          <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/30">
                            Your Alliance
                          </Badge>
                        )}
                      </CardTitle>
                      <p className="text-slate-400 mt-2">{alliance.description}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30">
                        <Users className="w-3 h-3 mr-1" />
                        {totalMembers} {totalMembers === 1 ? 'Member' : 'Members'}
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                
                <CardContent className="space-y-4">
                  {/* Alliance Stats */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="flex items-center gap-2 text-sm">
                      <Shield className="w-4 h-4 text-red-400" />
                      <span className="text-slate-400">Military Power:</span>
                      <span className="text-white font-medium">{alliance.total_military_strength.toLocaleString()}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <DollarSign className="w-4 h-4 text-green-400" />
                      <span className="text-slate-400">Treasury:</span>
                      <span className="text-white font-medium">${alliance.treasury.toLocaleString()}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Calendar className="w-4 h-4 text-amber-400" />
                      <span className="text-slate-400">Founded:</span>
                      <span className="text-white font-medium">{format(new Date(alliance.created_date), "MMM yyyy")}</span>
                    </div>
                  </div>

                  {/* Leadership & Members */}
                  <div className="space-y-3">
                    <div>
                      <h4 className="text-slate-300 font-medium mb-2 flex items-center gap-2">
                        <Crown className="w-4 h-4 text-amber-400" />
                        Leadership
                      </h4>
                      <div className="text-sm text-slate-400">
                        Founded by: <span className="text-white font-medium">{founder?.name || 'Unknown Nation'}</span>
                      </div>
                    </div>

                    {members.length > 0 && (
                      <div>
                        <h4 className="text-slate-300 font-medium mb-2 flex items-center gap-2">
                          <Users className="w-4 h-4 text-blue-400" />
                          Member Nations
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {members.slice(0, 5).map((member) => (
                            <Badge key={member.id} variant="outline" className="border-slate-600 text-slate-300">
                              {member.name}
                            </Badge>
                          ))}
                          {members.length > 5 && (
                            <Badge variant="outline" className="border-slate-600 text-slate-400">
                              +{members.length - 5} more
                            </Badge>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex justify-end pt-4 border-t border-slate-700">
                    {!myAlliance && (
                      <Button className="bg-purple-600 hover:bg-purple-700">
                        <UserPlus className="w-4 h-4 mr-2" />
                        Request to Join
                      </Button>
                    )}
                    {isMyAlliance && (
                      <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
                        Member of this alliance
                      </Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}