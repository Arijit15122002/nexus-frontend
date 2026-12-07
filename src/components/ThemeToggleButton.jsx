import { useDispatch, useSelector } from "react-redux";
import { Moon, Sun } from "lucide-react";
import { toggleTheme } from "../redux/slices/themeSlice";

export default function ThemeToggleButton() {
  const dispatch = useDispatch();

  const theme = useSelector(
    (state) => state.theme.theme
  );

  const isDark = theme === "dark";

  return (
    <button
      type="button"
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      onClick={() => dispatch(toggleTheme())}
      className="icon-button theme-toggle"
    >
      {isDark ? <Sun size={17} /> : <Moon size={17} />}
    </button>
  );
}
