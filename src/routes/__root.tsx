import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  createRootRouteWithContext,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { AudioEngine } from "@/components/audio-engine";
import { MiniPlayer } from "@/components/mini-player";
import { useLibrary } from "@/lib/audio-store";

function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center bg-background text-center">
      <div>
        <div className="text-5xl font-bold">404</div>
        <p className="mt-2 text-muted-foreground">Page not found</p>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "theme-color", content: "#000000" },
      { title: "Vibe — Offline Music" },
      { name: "description", content: "A clean, offline music player for your local library." },
    ],
    links: [{ rel: "stylesheet", href: appCss }],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFound,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const load = useLibrary((s) => s.load);
  const loaded = useLibrary((s) => s.loaded);

  useEffect(() => { load(); }, [load]);

  return (
    <QueryClientProvider client={queryClient}>
      <div className="relative mx-auto min-h-screen w-full max-w-[480px] bg-background">
        {loaded ? <Outlet /> : (
          <div className="grid min-h-screen place-items-center text-muted-foreground text-sm">
            Loading library…
          </div>
        )}
        <AudioEngine />
        <MiniPlayer />
      </div>
    </QueryClientProvider>
  );
}
