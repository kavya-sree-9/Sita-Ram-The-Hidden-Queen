import { useLocation } from "wouter";
import { ChevronLeft, Volume2, Music, Globe, LogOut } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

export default function Settings() {
  const [, setLocation] = useLocation();
  const { logout } = useAuth();

  const handleLogout = () => {
    logout();
    setLocation("/login");
  };

  return (
    <div className="min-h-screen w-full p-6 max-w-2xl mx-auto">
      <div className="flex items-center mb-8">
        <Button
          variant="ghost"
          onClick={() => setLocation("/home")}
          className="text-muted-foreground hover:text-white"
        >
          <ChevronLeft className="mr-2 h-4 w-4" /> Return
        </Button>
        <h1 className="text-3xl font-heading text-gold mx-auto pr-24">Settings</h1>
      </div>

      <div className="space-y-6">
        <Card className="bg-card/60 backdrop-blur border-primary/20">
          <CardHeader>
            <CardTitle className="text-xl text-primary-foreground font-heading flex items-center gap-2">
              <Volume2 className="h-5 w-5 text-primary" /> Audio Experience
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label className="text-base text-white">Sound Effects</Label>
                <p className="text-sm text-muted-foreground">Combat sounds, clicks, and reveals.</p>
              </div>
              <Switch defaultChecked />
            </div>
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label className="text-base text-white">Epic Music</Label>
                <p className="text-sm text-muted-foreground">Background ambient and battle themes.</p>
              </div>
              <Switch defaultChecked />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card/60 backdrop-blur border-primary/20">
          <CardHeader>
            <CardTitle className="text-xl text-primary-foreground font-heading flex items-center gap-2">
              <Globe className="h-5 w-5 text-primary" /> Preferences
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label className="text-base text-white">Language</Label>
                <p className="text-sm text-muted-foreground">Game interface language.</p>
              </div>
              <Button variant="outline" className="border-primary/30 text-white hover:bg-white/10">
                English
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-destructive/10 border-destructive/30 mt-12">
          <CardContent className="p-6">
            <Button 
              variant="destructive" 
              className="w-full font-bold tracking-widest h-12 text-md"
              onClick={handleLogout}
            >
              <LogOut className="h-5 w-5 mr-2" />
              Abandon Realm (Logout)
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
