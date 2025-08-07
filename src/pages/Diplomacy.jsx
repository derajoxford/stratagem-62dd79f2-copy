import React, { useState, useEffect } from "react";
import { 
  Alliance, 
  Nation, 
  User 
} from "@/api/entities";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { 
  Users, 
  Crown, 
  Shield, 
  Globe,
  UserPlus,
  Star,
  UserCog,
  Handshake,
  Mail
} from "lucide-react";

import AllianceDirectory from "../components/diplomacy/AllianceDirectory";
import CreateAlliance from "../components/diplomacy/CreateAlliance";
import MyAlliance from "../components/diplomacy/MyAlliance";
import AllianceInvitations from "../components/diplomacy/AllianceInvitations";
import RoleManagement from "../components/diplomacy/RoleManagement";
import TreatyManagement from "../components/diplomacy/TreatyManagement";
import AllianceMembers from "../components/diplomacy/AllianceMembers";

export default function DiplomacyPage() {
  const [nation, setNation] = useState(null);
  const [alliances, setAlliances] = useState([]);
  const [myAlliance, setMyAlliance] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadDiplomacyData();
  }, []);

  const loadDiplomacyData = async () => {
    try {
      const user = await User.me();
      const nations = await Nation.filter({ created_by: user.email });
      
      if (nations.length > 0) {
        const userNation = nations[0];
        setNation(userNation);

        const [allianceData] = await Promise.all([
          Alliance.list("-created_date")
        ]);
        
        setAlliances(allianceData);
        
        const userAlliance = allianceData.find(alliance => 
          alliance.founder_nation_id === userNation.id || 
          alliance.member_nations.includes(userNation.id)
        );
        setMyAlliance(userAlliance || null);
      }
    } catch (error) {
      console.error("Error loading diplomacy data:", error);
    }
    setIsLoading(false);
  };

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-slate-700 rounded w-64"></div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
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
          <Users className="w-16 h-16 text-purple-400 mx-auto mb-4" />
          <h1 className="text-3xl font-bold text-white mb-4">No Nation Found</h1>
          <p className="text-slate-400">Please create a nation first to access diplomatic features.</p>
        </div>
      </div>
    );
  }

  const activeAlliances = alliances.filter(a => a.active);

  return (
    <div className="p-6 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">
              Diplomacy Center
            </h1>
            <p className="text-slate-400 text-lg">
              Forge alliances, manage international relations, and build diplomatic power
            </p>
          </div>
          <div className="flex gap-3">
            <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/30">
              <Globe className="w-4 h-4 mr-1" />
              {activeAlliances.length} Active Alliances
            </Badge>
            {myAlliance && (
              <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30">
                <Crown className="w-4 h-4 mr-1" />
                Alliance Member
              </Badge>
            )}
          </div>
        </div>

        {/* Diplomacy Overview Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-slate-300 text-sm font-medium">Total Alliances</CardTitle>
                <Users className="w-5 h-5 text-blue-400" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">
                {activeAlliances.length}
              </div>
              <div className="text-xs text-slate-400 mt-1">
                Active diplomatic groups
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-slate-300 text-sm font-medium">My Status</CardTitle>
                <Crown className="w-5 h-5 text-amber-400" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">
                {myAlliance ? (
                  myAlliance.founder_nation_id === nation.id ? "Leader" : "Member"
                ) : "Independent"}
              </div>
              <div className="text-xs text-slate-400 mt-1">
                Current diplomatic position
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-slate-300 text-sm font-medium">Alliance Power</CardTitle>
                <Shield className="w-5 h-5 text-red-400" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">
                {myAlliance ? myAlliance.total_military_strength.toLocaleString() : "0"}
              </div>
              <div className="text-xs text-slate-400 mt-1">
                Combined military strength
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-slate-300 text-sm font-medium">Largest Alliance</CardTitle>
                <Star className="w-5 h-5 text-purple-400" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">
                {activeAlliances.length > 0 ? Math.max(...activeAlliances.map(a => a.member_nations.length + 1)) : "0"}
              </div>
              <div className="text-xs text-slate-400 mt-1">
                Most members
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Diplomacy Tabs */}
        <Tabs defaultValue={myAlliance ? "overview" : "directory"} className="w-full">
          <TabsList className={`grid w-full ${myAlliance ? 'grid-cols-6' : 'grid-cols-2'} bg-slate-800/50`}>
            <TabsTrigger value="directory" className="data-[state=active]:bg-slate-700">
              Alliance Directory
            </TabsTrigger>
            
            {!myAlliance && (
              <TabsTrigger value="create" className="data-[state=active]:bg-slate-700">
                Create Alliance
              </TabsTrigger>
            )}
            
            {myAlliance && (
              <>
                <TabsTrigger value="overview" className="data-[state=active]:bg-slate-700">
                  My Alliance
                </TabsTrigger>
                <TabsTrigger value="members" className="data-[state=active]:bg-slate-700">
                  <Users className="w-4 h-4 mr-1" />
                  Members
                </TabsTrigger>
                <TabsTrigger value="roles" className="data-[state=active]:bg-slate-700">
                  <UserCog className="w-4 h-4 mr-1" />
                  Roles
                </TabsTrigger>
                <TabsTrigger value="invitations" className="data-[state=active]:bg-slate-700">
                  <Mail className="w-4 h-4 mr-1" />
                  Invitations
                </TabsTrigger>
                <TabsTrigger value="treaties" className="data-[state=active]:bg-slate-700">
                  <Handshake className="w-4 h-4 mr-1" />
                  Treaties
                </TabsTrigger>
              </>
            )}
          </TabsList>
          
          <TabsContent value="directory" className="mt-6">
            <AllianceDirectory 
              alliances={activeAlliances} 
              nation={nation}
              myAlliance={myAlliance}
              onUpdate={loadDiplomacyData}
            />
          </TabsContent>
          
          {!myAlliance && (
            <TabsContent value="create" className="mt-6">
              <CreateAlliance 
                nation={nation}
                hasAlliance={!!myAlliance}
                onUpdate={loadDiplomacyData}
              />
            </TabsContent>
          )}
          
          {myAlliance && (
            <>
              <TabsContent value="overview" className="mt-6">
                <MyAlliance 
                  alliance={myAlliance}
                  nation={nation}
                  onUpdate={loadDiplomacyData}
                />
              </TabsContent>
              
              <TabsContent value="members" className="mt-6">
                <AllianceMembers 
                  alliance={myAlliance}
                  currentUserNation={nation}
                  onUpdate={loadDiplomacyData}
                />
              </TabsContent>

              <TabsContent value="roles" className="mt-6">
                <RoleManagement 
                  alliance={myAlliance}
                  nation={nation}
                  onUpdate={loadDiplomacyData}
                />
              </TabsContent>
              
              <TabsContent value="invitations" className="mt-6">
                <AllianceInvitations 
                  nation={nation}
                  onUpdate={loadDiplomacyData}
                />
              </TabsContent>

              <TabsContent value="treaties" className="mt-6">
                <TreatyManagement 
                  myAlliance={myAlliance}
                  nation={nation}
                  onUpdate={loadDiplomacyData}
                />
              </TabsContent>
            </>
          )}
        </Tabs>
      </div>
    </div>
  );
}