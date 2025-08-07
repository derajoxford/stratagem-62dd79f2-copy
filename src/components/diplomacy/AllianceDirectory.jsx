import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Users, 
  Crown, 
  Shield, 
  Calendar,
  DollarSign,
  UserPlus,
  Send,
  AlertCircle,
  ArrowUpDown,
  Building2
} from "lucide-react";
import { format } from "date-fns";
import { Nation, AllianceApplication } from "@/api/entities";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function AllianceDirectory({ alliances, nation, myAlliance, onUpdate }) {
  const [sortBy, setSortBy] = useState("total_cities");
  const [sortOrder, setSortOrder] = useState("desc");
  const [allianceNations, setAllianceNations] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [showApplicationModal, setShowApplicationModal] = useState(false);
  const [selectedAlliance, setSelectedAlliance] = useState(null);
  const [applicationMessage, setApplicationMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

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

  const handleApplyToAlliance = (alliance) => {
    setSelectedAlliance(alliance);
    setApplicationMessage("");
    setShowApplicationModal(true);
  };

  const submitApplication = async () => {
    if (!selectedAlliance || !applicationMessage.trim()) return;

    setIsSubmitting(true);
    try {
      await AllianceApplication.create({
        alliance_id: selectedAlliance.id,
        applicant_nation_id: nation.id,
        application_message: applicationMessage.trim()
      });

      setShowApplicationModal(false);
      setApplicationMessage("");
      alert(`Application submitted to ${selectedAlliance.name}! Alliance leaders will review your request.`);
      
    } catch (error) {
      console.error("Error submitting application:", error);
      alert("Failed to submit application. Please try again.");
    }
    setIsSubmitting(false);
  };

  const sortedAlliances = [...alliances].sort((a, b) => {
    let aValue, bValue;
    
    switch (sortBy) {
      case "total_cities":
        aValue = a.total_cities || 0;
        bValue = b.total_cities || 0;
        break;
      case "members":
        aValue = (a.member_nations?.length || 0) + 1; // +1 for founder
        bValue = (b.member_nations?.length || 0) + 1;
        break;
      case "military_strength":
        aValue = a.total_military_strength || 0;
        bValue = b.total_military_strength || 0;
        break;
      case "treasury":
        aValue = a.treasury || 0;
        bValue = b.treasury || 0;
        break;
      case "name":
        aValue = a.name.toLowerCase();
        bValue = b.name.toLowerCase();
        break;
      case "created":
        aValue = new Date(a.created_date);
        bValue = new Date(b.created_date);
        break;
      default:
        aValue = a.total_cities || 0;
        bValue = b.total_cities || 0;
    }

    if (sortBy === "name") {
      return sortOrder === "asc" ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue);
    }

    if (sortOrder === "asc") {
      return aValue - bValue;
    } else {
      return bValue - aValue;
    }
  });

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
      {/* Sorting Controls */}
      <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
            <div className="flex items-center gap-2">
              <ArrowUpDown className="w-4 h-4 text-slate-400" />
              <span className="text-slate-300 text-sm font-medium">Sort by:</span>
            </div>
            <div className="flex gap-3">
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-40 bg-slate-700 border-slate-600">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="total_cities">Total Cities</SelectItem>
                  <SelectItem value="members">Member Count</SelectItem>
                  <SelectItem value="military_strength">Military Power</SelectItem>
                  <SelectItem value="treasury">Treasury</SelectItem>
                  <SelectItem value="name">Name</SelectItem>
                  <SelectItem value="created">Founded Date</SelectItem>
                </SelectContent>
              </Select>
              <Select value={sortOrder} onValueChange={setSortOrder}>
                <SelectTrigger className="w-32 bg-slate-700 border-slate-600">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="desc">High to Low</SelectItem>
                  <SelectItem value="asc">Low to High</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Alliance List */}
      {sortedAlliances.length === 0 ? (
        <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
          <CardContent className="text-center py-12">
            <Users className="w-16 h-16 text-slate-500 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-white mb-2">No Alliances Formed</h3>
            <p className="text-slate-400 mb-6">
              Be the first to create an alliance and unite nations under a common cause.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6">
          {sortedAlliances.map((alliance) => {
            const founder = getAllianceFounder(alliance);
            const members = getAllianceMembers(alliance);
            const totalMembers = members.length + 1;
            const isMyAlliance = myAlliance && myAlliance.id === alliance.id;
            const canApply = !myAlliance && nation;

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
                      <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30">
                        <Building2 className="w-3 h-3 mr-1" />
                        {alliance.total_cities || 0} Cities
                      </Badge>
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
                      <span className="text-white font-medium">{(alliance.total_military_strength || 0).toLocaleString()}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <DollarSign className="w-4 h-4 text-green-400" />
                      <span className="text-slate-400">Treasury:</span>
                      <span className="text-white font-medium">${(alliance.treasury || 0).toLocaleString()}</span>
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
                    {canApply && (
                      <Button 
                        onClick={() => handleApplyToAlliance(alliance)}
                        className="bg-purple-600 hover:bg-purple-700"
                      >
                        <UserPlus className="w-4 h-4 mr-2" />
                        Apply to Join
                      </Button>
                    )}
                    {isMyAlliance && (
                      <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
                        Member of this alliance
                      </Badge>
                    )}
                    {myAlliance && !isMyAlliance && (
                      <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" />
                        Already in Alliance
                      </Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Application Modal */}
      <Dialog open={showApplicationModal} onOpenChange={setShowApplicationModal}>
        <DialogContent className="bg-slate-800 border-slate-700">
          <DialogHeader>
            <DialogTitle className="text-white">
              Apply to {selectedAlliance?.name}
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Submit an application to join this alliance. Alliance leaders will review your request.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-slate-300 mb-2 block">
                Application Message
              </label>
              <Textarea
                value={applicationMessage}
                onChange={(e) => setApplicationMessage(e.target.value)}
                placeholder="Tell the alliance leaders why you want to join and what you can contribute..."
                className="bg-slate-700 border-slate-600 text-white h-32"
                maxLength={500}
              />
              <div className="text-xs text-slate-400 text-right mt-1">
                {applicationMessage.length}/500 characters
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowApplicationModal(false)}
              className="border-slate-600 hover:bg-slate-700"
            >
              Cancel
            </Button>
            <Button
              onClick={submitApplication}
              disabled={!applicationMessage.trim() || isSubmitting}
              className="bg-purple-600 hover:bg-purple-700"
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                  Submitting...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  Submit Application
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}