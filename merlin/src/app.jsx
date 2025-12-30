import { Router, Route } from "preact-router";
import ThreeDViewer from "./views/3dViewer";
import Chat from "./views/chat";
import Scene from "./views/scene";
import { AnimationProvider } from "./contexts/AnimationContext";

// Main chat view with 3D viewer
const MainView = () => (
  <AnimationProvider>
    <div className="flex h-screen w-full">
      {/* Left Column - Babylon.js Canvas */}
      <div className="w-1/3">
        <div
          className="h-full bg-black bg-opacity-30 backdrop-blur-sm overflow-hidden"
          style={{
            backgroundImage: 'url("/background2.png")',
            backgroundSize: "cover",
            backgroundPosition: "center",
            backgroundRepeat: "no-repeat",
          }}
        >
          <ThreeDViewer />
        </div>
      </div>

      {/* Right Column - Minecraft Chat Interface */}
      <div className="w-2/3 flex flex-col">
        <div className="h-full bg-stone-900 shadow-2xl overflow-hidden">
          <Chat />
        </div>
      </div>
    </div>
  </AnimationProvider>
);

export const App = () => {
  return (
    <Router>
      <Route path="/" component={MainView} />
      <Route path="/scene" component={Scene} />
    </Router>
  );
};

export default App;
