import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { ThemeProvider } from "@/hooks/useTheme";
import { AuthProvider } from "@/hooks/useAuth";
import { CmsAuthProvider } from "@/hooks/useCmsAuth";
import { lazy, Suspense, useEffect, Component, type ReactNode } from "react";

const AdminLayout = lazy(() => import("./views/admin/AdminLayout"));
const AdminLogin = lazy(() => import("./views/admin/AdminLogin"));
const Dashboard = lazy(() => import("./views/admin/Dashboard"));
const ArticlesList = lazy(() => import("./views/admin/ArticlesList"));
const ArticleEditor = lazy(() => import("./views/admin/ArticleEditor"));
const Categories = lazy(() => import("./views/admin/Categories"));
const Tags = lazy(() => import("./views/admin/Tags"));
const MediaLibrary = lazy(() => import("./views/admin/MediaLibrary"));
const UsersPage = lazy(() => import("./views/admin/Users"));
const AuthorsAdmin = lazy(() => import("./views/admin/Authors"));
const ReviewQueue = lazy(() => import("./views/admin/ReviewQueue"));
const RewardsLedger = lazy(() => import("./views/admin/RewardsLedger"));
const SiteSettings = lazy(() => import("./views/admin/SiteSettings"));
const HomepageCuration = lazy(() => import("./views/admin/HomepageCuration"));
const Newsletters = lazy(() => import("./views/admin/Newsletters"));
const CommentsModeration = lazy(() => import("./views/admin/CommentsModeration"));
const AdSlots = lazy(() => import("./views/admin/AdSlots"));
const Sitemap = lazy(() => import("./views/admin/Sitemap"));
const ContentCalendar = lazy(() => import("./views/admin/ContentCalendar"));
const SeriesAdmin = lazy(() => import("./views/admin/Series"));
const Jobs = lazy(() => import("./views/admin/Jobs"));
const NavigationMenus = lazy(() => import("./views/admin/NavigationMenus"));
const Redirects = lazy(() => import("./views/admin/Redirects"));
const Analytics = lazy(() => import("./views/admin/Analytics"));
const BreakingNews = lazy(() => import("./views/admin/BreakingNews"));
const SecuritySettings = lazy(() => import("./views/admin/SecuritySettings"));
const ContributorLayout = lazy(() => import("./views/contributor/ContributorLayout"));
const ContributorDashboard = lazy(() => import("./views/contributor/ContributorDashboard"));
const SubmitArticle = lazy(() => import("./views/contributor/SubmitArticle"));
const MySubmissions = lazy(() => import("./views/contributor/MySubmissions"));
const MyRewards = lazy(() => import("./views/contributor/MyRewards"));
const NotFound = lazy(() => import("./views/NotFound"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      refetchOnWindowFocus: false,
    },
  },
});

const PageLoader = () => (
  <div className="min-h-screen bg-gradient-to-br from-muted/40 via-background to-muted/30 flex items-center justify-center" aria-hidden="true">
    <div className="flex flex-col items-center gap-3">
      <div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
      <span className="text-xs text-muted-foreground">Loading CMS…</span>
    </div>
  </div>
);

interface ErrorBoundaryState { hasError: boolean; message: string }
class AdminErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }
  static getDerivedStateFromError(err: unknown): ErrorBoundaryState {
    return { hasError: true, message: err instanceof Error ? err.message : "An unexpected error occurred" };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-8 text-center">
          <div className="text-5xl">⚠️</div>
          <h1 className="text-xl font-bold">Something went wrong</h1>
          <p className="text-sm text-muted-foreground max-w-md">{this.state.message}</p>
          <button
            className="mt-2 rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground hover:opacity-90"
            onClick={() => { this.setState({ hasError: false, message: "" }); window.location.reload(); }}
          >
            Reload page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const ScrollToTop = () => {
  const { pathname, search } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [pathname, search]);

  return null;
};

const AppAdmin = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <AuthProvider>
        <CmsAuthProvider>
          <TooltipProvider>
            <Toaster />
            <Sonner position="bottom-right" />
            <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
              <ScrollToTop />
              <AdminErrorBoundary>
              <Suspense fallback={<PageLoader />}>
                <Routes>
                  <Route path="/admin/login" element={<AdminLogin />} />
                  <Route path="/admin" element={<AdminLayout />}>
                    <Route index element={<Dashboard />} />
                    <Route path="articles" element={<ArticlesList />} />
                    <Route path="articles/new" element={<ArticleEditor />} />
                    <Route path="articles/:id" element={<ArticleEditor />} />
                    <Route path="review" element={<ReviewQueue />} />
                    <Route path="rewards" element={<RewardsLedger />} />
                    <Route path="homepage" element={<HomepageCuration />} />
                    <Route path="newsletters" element={<Newsletters />} />
                    <Route path="comments" element={<CommentsModeration />} />
                    <Route path="ads" element={<AdSlots />} />
                    <Route path="sitemap" element={<Sitemap />} />
                    <Route path="calendar" element={<ContentCalendar />} />
                    <Route path="categories" element={<Categories />} />
                    <Route path="tags" element={<Tags />} />
                    <Route path="series" element={<SeriesAdmin />} />
                    <Route path="media" element={<MediaLibrary />} />
                    <Route path="authors" element={<AuthorsAdmin />} />
                    <Route path="users" element={<UsersPage />} />
                    <Route path="settings" element={<SiteSettings />} />
                    <Route path="jobs" element={<Jobs />} />
                    <Route path="navigation" element={<NavigationMenus />} />
                    <Route path="redirects" element={<Redirects />} />
                    <Route path="analytics" element={<Analytics />} />
                    <Route path="breaking" element={<BreakingNews />} />
                    <Route path="security" element={<SecuritySettings />} />
                  </Route>
                  <Route path="/contributor" element={<ContributorLayout />}>
                    <Route index element={<ContributorDashboard />} />
                    <Route path="submit" element={<SubmitArticle />} />
                    <Route path="submit/:id" element={<SubmitArticle />} />
                    <Route path="articles" element={<MySubmissions />} />
                    <Route path="rewards" element={<MyRewards />} />
                  </Route>
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
              </AdminErrorBoundary>
            </BrowserRouter>
          </TooltipProvider>
        </CmsAuthProvider>
      </AuthProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default AppAdmin;
