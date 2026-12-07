/* Route configuration exports router data; page components live in their own modules. */
/* eslint-disable react-refresh/only-export-components */
import {
  Suspense,
  lazy,
  type ComponentType,
  type LazyExoticComponent,
} from "react";
import { createBrowserRouter, Link } from "react-router";
import Root from "./components/Root";
import LoadingScreen from "./components/LoadingScreen";
import Portfolio from "./components/Portfolio";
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
      ...(BitLab ? [{ path: "__bit", element: page(BitLab) }] : []),
      { path: "about", element: page(About) },
      { path: "skills", element: page(Skills) },
      { path: "stack", element: page(TechStack) },
      { path: "projects", element: page(Projects) },
      { path: "projects/:id", element: page(ProjectDetails) },
      {
        path: "*",
        element: (
          <div className="container page-heading">
            <p className="eyebrow">404 / Page not found</p>
            <h1>Lost in the system.</h1>
            <div className="bit-404-anchor" data-bit-anchor="404" aria-hidden="true"/>
            <Link className="button" to="/">
              Return home ↗
            </Link>
          </div>
        ),
      },
    ],
  },
]);
