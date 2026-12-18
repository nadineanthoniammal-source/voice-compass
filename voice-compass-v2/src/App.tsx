import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import { Dashboard } from "./pages/Dashboard";
import { Navigate } from "react-router-dom";
import StudyHub from "./study/StudyHub";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const Private = ({ children }: { children: JSX.Element }) =>
  sessionStorage.getItem("eduvoice:name") ? children : <Navigate to="/" replace />;
const signedIn = (page: JSX.Element) => <Private>{page}</Private>;

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/dashboard" element={signedIn(<Dashboard />)} />
          <Route path="/study" element={signedIn(<StudyHub />)} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
