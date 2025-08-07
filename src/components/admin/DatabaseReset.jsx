import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertTriangle } from 'lucide-react';

export default function DatabaseReset() {
    return (
        <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
            <CardHeader>
                <CardTitle className="text-red-400 flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5" />
                    Database Reset
                </CardTitle>
                <CardDescription>
                    This section is for high-risk database operations. Be absolutely sure before proceeding.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                    <p className="text-slate-300">
                        This feature is not yet fully implemented. Activating it would require a backend function to wipe specific tables.
                    </p>
                    <Button variant="destructive" disabled>
                        Reset Game Data (Disabled)
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}