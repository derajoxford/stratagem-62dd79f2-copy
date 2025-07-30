
import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Nation, Military, Resource, User } from "@/api/entities"; // Added User to imports, removed City and Infrastructure as they are no longer created here
import { Globe } from "lucide-react";

const governmentTypes = [
  { value: "democracy", label: "Democracy" },
  { value: "republic", label: "Republic" },
  { value: "monarchy", label: "Monarchy" },
  { value: "dictatorship", label: "Dictatorship" },
  { value: "federation", label: "Federation" }
];

export default function CreateNationModal({ open, onOpenChange, onNationCreated }) {
  // Replaced nationData object with individual state variables as per outline
  const [name, setName] = useState("");
  const [leaderName, setLeaderName] = useState("");
  const [governmentType, setGovernmentType] = useState("democracy");
  const [isCreating, setIsCreating] = useState(false);

  // Renamed handleSubmit to handleCreateNation and updated logic as per outline
  const handleCreateNation = async (e) => {
    e.preventDefault(); // Keep preventDefault for form submission
    // Use new state variables for validation
    if (!name || !leaderName) return;

    setIsCreating(true);
    try {
      const currentUser = await User.me(); // Fetch current user as per outline

      // Create nation with simplified attributes
      const newNation = await Nation.create({
        name: name,
        leader_name: leaderName,
        government_type: governmentType,
        created_by: currentUser.email, // Added created_by as per outline
        // Initial values like cities, population, treasury, etc., are removed as per city-centric logic
      });

      // Create initial military and resources without specific values (backend defaults will apply)
      await Promise.all([
        Resource.create({ nation_id: newNation.id }),
        Military.create({ nation_id: newNation.id })
      ]);

      // Removed City creation and Infrastructure creation as per outline

      onNationCreated(); // Call without newNation object as per outline
      onOpenChange(false); // Close modal using onOpenChange prop
    } catch (error) {
      console.error("Error creating nation:", error);
    }
    setIsCreating(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-slate-800 border-slate-700">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <Globe className="w-5 h-5 text-amber-400" />
            Establish Your Nation
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleCreateNation} className="space-y-6"> {/* Updated onSubmit handler */}
          <div className="space-y-2">
            <Label htmlFor="nationName" className="text-slate-300">Nation Name</Label>
            <Input
              id="nationName"
              value={name} // Use new state variable
              onChange={(e) => setName(e.target.value)} // Use new setter
              placeholder="Enter your nation's name"
              className="bg-slate-700 border-slate-600 text-white"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="leaderName" className="text-slate-300">Leader Name</Label>
            <Input
              id="leaderName"
              value={leaderName} // Use new state variable
              onChange={(e) => setLeaderName(e.target.value)} // Use new setter
              placeholder="Enter your leader's name"
              className="bg-slate-700 border-slate-600 text-white"
              required
            />
          </div>

          <div className="space-y-2">
            <Label className="text-slate-300">Government Type</Label>
            <Select
              value={governmentType} // Use new state variable
              onValueChange={(value) => setGovernmentType(value)} // Use new setter
            >
              <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-slate-700 border-slate-600">
                {governmentTypes.map((type) => (
                  <SelectItem key={type.value} value={type.value} className="text-white">
                    {type.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="bg-slate-700/50 p-4 rounded-lg">
            <h4 className="text-amber-400 font-medium mb-2">Starting Setup</h4>
            <div className="grid grid-cols-2 gap-2 text-sm text-slate-300">
              <div>• Initial Military</div>
              <div>• Initial Resources</div>
              <div>• Establish your first city after nation creation</div> {/* Updated to reflect "city-centric" logic */}
              <div>• Other initial values set by game logic</div>
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="border-slate-600 text-slate-300"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isCreating || !name || !leaderName} // Use new state variables for disabled condition
              className="bg-amber-500 hover:bg-amber-600 text-slate-900"
            >
              {isCreating ? "Creating..." : "Establish Nation"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
