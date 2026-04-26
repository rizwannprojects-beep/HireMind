import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { getPortfolioBySlug, type Portfolio } from "@/services/portfolio";
import { renderPortfolioHTML } from "@/lib/portfolioTemplate";

const PortfolioPublic = () => {
  const { slug = "" } = useParams();
  const [state, setState] = useState<{ loading: boolean; portfolio: Portfolio | null; error: string | null }>({
    loading: true, portfolio: null, error: null,
  });

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await getPortfolioBySlug(slug);
        if (!active) return;
        if (!data) setState({ loading: false, portfolio: null, error: "Portfolio not found." });
        else {
          setState({ loading: false, portfolio: data, error: null });
          document.title = `${data.full_name} — Portfolio`;
        }
      } catch (e) {
        if (!active) return;
        setState({ loading: false, portfolio: null, error: e instanceof Error ? e.message : "Error" });
      }
    })();
    return () => { active = false; };
  }, [slug]);

  if (state.loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }
  if (state.error || !state.portfolio) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background p-6 text-center">
        <h1 className="font-heading text-2xl">Portfolio not found</h1>
        <p className="text-muted-foreground">This portfolio doesn't exist or has been removed.</p>
        <Link to="/" className="text-primary underline">Go home</Link>
      </div>
    );
  }

  return (
    <iframe
      title={`${state.portfolio.full_name} portfolio`}
      srcDoc={renderPortfolioHTML(state.portfolio)}
      className="h-screen w-screen border-0"
    />
  );
};

export default PortfolioPublic;
