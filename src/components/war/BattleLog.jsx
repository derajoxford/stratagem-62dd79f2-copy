import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Clock, ShieldAlert } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

export default function BattleLog({ logs }) {
    if (!logs || logs.length === 0) {
        return (
            <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
                <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                        <ShieldAlert className="w-5 h-5 text-slate-400"/>
                        Battle Log
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-slate-400 text-center py-4">No battle events recorded yet.</p>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
            <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                    <ShieldAlert className="w-5 h-5 text-amber-400"/>
                    Battle Log
                </CardTitle>
            </CardHeader>
            <CardContent>
                <ScrollArea className="h-96 pr-4">
                    <div className="space-y-4">
                        {logs.slice().reverse().map((log, index) => (
                            <div key={index} className="flex gap-3">
                                <div className="mt-1">
                                    <div className="w-4 h-4 bg-slate-600 rounded-full flex-shrink-0"></div>
                                </div>
                                <div>
                                    <p className="text-slate-300 text-sm">{log.action}</p>
                                    <p className="text-slate-400 text-xs mt-1">{log.outcome}</p>
                                    <div className="text-slate-500 text-xs flex items-center gap-1 mt-1">
                                        <Clock className="w-3 h-3" />
                                        <span>{formatDistanceToNow(new Date(log.timestamp), { addSuffix: true })}</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </ScrollArea>
            </CardContent>
        </Card>
    );
}