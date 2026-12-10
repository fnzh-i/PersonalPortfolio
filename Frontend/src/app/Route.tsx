/* Route configuration exports router data; page components live in their own modules. */
/* eslint-disable react-refresh/only-export-components */
import {
  Suspense,
  lazy,
  type ComponentType,
  type LazyExoticComponent,
} from "react";
import { createBrowserRouter } from "react-router";
import NotFound from "./features/undocumented/NotFound";
import Root from "./components/Root";
import LoadingScreen from "./components/LoadingScreen";
import Portfolio from "./components/Portfolio";
const FluidLab = import.meta.env.DEV ? lazy(() => import("./components/fluid/FluidLab")) : null;
const BitLab = import.meta.env.DEV ? lazy(() => import("./components/mascot/BitLab")) : null;
const About = lazy(() => import("./components/About"));
const Skills = lazy(() => import("./components/Skills"));
const TechStack = lazy(() => import("./components/TechStack"));
const Projects = lazy(() => import("./components/Projects"));
const ProjectDetails = lazy(() => import("./components/ProjectDetails"));
function page(Component: LazyExoticComponent<ComponentType>) {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <Component />
    </Suspense>
  );
}
export const router = createBrowserRouter([
  {
    path: "/",
    element: <Root />,
    children: [
      { index: true, element: <Portfolio /> },
      ...(FluidLab ? [{ path: "__fluid", element: page(FluidLab) }] : []),
      ...(BitLab ? [{ path: "__bit", element: page(BitLab) }] : []),
      { path: "about", element: page(About) },
      { path: "skills", element: page(Skills) },
      { path: "stack", element: page(TechStack) },
      { path: "projects", element: page(Projects) },
      { path: "projects/:id", element: page(ProjectDetails) },
      {
        path: "*",
        element: <NotFound />,
      },
    ],
  },
]);
