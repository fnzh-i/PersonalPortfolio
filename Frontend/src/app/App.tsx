import SoundProvider from "./context/SoundProvider";
import ThemeProvider from "./context/ThemeProvider";
import { RouterProvider } from "react-router";
import { router } from "./Route";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";

function App() {
  const telemetryEnabled =
    import.meta.env.PROD &&
    !["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname);
  return (
    <>
      <ThemeProvider>
        <SoundProvider>
          <RouterProvider router={router} />
        </SoundProvider>
      </ThemeProvider>
      {telemetryEnabled && <Analytics />}
      {telemetryEnabled && <SpeedInsights />}
    </>
  );
}

export default App;
