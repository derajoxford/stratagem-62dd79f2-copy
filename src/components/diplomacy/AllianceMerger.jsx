import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { 
  Merge, 
  AlertTriangle, 
  Users,
  DollarSign,
  Building2
} from "lucide-react";
import { Alliance } from "@/api/entities";
import { mergeAlliances } from "@/api/functions";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function AllianceMerger({ myAlliance, nation, onUpdate }) {
  const [showMergerModal, setShowMergerModal] = useState(false);
  const [availableAlliances, setAvailableAlliances] = useState([]);
  const [selectedTargetAlliance, setSelectedTargetAlliance] = useState("");
  const [mergerReason, setMergerReason] = useState("");
  const [isMerging, setIsMerging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const canMerge = myAlliance?.custom_roles?.[myAlliance.member_roles?.[nation.id]]?.permissions?.disband_alliance;

  useEffect(() => {
    if (showMergerModal && myAlliance) {
      loadAvailableAlliances();
    }
  }, [showMergerModal, myAlliance]);

  const loadAvailableAlliances = async () => {
    setIsLoading(true);
    try {
      const alliances = await Alliance.filter({ active: true });
      // Filter out our own alliance
      const others = alliances.filter(a => a.id !== myAlliance.id);
      setAvailableAlliances(others);
    } catch (error) {
      console.error("Error loading alliances:", error);
    }
    setIsLoading(false);
  };

  const handleMergeAlliances = async () => {
    if (!selectedTargetAlliance) {
      alert("Please select an alliance to merge with");
      return;
    }

    const targetAlliance = availableAlliances.find(a => a.id === selectedTargetAlliance);
    
    if (!confirm(`Are you sure you want to merge ${myAlliance.name} into ${targetAlliance.name}?\n\nThis action will:\n• Transfer all members to ${targetAlliance.name}\n• Combine treasuries and resources\n• Transfer treaties\n• Permanently disband ${myAlliance.name}\n\nThis cannot be undone!`)) {
      return;
    }

    setIsMerging(true);
    try {
      const { data } = await mergeAlliances({
        survivingAllianceId: selectedTargetAlliance,
        mergingAllianceId: myAlliance.id
      });

      if (data.success) {
        alert(data.message);
        setShowMergerModal(false);
        onUpdate(); // This will refresh the diplomacy data
      } else {
        alert(`Merger failed: ${data.error}`);
      }
    } catch (error) {
      console.error("Error merging alliances:", error);
      alert("Failed to merge alliances. Please try again.");
    }
    setIsMerging(false);
  };

  if (!canMerge) {
    return null; // Don't show merger option if user can't disband alliance
  }

  const selectedAlliance = availableAlliances.find(a => a.id === selectedTargetAlliance);

  return (
    <>
      <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Merge className="w-5 h-5 text-purple-400" />
            Alliance Merger
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <p className="text-slate-400 text-sm">
              Merge your alliance with another alliance to combine resources, members, and diplomatic relationships.
            </p>
            <Button 
              onClick={() => setShowMergerModal(true)}
              className="bg-purple-600 hover:bg-purple-700"
            >
              <Merge className="w-4 h-4 mr-2" />
              Merge Alliance
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Merger Modal */}
      <Dialog open={showMergerModal} onOpenChange={setShowMergerModal}>
        <DialogContent className="bg-slate-800 border-slate-700 max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <Merge className="w-5 h-5 text-purple-400" />
              Merge {myAlliance?.name}
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Select an alliance to merge with. Your alliance will be disbanded and all members will join the target alliance.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6">
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle className="w-5 h-5 text-red-400" />
                <span className="text-red-400 font-medium">Warning: Irreversible Action</span>
              </div>
              <p className="text-red-300 text-sm">
                This will permanently disband your alliance. All members, resources, and treaties will be transferred to the target alliance.
              </p>
            </div>

            <div className="space-y-2">
              <Label className="text-slate-300">Target Alliance</Label>
              <Select 
                value={selectedTargetAlliance} 
                onValueChange={setSelectedTargetAlliance}
                disabled={isLoading}
              >
                <SelectTrigger className="bg-slate-700 border-slate-600">
                  <SelectValue placeholder={isLoading ? "Loading alliances..." : "Select alliance to merge with"} />
                </SelectTrigger>
                <SelectContent>
                  {availableAlliances.map((alliance) => (
                    <SelectItem key={alliance.id} value={alliance.id}>
                      <div className="flex items-center justify-between w-full">
                        <span>{alliance.name}</span>
                        <div className="flex items-center gap-2 ml-4">
                          <Badge variant="outline" className="text-xs">
                            <Users className="w-3 h-3 mr-1" />
                            {(alliance.member_nations?.length || 0) + 1}
                          </Badge>
                          <Badge variant="outline" className="text-xs">
                            <Building2 className="w-3 h-3 mr-1" />
                            {alliance.total_cities || 0}
                          </Badge>
                        </div>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedAlliance && (
              <div className="bg-slate-700/50 rounded-lg p-4 space-y-3">
                <h4 className="text-white font-medium">Merger Preview</h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-slate-400">Combined Members:</span>
                    <span className="text-white ml-2">
                      {((myAlliance.member_nations?.length || 0) + 1) + ((selectedAlliance.member_nations?.length || 0) + 1)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400">Combined Cities:</span>
                    <span className="text-white ml-2">
                      {(myAlliance.total_cities || 0) + (selectedAlliance.total_cities || 0)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400">Combined Treasury:</span>
                    <span className="text-white ml-2">
                      ${((myAlliance.treasury || 0) + (selectedAlliance.treasury || 0)).toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400">Your New Role:</span>
                    <span className="text-amber-400 ml-2">Leader</span>
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label className="text-slate-300">Merger Reason (Optional)</Label>
              <Textarea
                value={mergerReason}
                onChange={(e) => setMergerReason(e.target.value)}
                placeholder="Explain why you're merging these alliances..."
                className="bg-slate-700 border-slate-600 text-white h-20"
                maxLength={500}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowMergerModal(false)}
              className="border-slate-600 hover:bg-slate-700"
            >
              Cancel
            </Button>
            <Button
              onClick={handleMergeAlliances}
              disabled={!selectedTargetAlliance || isMerging}
              className="bg-red-600 hover:bg-red-700"
            >
              {isMerging ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                  Merging...
                </>
              ) : (
                <>
                  <Merge className="w-4 h-4 mr-2" />
                  Confirm Merger
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}