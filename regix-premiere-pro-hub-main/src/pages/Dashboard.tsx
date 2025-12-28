import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { LoadingScreen } from "@/components/ui/LoadingScreen";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { LogOut, Play, Clock, BookOpen, Award, ChevronRight } from "lucide-react";

interface Video {
  id: string;
  title: string;
  description: string | null;
  youtube_url: string;
  thumbnail_url: string | null;
  order_index: number;
}

interface Student {
  progress: number;
  is_banned: boolean;
}

export default function Dashboard() {
  const [isLoading, setIsLoading] = useState(true);
  const [showContent, setShowContent] = useState(false);
  const [videos, setVideos] = useState<Video[]>([]);
  const [student, setStudent] = useState<Student | null>(null);
  const [activeVideo, setActiveVideo] = useState<Video | null>(null);

  const { user, signOut, isAdmin } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    if (!user) {
      navigate("/auth");
      return;
    }

    if (isAdmin) {
      navigate("/admin");
      return;
    }

    fetchData();
  }, [user, isAdmin, navigate]);

  const fetchData = async () => {
    try {
      // Fetch videos
      const { data: videosData, error: videosError } = await supabase
        .from("videos")
        .select("*")
        .eq("is_published", true)
        .order("order_index", { ascending: true });

      if (videosError) throw videosError;
      setVideos(videosData || []);
      if (videosData && videosData.length > 0) {
        setActiveVideo(videosData[0]);
      }

      // Fetch student data
      const { data: studentData, error: studentError } = await supabase
        .from("students")
        .select("progress, is_banned")
        .eq("user_id", user?.id)
        .maybeSingle();

      if (studentError) throw studentError;
      
      if (studentData?.is_banned) {
        toast({
          title: "Account Banned",
          description: "Your account has been suspended. Please contact support.",
          variant: "destructive",
        });
        await signOut();
        navigate("/auth");
        return;
      }

      setStudent(studentData);
    } catch (error) {
      console.error("Error fetching data:", error);
      toast({
        title: "Error",
        description: "Failed to load content. Please refresh the page.",
        variant: "destructive",
      });
    }
  };

  const handleLoadingComplete = () => {
    setIsLoading(false);
    setTimeout(() => setShowContent(true), 100);
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/auth");
  };

  const getYouTubeEmbedUrl = (url: string) => {
    const videoId = url.match(/(?:youtu\.be\/|youtube\.com(?:\/embed\/|\/v\/|\/watch\?v=|\/watch\?.+&v=))([\w-]{11})/)?.[1];
    return videoId ? `https://www.youtube.com/embed/${videoId}` : "";
  };

  const getYouTubeThumbnail = (url: string) => {
    const videoId = url.match(/(?:youtu\.be\/|youtube\.com(?:\/embed\/|\/v\/|\/watch\?v=|\/watch\?.+&v=))([\w-]{11})/)?.[1];
    return videoId ? `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg` : "";
  };

  if (isLoading) {
    return <LoadingScreen onComplete={handleLoadingComplete} />;
  }

  return (
    <div className={`min-h-screen bg-background transition-opacity duration-500 ${showContent ? "opacity-100" : "opacity-0"}`}>
      {/* Header */}
      <header className="sticky top-0 z-50 glass-card border-b border-border/50 rounded-none">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center">
              <span className="text-lg font-bold text-primary-foreground">R</span>
            </div>
            <div>
              <h1 className="text-lg font-semibold text-foreground">Regix Academy</h1>
              <p className="text-xs text-muted-foreground">Premiere Pro Mastery</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-2 text-sm text-muted-foreground">
              <Award className="w-4 h-4 text-primary" />
              <span>Progress: {student?.progress || 0}%</span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleSignOut}
              className="text-muted-foreground hover:text-foreground"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Course Header */}
        <div className="mb-8 animate-fade-in-up">
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-2">
            Adobe Premiere Pro
          </h2>
          <p className="text-muted-foreground text-lg">
            Master professional video editing from scratch
          </p>
          <div className="flex flex-wrap items-center gap-4 mt-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <BookOpen className="w-4 h-4" />
              <span>{videos.length} Lessons</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Clock className="w-4 h-4" />
              <span>Self-paced Learning</span>
            </div>
          </div>
        </div>

        {videos.length === 0 ? (
          <div className="glass-card p-12 text-center">
            <BookOpen className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-xl font-semibold text-foreground mb-2">Coming Soon</h3>
            <p className="text-muted-foreground">
              Course content is being prepared. Check back soon!
            </p>
          </div>
        ) : (
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Video Player */}
            <div className="lg:col-span-2 space-y-4 animate-fade-in-up" style={{ animationDelay: "0.1s" }}>
              {activeVideo && (
                <>
                  <div className="glass-card overflow-hidden">
                    <div className="aspect-video">
                      <iframe
                        src={getYouTubeEmbedUrl(activeVideo.youtube_url)}
                        title={activeVideo.title}
                        className="w-full h-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  </div>
                  <div className="glass-card p-6">
                    <h3 className="text-xl font-semibold text-foreground mb-2">
                      {activeVideo.title}
                    </h3>
                    {activeVideo.description && (
                      <p className="text-muted-foreground">{activeVideo.description}</p>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Video List */}
            <div className="space-y-3 animate-fade-in-up" style={{ animationDelay: "0.2s" }}>
              <h3 className="text-lg font-semibold text-foreground mb-4">Course Content</h3>
              <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2">
                {videos.map((video, index) => (
                  <button
                    key={video.id}
                    onClick={() => setActiveVideo(video)}
                    className={`w-full video-card glass-card p-4 flex items-center gap-4 text-left transition-all ${
                      activeVideo?.id === video.id
                        ? "border-primary ring-2 ring-primary/20"
                        : "hover:border-primary/50"
                    }`}
                  >
                    <div className="relative flex-shrink-0 w-24 h-16 rounded-lg overflow-hidden bg-muted">
                      <img
                        src={video.thumbnail_url || getYouTubeThumbnail(video.youtube_url)}
                        alt={video.title}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = getYouTubeThumbnail(video.youtube_url);
                        }}
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-background/40">
                        <Play className="w-6 h-6 text-foreground" />
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">
                        {index + 1}. {video.title}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
