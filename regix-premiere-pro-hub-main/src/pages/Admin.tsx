import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Shield, LogOut, Users, Video, Settings, Plus, Trash2, Ban, Upload, BarChart3, Loader2 } from "lucide-react";

interface VideoItem {
  id: string;
  title: string;
  description: string | null;
  youtube_url: string;
  thumbnail_url: string | null;
  order_index: number;
}

interface Student {
  id: string;
  full_name: string;
  phone_number: string;
  email: string | null;
  progress: number;
  is_banned: boolean;
  registration_date: string;
}

type Tab = "videos" | "students" | "analytics" | "settings";

export default function Admin() {
  const [activeTab, setActiveTab] = useState<Tab>("videos");
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [newVideo, setNewVideo] = useState({ title: "", description: "", youtube_url: "", thumbnail_url: "" });
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);

  const { user, isAdmin, signOut, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    if (!authLoading && (!user || !isAdmin)) {
      navigate("/admin-login");
    } else if (user && isAdmin) {
      fetchData();
    }
  }, [user, isAdmin, authLoading, navigate]);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [videosRes, studentsRes] = await Promise.all([
        supabase.from("videos").select("*").order("order_index"),
        supabase.from("students").select("*").order("registration_date", { ascending: false }),
      ]);
      setVideos(videosRes.data || []);
      setStudents(studentsRes.data || []);
    } catch (error) {
      toast({ title: "Error", description: "Failed to fetch data", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const uploadThumbnail = async (file: File): Promise<string | null> => {
    const fileExt = file.name.split(".").pop();
    const fileName = `${Date.now()}.${fileExt}`;
    const { error } = await supabase.storage.from("thumbnails").upload(fileName, file);
    if (error) throw error;
    const { data } = supabase.storage.from("thumbnails").getPublicUrl(fileName);
    return data.publicUrl;
  };

  const handleAddVideo = async () => {
    if (!newVideo.title || !newVideo.youtube_url) {
      toast({ title: "Error", description: "Title and YouTube URL are required", variant: "destructive" });
      return;
    }
    setIsSaving(true);
    try {
      let thumbnailUrl = newVideo.thumbnail_url;
      if (thumbnailFile) {
        thumbnailUrl = await uploadThumbnail(thumbnailFile) || "";
      }
      const { error } = await supabase.from("videos").insert({
        title: newVideo.title,
        description: newVideo.description,
        youtube_url: newVideo.youtube_url,
        thumbnail_url: thumbnailUrl,
        order_index: videos.length,
      });
      if (error) throw error;
      toast({ title: "Success", description: "Video added successfully" });
      setNewVideo({ title: "", description: "", youtube_url: "", thumbnail_url: "" });
      setThumbnailFile(null);
      fetchData();
    } catch (error) {
      toast({ title: "Error", description: "Failed to add video", variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteVideo = async (id: string) => {
    try {
      await supabase.from("videos").delete().eq("id", id);
      toast({ title: "Deleted", description: "Video removed" });
      fetchData();
    } catch (error) {
      toast({ title: "Error", description: "Failed to delete", variant: "destructive" });
    }
  };

  const handleBanStudent = async (id: string, currentStatus: boolean) => {
    try {
      await supabase.from("students").update({ is_banned: !currentStatus }).eq("id", id);
      toast({ title: "Updated", description: currentStatus ? "Student unbanned" : "Student banned" });
      fetchData();
    } catch (error) {
      toast({ title: "Error", description: "Failed to update", variant: "destructive" });
    }
  };

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="loading-spinner" />
      </div>
    );
  }

  const tabs = [
    { id: "videos" as Tab, label: "Videos", icon: Video },
    { id: "students" as Tab, label: "Students", icon: Users },
    { id: "analytics" as Tab, label: "Analytics", icon: BarChart3 },
    { id: "settings" as Tab, label: "Settings", icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="glass-card border-b border-border/50 rounded-none sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center">
              <Shield className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-semibold text-foreground">Admin Panel</span>
          </div>
          <Button variant="ghost" size="sm" onClick={() => { signOut(); navigate("/auth"); }}>
            <LogOut className="w-4 h-4 mr-2" /> Logout
          </Button>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6">
        {/* Tabs */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          {tabs.map((tab) => (
            <Button
              key={tab.id}
              variant={activeTab === tab.id ? "default" : "outline"}
              onClick={() => setActiveTab(tab.id)}
              className="flex items-center gap-2"
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </Button>
          ))}
        </div>

        {/* Videos Tab */}
        {activeTab === "videos" && (
          <div className="space-y-6 animate-fade-in">
            <div className="glass-card p-6">
              <h3 className="text-lg font-semibold text-foreground mb-4">Add New Video</h3>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label>Title</Label>
                  <Input value={newVideo.title} onChange={(e) => setNewVideo({ ...newVideo, title: e.target.value })} placeholder="Video title" className="bg-input" />
                </div>
                <div>
                  <Label>YouTube URL</Label>
                  <Input value={newVideo.youtube_url} onChange={(e) => setNewVideo({ ...newVideo, youtube_url: e.target.value })} placeholder="https://youtube.com/watch?v=..." className="bg-input" />
                </div>
                <div className="md:col-span-2">
                  <Label>Description</Label>
                  <Textarea value={newVideo.description} onChange={(e) => setNewVideo({ ...newVideo, description: e.target.value })} placeholder="Video description" className="bg-input" />
                </div>
                <div>
                  <Label>Thumbnail (Upload from PC)</Label>
                  <Input type="file" accept="image/*" onChange={(e) => setThumbnailFile(e.target.files?.[0] || null)} className="bg-input" />
                </div>
              </div>
              <Button onClick={handleAddVideo} disabled={isSaving} className="mt-4 glow-button">
                {isSaving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Plus className="w-4 h-4 mr-2" />}
                Add Video
              </Button>
            </div>

            <div className="glass-card p-6">
              <h3 className="text-lg font-semibold text-foreground mb-4">Videos ({videos.length})</h3>
              <div className="space-y-3">
                {videos.map((video) => (
                  <div key={video.id} className="flex items-center justify-between p-4 bg-muted/30 rounded-xl">
                    <div>
                      <p className="font-medium text-foreground">{video.title}</p>
                      <p className="text-sm text-muted-foreground truncate max-w-md">{video.youtube_url}</p>
                    </div>
                    <Button variant="destructive" size="sm" onClick={() => handleDeleteVideo(video.id)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
                {videos.length === 0 && <p className="text-muted-foreground text-center py-8">No videos yet</p>}
              </div>
            </div>
          </div>
        )}

        {/* Students Tab */}
        {activeTab === "students" && (
          <div className="glass-card p-6 animate-fade-in">
            <h3 className="text-lg font-semibold text-foreground mb-4">Students ({students.length})</h3>
            <div className="space-y-3">
              {students.map((student) => (
                <div key={student.id} className={`flex items-center justify-between p-4 rounded-xl ${student.is_banned ? "bg-destructive/10" : "bg-muted/30"}`}>
                  <div>
                    <p className="font-medium text-foreground">{student.full_name} {student.is_banned && <span className="text-destructive">(Banned)</span>}</p>
                    <p className="text-sm text-muted-foreground">{student.phone_number} • Progress: {student.progress}%</p>
                  </div>
                  <Button variant={student.is_banned ? "outline" : "destructive"} size="sm" onClick={() => handleBanStudent(student.id, student.is_banned)}>
                    <Ban className="w-4 h-4 mr-1" />
                    {student.is_banned ? "Unban" : "Ban"}
                  </Button>
                </div>
              ))}
              {students.length === 0 && <p className="text-muted-foreground text-center py-8">No students yet</p>}
            </div>
          </div>
        )}

        {/* Analytics Tab */}
        {activeTab === "analytics" && (
          <div className="grid md:grid-cols-3 gap-4 animate-fade-in">
            <div className="stats-card">
              <p className="text-muted-foreground text-sm">Total Students</p>
              <p className="text-3xl font-bold text-foreground">{students.length}</p>
            </div>
            <div className="stats-card">
              <p className="text-muted-foreground text-sm">Total Videos</p>
              <p className="text-3xl font-bold text-foreground">{videos.length}</p>
            </div>
            <div className="stats-card">
              <p className="text-muted-foreground text-sm">Active Students</p>
              <p className="text-3xl font-bold text-foreground">{students.filter((s) => !s.is_banned).length}</p>
            </div>
          </div>
        )}

        {/* Settings Tab */}
        {activeTab === "settings" && (
          <div className="glass-card p-6 animate-fade-in">
            <h3 className="text-lg font-semibold text-foreground mb-4">Platform Settings</h3>
            <p className="text-muted-foreground">Settings options coming soon.</p>
          </div>
        )}
      </div>
    </div>
  );
}
