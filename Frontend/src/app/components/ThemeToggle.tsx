import { useTheme, type ThemePreference } from "../context/theme";
export default function ThemeToggle() {
  const { preference, setPreference } = useTheme();
  return (
    <label className="theme-control">
      <span className="sr-only">Appearance</span>
      <span aria-hidden="true">◐</span>
      <select
        aria-label="Appearance"
        value={preference}
        onChange={(e) => setPreference(e.target.value as ThemePreference)}
      >
        <option value="system">System</option>
        <option value="light">Light</option>
        <option value="dark">Dark</option>
      </select>
    </label>
  );
}
