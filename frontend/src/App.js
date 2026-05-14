import { BrowserRouter, Routes, Route } from "react-router-dom";

import Dashboard from "./pages/Dashboard";
import RawMaterials from "./pages/RawMaterials";
import Production from "./pages/Production";
import FinishedGoods from "./pages/FinishedGoods";
import Distribution from "./pages/Distribution";
import Reports from "./pages/Reports";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/raw-materials" element={<RawMaterials />} />
        <Route path="/production" element={<Production />} />
        <Route path="/finished-goods" element={<FinishedGoods />} />
        <Route path="/distribution" element={<Distribution />} />
        <Route path="/reports" element={<Reports />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
