

import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { User } from "@/api/entities";
import {
  Globe,
  Shield,
  Coins,
  Users,
  Swords,
  Settings,
  Command,
  TrendingUp,
  Building2,
  Store,
  Handshake, // Added Handshake icon
  Network // Added Network icon for Diplomatic Web
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
  SidebarProvider,
  SidebarTrigger 
} from "@/components/ui/sidebar";
import TurnTimer from "@/components/dashboard/TurnTimer";

const navigationItems = [
  {
    title: "Command Center",
    url: createPageUrl("Dashboard"),
    icon: Command,
    description: "Nation overview"
  },
  {
    title: "Cities",
    url: createPageUrl("Cities"),
    icon: Building2,
    description: "City management"
  },
  {
    title: "Military",
    url: createPageUrl("Military"),
    icon: Shield,
    description: "Armed forces"
  },
  {
    title: "Economy",
    url: createPageUrl("Economy"),
    icon: Coins,
    description: "Resources & trade"
  },
  {
    title: "Marketplace",
    url: createPageUrl("Marketplace"),
    icon: Store,
    description: "Global trade"
  },
  {
    title: "Diplomacy",
    url: createPageUrl("Diplomacy"),
    icon: Users,
    description: "Alliances & relations"
  },
  {
    title: "Alliance Transfers",
    url: createPageUrl("AllianceTransfers"),
    icon: Handshake,
    description: "Inter-alliance banking"
  },
  {
    title: "Diplomatic Web",
    url: createPageUrl("DiplomaticWeb"),
    icon: Network,
    description: "Treaty visualization"
  },
  {
    title: "World Nations",
    url: createPageUrl("WorldNations"),
    icon: Globe,
    description: "Survey all nations"
  },
  {
    title: "War Room",
    url: createPageUrl("WarRoom"),
    icon: Swords,
    description: "Active conflicts"
  },
  {
    title: "Game Admin",
    url: createPageUrl("Admin"),
    icon: Settings,
    description: "Configuration"
  }
];

export default function Layout({ children, currentPageName }) {
  const location = useLocation();
  const [user, setUser] = useState(null);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const currentUser = await User.me();
      setUser(currentUser);
    } catch (error) {
      console.error("Error loading user:", error);
    }
  };

  const filteredNavigationItems = navigationItems.filter((item) => {
    if (item.title === "Game Admin" && user?.role !== 'admin') {
      return false;
    }
    return true;
  });

  return (
    <SidebarProvider>
      <style>{`
        :root {
          --primary: #1e293b;
          --primary-foreground: #f8fafc;
          --secondary: #f59e0b;
          --secondary-foreground: #1e293b;
          --accent: #64748b;
          --accent-foreground: #f8fafc;
          --background: #0f172a;
          --foreground: #e2e8f0;
          --card: #1e293b;
          --card-foreground: #e2e8f0;
          --border: #334155;
          --ring: #f59e0b;
          --sidebar-background: #0f172a;
          --sidebar-foreground: #e2e8f0;
          --sidebar-primary: #f59e0b;
          --sidebar-primary-foreground: #1e293b;
          --sidebar-accent: #1e293b;
          --sidebar-accent-foreground: #e2e8f0;
          --sidebar-border: #334155;
        }

        body {
          background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
          color: #e2e8f0;
        }

        .tactical-grid {
          background-image:
            linear-gradient(rgba(245, 158, 11, 0.1) 1px, transparent 1px),
            linear-gradient(90deg, rgba(245, 158, 11, 0.1) 1px, transparent 1px);
          background-size: 20px 20px;
        }

        .glow-effect {
          box-shadow: 0 0 20px rgba(245, 158, 11, 0.3);
        }

        [data-sidebar] {
          background-color: #0f172a !important;
          border-color: #334155 !important;
        }
        
        [data-sidebar-header] {
          background-color: #0f172a !important;
          border-color: #334155 !important;
        }
        
        [data-sidebar-content] {
          background-color: #0f172a !important;
        }
        
        [data-sidebar-footer] {
          background-color: #0f172a !important;
          border-color: #334155 !important;
        }
        
        [data-sidebar-menu-button] {
          background-color: transparent !important;
        }
        
        [data-sidebar-menu-button]:hover {
          background-color: #1e293b !important;
        }
      `}</style>

      <div className="min-h-screen flex w-full bg-slate-900">
        <Sidebar className="border-r border-slate-700 bg-slate-900" style={{ backgroundColor: '#0f172a' }}>
          <SidebarHeader className="border-b border-slate-700 p-6" style={{ backgroundColor: '#0f172a' }}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-amber-400 to-amber-600 rounded-lg flex items-center justify-center glow-effect">
                <Globe className="w-6 h-6 text-slate-900" />
              </div>
              <div>
                <h2 className="font-bold text-xl text-amber-400">Stratagem</h2>
                <p className="text-xs text-slate-400">Command Center</p>
              </div>
            </div>
          </SidebarHeader>

          <SidebarContent className="p-4" style={{ backgroundColor: '#0f172a' }}>
            <SidebarGroup>
                <div className="px-3 py-2 mb-2">
                    <TurnTimer />
                </div>
              <SidebarGroupLabel className="text-xs font-medium text-amber-400 uppercase tracking-wider px-3 py-3">
                Command Modules
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu className="space-y-2">
                  {filteredNavigationItems.map((item) => (
                  <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                      asChild
                      className={`group relative hover:bg-slate-800 hover:text-amber-400 transition-all duration-300 rounded-lg p-3 ${
                      location.pathname === item.url ? 'bg-amber-500/20 text-amber-400 border-l-4 border-amber-500' : 'text-slate-400'}`
                      }>

                        <Link to={item.url} className="flex items-center gap-3">
                          <item.icon className="w-5 h-5" />
                          <div className="flex-1">
                            <div className="font-medium">{item.title}</div>
                            <div className="text-xs opacity-70">{item.description}</div>
                          </div>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>

            <SidebarGroup>
              <SidebarGroupLabel className="text-xs font-medium text-slate-500 uppercase tracking-wider px-3 py-3">
                Intelligence
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <div className="px-3 py-2 space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-400">Global Tensions</span>
                    <div className="flex items-center gap-1">
                      <TrendingUp className="w-3 h-3 text-red-400" />
                      <span className="text-red-400 font-medium">High</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-400">Active Wars</span>
                    <span className="text-amber-400 font-bold">0</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-400">Market Activity</span>
                    <span className="text-green-400 font-medium">Stable</span>
                  </div>
                </div>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>

          <SidebarFooter className="border-t border-slate-700 p-4" style={{ backgroundColor: '#0f172a' }}>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-gradient-to-br from-slate-600 to-slate-700 rounded-full flex items-center justify-center">
                <span className="text-slate-200 font-medium text-sm">C</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-slate-200 text-sm truncate">Commander</p>
                <p className="text-xs text-slate-400 truncate">Strategic Operations</p>
              </div>
            </div>
          </SidebarFooter>
        </Sidebar>

        <main className="flex-1 flex flex-col">
          <header className="bg-slate-800/80 backdrop-blur-sm border-b border-slate-700 px-6 py-4 md:hidden">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="hover:bg-slate-700 p-2 rounded-lg transition-colors duration-200" />
              <h1 className="text-xl font-semibold text-amber-400">NationSim</h1>
            </div>
          </header>

          <div className="flex-1 overflow-auto tactical-grid">
            {children}
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
}

