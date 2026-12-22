import FluidText from "./fluid/FluidText";
import { TAGLINE } from "../features/undocumented/config";
import { Link } from "react-router";
import { navigation } from "./data/navigation";
export default function Footer() {
  return (
    <footer className="site-footer container" data-bit-context="footer">
      <div className="footer-identity">
        <Link className="wordmark" to="/">
          FN.SH
        </Link>
        <p>
          Evert Matthew Matias
          <br />
          <span>Full Stack Software Engineer</span>
        </p>
      </div>
      <nav aria-label="Footer navigation">
        {navigation.map(([name, path]) => (
          <Link key={path} to={path}>
            {name}
          </Link>
        ))}
      </nav>
      <FluidText as="p" mode="block" className="footer-tagline">{TAGLINE}</FluidText>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} FN.SH</span>
        <span>MAKATI, PHILIPPINES</span>
        <a href="#top">Back to top ↑</a>
      </div>
    </footer>
  );
}
