import { createBrowserRouter } from "react-router";
import Root from "./pages/Root";
import Dashboard from "./pages/Dashboard";
import Workers from "./pages/Workers";
import Policies from "./pages/Policies";
import Events from "./pages/Events";
import Claims from "./pages/Claims";
import NotFound from "./pages/NotFound";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: Root,
    children: [
      { index: true,           Component: Dashboard },
      { path: "workers",       Component: Workers   },
      { path: "policies",      Component: Policies  },
      { path: "events",        Component: Events    },
      { path: "claims",        Component: Claims    },
      { path: "*",             Component: NotFound  },
    ],
  },
]);
