import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { InstallPrompt } from "./components/InstallPrompt";
import Home from "./pages/Home";
import Projects from "./pages/Projects";
import ProjectDetail from "./pages/ProjectDetail";
import NewProject from "./pages/NewProject";
import Extractions from "./pages/Extractions";
import Generations from "./pages/Generations";
import Templates from "./pages/Templates";
import Chat from "./pages/Chat";
import VoiceRecognition from "./pages/VoiceRecognition";
import ImageRecognition from "./pages/ImageRecognition";
import Export from "./pages/Export";
import Analytics from "./pages/Analytics";
import SentimentAnalysis from "./pages/SentimentAnalysis";
import WebIntegrations from "./pages/WebIntegrations";
import WebAutomations from "./pages/WebAutomations";
import Diagnostics from "./pages/Diagnostics";
import SeoAnalysis from "./pages/SeoAnalysis";
import RankTracking from "./pages/RankTracking";
import SiteAudit from "./pages/SiteAudit";
import CompetitorAnalysis from "./pages/CompetitorAnalysis";
import BacklinkAnalysis from "./pages/BacklinkAnalysis";
import ContentAnalyzer from './pages/ContentAnalyzer';
import AIWritingAssistant from './pages/AIWritingAssistant';
import ContentBriefGenerator from './pages/ContentBriefGenerator';
import CreatorPanel from "./pages/CreatorPanel";
import Favorites from "./pages/Favorites";
import Shared from "./pages/Shared";
import Alerts from "./pages/Alerts";
import ActivityHistory from "./pages/ActivityHistory";
import Dashboard from "./pages/Dashboard";
import NoaBot from "./pages/NoaBot";
import Deployment from "./pages/Deployment";

function Router() {
  return (
    <Switch>
      <Route path={"/"} component={Home} />
      <Route path={"/projects"} component={Projects} />
      <Route path={"/projects/new"} component={NewProject} />
      <Route path={"/projects/:id"} component={ProjectDetail} />
      <Route path={"/extractions"} component={Extractions} />
      <Route path={"/generations"} component={Generations} />
      <Route path={"/templates"} component={Templates} />
      <Route path={"/chat"} component={Chat} />
      <Route path={"/voice"} component={VoiceRecognition} />
      <Route path={"/image"} component={ImageRecognition} />
      <Route path={"/export"} component={Export} />
      <Route path={"/analytics"} component={Analytics} />
      <Route path={"/sentiment"} component={SentimentAnalysis} />
      <Route path={"/integrations"} component={WebIntegrations} />
      <Route path={"/automations"} component={WebAutomations} />
      <Route path={"/diagnostics"} component={Diagnostics} />
      <Route path={"/seo-analysis"} component={SeoAnalysis} />
      <Route path={"/rank-tracking"} component={RankTracking} />
      <Route path={"/site-audit"} component={SiteAudit} />
      <Route path={"/competitor-analysis"} component={CompetitorAnalysis} />
       <Route path={"/backlink-analysis"} component={BacklinkAnalysis} />
      <Route path={"/content-analyzer"} component={ContentAnalyzer} />
      <Route path={"/ai-writing-assistant"} component={AIWritingAssistant} />
      <Route path={"/content-brief-generator"} component={ContentBriefGenerator} />
      <Route path={"/creator-panel"} component={CreatorPanel} />
      <Route path={"/favorites"} component={Favorites} />
      <Route path={"/dashboard"} component={Dashboard} />
      <Route path={"/alerts"} component={Alerts} />
      <Route path={"/shared"} component={Shared} />
      <Route path={"/activity-history"} component={ActivityHistory} />
      <Route path={"/noabot"} component={NoaBot} />
      <Route path={"/deployment"} component={Deployment} />
      <Route path={"/404"} component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider
        defaultTheme="light"
      >
        <TooltipProvider>
          <Toaster />
          <Router />
          <InstallPrompt />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
