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
import { Nation, Military, Resource, User, GameState, GameConfig } from "@/api/entities";
import { Globe, Loader2 } from "lucide-react";

const governmentTypes = [
  { value: "democracy", label: "Democracy" },
  { value: "republic", label: "Republic" },
  { value: "monarchy", label: "Monarchy" },
  { value: "dictatorship", label: "Dictatorship" },
  { value: "federation", label: "Federation" }
];

export default function CreateNationModal({ onNationCreated }) {
  const [name, setName] = useState("");
  const [leaderName, setLeaderName] = useState("");
  const [governmentType, setGovernmentType] = useState("democracy");
  const [isCreating, setIsCreating] = useState(false);
  const [feedback, setFeedback] = useState("");

  const handleCreateNation = async (e) => {
    e.preventDefault();
    if (!name || !leaderName) return;

    setIsCreating(true);
    setFeedback("Initializing game state...");
    try {
      // Get current user first to ensure we have the right user context
      const currentUser = await User.me();
      console.log("Creating nation for user:", currentUser.email);

      // Initialize game state if needed
      const [gameStateList, gameConfigList] = await Promise.all([
        GameState.list(),
        GameConfig.list()
      ]);

      if (gameConfigList.length === 0) {
        setFeedback("Creating game configuration...");
        await GameConfig.create({});
      }

      if (gameStateList.length === 0) {
        setFeedback("Setting up game clock...");
        await GameState.create({
          last_turn_processed_at: new Date().toISOString(),
        });
      }

      setFeedback("Establishing your nation...");
      
      // Create the nation - the created_by field should be set automatically by the system
      const newNation = await Nation.create({
        name: name,
        leader_name: leaderName,
        government_type: governmentType,
        active: true // Ensure the nation is marked as active
      });

      console.log("New nation created:", newNation);

      setFeedback("Deploying initial forces and resources...");
      await Promise.all([
        Resource.create({ nation_id: newNation.id }),
        Military.create({ nation_id: newNation.id })
      ]);

      setFeedback("Nation successfully established!");
      
      // Wait a moment then call the callback
      setTimeout(() => {
        onNationCreated();
      }, 1000);

    } catch (error) {
      console.error("Error creating nation:", error);
      setFeedback(`Error: ${error.message}`);
      setIsCreating(false);
    }
  };

  return (
    <Dialog open={true}>
      <DialogContent className="bg-slate-800 border-slate-700" onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <Globe className="w-5 h-5 text-amber-400" />
            Establish Your Nation
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleCreateNation} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="nationName" className="text-slate-300">Nation Name</Label>
            <Input
              id="nationName"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Republic of Stratagem"
              className="bg-slate-700 border-slate-600 text-white"
              required
              disabled={isCreating}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="leaderName" className="text-slate-300">Leader Name</Label>
            <Input
              id="leaderName"
              value={leaderName}
              onChange={(e) => setLeaderName(e.target.value)}
              placeholder="e.g., Commander Valerius"
              className="bg-slate-700 border-slate-600 text-white"
              required
              disabled={isCreating}
            />
          </div>

          <div className="space-y-2">
            <Label className="text-slate-300">Government Type</Label>
            <Select
              value={governmentType}
              onValueChange={(value) => setGovernmentType(value)}
              disabled={isCreating}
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
          
          <div className="flex justify-end gap-3">
            <Button
              type="submit"
              disabled={isCreating || !name || !leaderName}
              className="bg-amber-500 hover:bg-amber-600 text-slate-900 w-full"
            >
              {isCreating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {feedback || "Creating..."}
                </>
              ) : "Found Your Nation"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}