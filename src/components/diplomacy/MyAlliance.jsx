
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Users, Crown, Shield, DollarSign, Settings, LogOut, UserMinus, Calendar,
  Banknote, Package, TrendingUp, KeyRound, UserCog, Send, Asterisk,
  Fuel, Gem, Zap, Mountain, Wheat, Coins, Pickaxe, Drill, Trees, Hammer, Layers
} from "lucide-react";
import { format } from "date-fns";
import { Nation, Alliance, Resource } from "@/api/entities";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";

const resourceTypes = [
  'oil', 'iron', 'steel', 'aluminum', 'coal', 'uranium', 
  'food', 'gold', 'bauxite', 'copper', 'diamonds', 'wood'
];

const resourceIcons = {
  oil: Fuel, iron: Mountain, steel: Hammer, aluminum: Layers, coal: Pickaxe, uranium: Zap,
  food: Wheat, gold: Coins, bauxite: Mountain, copper: Drill, diamonds: Gem, wood: Trees
};

function AllianceBank({ alliance, nation, resources, onUpdate }) {
  const [moneyDeposit, setMoneyDeposit] = useState('');
  const [resourceDeposits, setResourceDeposits] = useState({});
  const [isDepositing, setIsDepositing] = useState(false);

  const handleResourceChange = (resource, value) => {
    const amount = parseInt(value) || 0;
    const maxAmount = resources?.[resource] || 0;
    setResourceDeposits(prev => ({
      ...prev,
      [resource]: Math.max(0, Math.min(amount, maxAmount))
    }));
  };
  
  const handleDeposit = async (depositAll = false) => {
    setIsDepositing(true);

    let moneyToDeposit = 0;
    const resourceChanges = {};
    
    if (depositAll) {
      moneyToDeposit = nation.treasury;
      resourceTypes.forEach(res => {
        const amount = resources?.[res] || 0;
        if (amount > 0) {
          resourceChanges[res] = amount;
        }
      });
    } else {
      moneyToDeposit = parseInt(moneyDeposit) || 0;
      Object.entries(resourceDeposits).forEach(([res, amount]) => {
        if (amount > 0) { // Only include resources with positive deposit amounts
          resourceChanges[res] = amount;
        }
      });
    }

    if (moneyToDeposit <= 0 && Object.keys(resourceChanges).length === 0) {
      setIsDepositing(false);
      return; // Nothing to deposit
    }

    // Validate funds before proceeding
    if (nation.treasury < moneyToDeposit) {
      console.error("Not enough money to deposit.");
      setIsDepositing(false);
      return;
    }
    for (const res in resourceChanges) {
      if ((resources?.[res] || 0) < resourceChanges[res]) {
        console.error(`Not enough ${res} to deposit.`);
        setIsDepositing(false);
        return;
      }
    }

    try {
      const nationResourceUpdate = { ...resources };
      const allianceResourceUpdate = { ...(alliance.resources || {}) };

      for (const res in resourceChanges) {
        const amount = resourceChanges[res];
        nationResourceUpdate[res] = (nationResourceUpdate[res] || 0) - amount;
        allianceResourceUpdate[res] = (allianceResourceUpdate[res] || 0) + amount;
      }

      const promises = [
        Nation.update(nation.id, { treasury: nation.treasury - moneyToDeposit }),
        Resource.update(resources.id, nationResourceUpdate),
        Alliance.update(alliance.id, {
          treasury: (alliance.treasury || 0) + moneyToDeposit,
          resources: allianceResourceUpdate
        })
      ];

      await Promise.all(promises);

      setMoneyDeposit('');
      setResourceDeposits({});
      onUpdate();

    } catch (error) {
      console.error("Error depositing to alliance bank:", error);
    } finally {
      setIsDepositing(false);
    }
  };


  return (
    <Card className="bg-slate-700/50 border-slate-600">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Banknote className="w-5 h-5 text-green-400" />
          Alliance Bank
        </CardTitle>
        <CardDescription>Deposit funds and resources for the alliance.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div>
          <h4 className="font-semibold text-slate-300 mb-2">Alliance Treasury & Stockpile</h4>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <p className="text-2xl font-bold text-green-400">${(alliance.treasury || 0).toLocaleString()}</p>
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              {Object.entries(alliance.resources || {}).map(([key, value]) => {
                  if (value === 0) return null; // Don't display resources with 0 amount
                  const Icon = resourceIcons[key] || Package; // Fallback icon if not found
                  return (
                      <div key={key} className="flex items-center gap-1 text-sm">
                          <Icon className="w-4 h-4 text-amber-400" />
                          <span className="capitalize text-slate-400">{key}:</span>
                          <span className="font-medium text-white">{value.toLocaleString()}</span>
                      </div>
                  )
              })}
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <h4 className="font-semibold text-slate-300">Deposit Money</h4>
            <div className="space-y-2">
              <Label htmlFor="deposit-money">Amount (Available: ${nation.treasury.toLocaleString()})</Label>
              <Input 
                id="deposit-money" 
                type="number" 
                placeholder="0" 
                value={moneyDeposit} 
                onChange={e => setMoneyDeposit(e.target.value)} 
                className="bg-slate-600 border-slate-500"/>
            </div>
          </div>
          <div className="space-y-4">
            <h4 className="font-semibold text-slate-300">Deposit Resources</h4>
            <div className="space-y-2 max-h-60 overflow-y-auto pr-2 bg-slate-800/50 p-3 rounded-lg">
              {resourceTypes.map(res => {
                  const Icon = resourceIcons[res] || Package; // Fallback icon
                  const available = resources?.[res] || 0;
                  return (
                      <div key={res} className="grid grid-cols-3 items-center gap-2">
                          <div className="flex items-center gap-2 col-span-1">
                              <Icon className="w-4 h-4 text-slate-400" />
                              <Label className="text-slate-300 capitalize">{res}</Label>
                          </div>
                          <span className="text-xs text-slate-400 text-right">({available.toLocaleString()} avail.)</span>
                          <Input
                              type="number"
                              placeholder="0"
                              value={resourceDeposits[res] || ''}
                              onChange={e => handleResourceChange(res, e.target.value)}
                              className="bg-slate-600 border-slate-500 h-8"
                          />
                      </div>
                  )
              })}
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 mt-6 border-t border-slate-600 pt-6">
          <Button 
            onClick={() => handleDeposit(false)} 
            disabled={isDepositing || ((parseInt(moneyDeposit) || 0) <= 0 && Object.values(resourceDeposits).every(v => (v || 0) <= 0)) }
            className="bg-blue-600 hover:bg-blue-700"
          >
            <Send className="w-4 h-4 mr-2" />
            {isDepositing ? 'Depositing...' : 'Deposit Selected'}
          </Button>
          <Button 
            variant="destructive" 
            onClick={() => handleDeposit(true)} 
            disabled={isDepositing}
          >
            <Asterisk className="w-4 h-4 mr-2" />
            {isDepositing ? 'Depositing...' : 'Deposit All'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function AllianceManagement({ alliance, allianceMembers, founderNation, onUpdate }) {
  const [taxRate, setTaxRate] = useState(alliance.tax_rate || 0);

  const handleTaxChange = async (newRate) => {
    setTaxRate(newRate);
    await Alliance.update(alliance.id, { tax_rate: newRate });
    onUpdate();
  };
  
  const handleRoleChange = async (nationId, newRole) => {
    const newRoles = { ...alliance.member_roles, [nationId]: newRole };
    await Alliance.update(alliance.id, { member_roles: newRoles });
    onUpdate();
  }

  const allMembers = [founderNation, ...allianceMembers].filter(Boolean);

  return (
    <Card className="bg-slate-700/50 border-slate-600">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Settings className="w-5 h-5 text-amber-400" />
          Alliance Management
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Tax Management */}
        <div>
          <h4 className="font-semibold text-slate-300 mb-2 flex items-center gap-2">
            <TrendingUp className="w-4 h-4"/>
            Taxation
          </h4>
          <div className="flex items-center gap-4">
            <Slider
              value={[taxRate]}
              onValueChange={(val) => handleTaxChange(val[0])}
              max={25}
              step={1}
              className="flex-grow"
            />
            <span className="font-bold text-amber-400 text-lg">{taxRate}%</span>
          </div>
          <p className="text-xs text-slate-400 mt-2">Set the income tax rate for all alliance members. Funds are automatically transferred to the alliance bank each turn.</p>
        </div>
        
        {/* Role Management */}
        <div>
          <h4 className="font-semibold text-slate-300 mb-2 flex items-center gap-2">
            <UserCog className="w-4 h-4"/>
            Member Roles
          </h4>
          <div className="space-y-2">
            {allMembers.map(member => (
              <div key={member.id} className="flex items-center justify-between p-2 bg-slate-800 rounded">
                <span className="text-white">{member.name}</span>
                <Select 
                  value={alliance.member_roles[member.id] || 'member'} 
                  onValueChange={(newRole) => handleRoleChange(member.id, newRole)}
                  disabled={alliance.founder_nation_id === member.id}
                >
                  <SelectTrigger className="w-32 bg-slate-600 border-slate-500">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="founder">Founder</SelectItem>
                    <SelectItem value="leader">Leader</SelectItem>
                    <SelectItem value="officer">Officer</SelectItem>
                    <SelectItem value="treasurer">Treasurer</SelectItem>
                    <SelectItem value="member">Member</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function MyAlliance({ alliance, nation, onUpdate }) {
  const [allianceMembers, setAllianceMembers] = useState([]);
  const [founderNation, setFounderNation] = useState(null);
  const [nationResources, setNationResources] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (alliance) {
      loadAllianceDetails();
    }
    if(nation) {
        loadNationResources();
    }
  }, [alliance, nation]);

  const loadAllianceDetails = async () => {
    setIsLoading(true);
    try {
      const allNations = await Nation.list();
      const founder = allNations.find(n => n.id === alliance.founder_nation_id);
      setFounderNation(founder);

      const members = alliance.member_nations
        .map(nationId => allNations.find(n => n.id === nationId))
        .filter(Boolean);
      setAllianceMembers(members);
    } catch (error) {
      console.error("Error loading alliance details:", error);
    }
    setIsLoading(false);
  };
  
  const loadNationResources = async () => {
    const [res] = await Resource.filter({nation_id: nation.id});
    setNationResources(res);
  }

  const handleLeaveAlliance = async () => {
    if (!alliance || !nation) return;

    try {
      if (alliance.founder_nation_id === nation.id) {
        await Alliance.update(alliance.id, { active: false });
      } else {
        const updatedMembers = alliance.member_nations.filter(id => id !== nation.id);
        const updatedRoles = {...alliance.member_roles};
        delete updatedRoles[nation.id];
        await Alliance.update(alliance.id, { member_nations: updatedMembers, member_roles: updatedRoles });
      }
      onUpdate();
    } catch (error) {
      console.error("Error leaving alliance:", error);
    }
  };

  if (!alliance) {
    return (
      <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
        <CardContent className="text-center py-12">
          <Users className="w-16 h-16 text-slate-500 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">No Alliance</h3>
          <p className="text-slate-400 mb-6">
            You are not currently a member of any alliance. Join an existing alliance or create your own.
          </p>
        </CardContent>
      </Card>
    );
  }

  const myRole = alliance.member_roles?.[nation.id] || 'member';
  const canManage = ['founder', 'leader'].includes(myRole);
  const isFounder = myRole === 'founder';
  const totalMembers = (alliance.member_nations?.length || 0) + 1;

  return (
    <div className="space-y-6">
      <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="text-white text-2xl flex items-center gap-2">
                {alliance.name}
                <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/30 capitalize">
                  {myRole}
                </Badge>
              </CardTitle>
              <p className="text-slate-400 mt-2">{alliance.description}</p>
            </div>
            <div className="flex gap-2">
              <Button 
                variant="destructive" 
                onClick={handleLeaveAlliance}
                className="bg-red-600 hover:bg-red-700"
              >
                <LogOut className="w-4 h-4 mr-2" />
                {isFounder ? 'Disband' : 'Leave'}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
            {/* Stats */}
        </CardContent>
      </Card>
      
      {nationResources && <AllianceBank alliance={alliance} nation={nation} resources={nationResources} onUpdate={onUpdate} />}
      
      {canManage && <AllianceManagement alliance={alliance} allianceMembers={allianceMembers} founderNation={founderNation} onUpdate={onUpdate} />}

      {/* Leadership & Members Cards ... */}
       <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-400" />
            Alliance Members ({totalMembers})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
             {[founderNation, ...allianceMembers].filter(Boolean).map((member) => (
                <div key={member.id} className="flex items-center justify-between p-3 bg-slate-700/50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Users className="w-5 h-5 text-blue-400" />
                    <div>
                      <div className="text-white font-medium">{member.name}</div>
                      <div className="text-sm text-slate-400">Led by {member.leader_name}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="border-slate-600 text-slate-300 capitalize">
                      {alliance.member_roles?.[member.id] || 'Member'}
                    </Badge>
                    {canManage && nation.id !== member.id && (
                      <Button variant="ghost" size="sm" className="text-red-400 hover:text-red-300">
                        <UserMinus className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
          </div>
        </CardContent>
      </Card>

    </div>
  );
}
