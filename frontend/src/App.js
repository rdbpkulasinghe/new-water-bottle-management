import { BrowserRouter, Routes, Route } from "react-router-dom";

import Dashboard from "./pages/Dashboard";
import RawMaterials from "./pages/RawMaterials";
import ProductionIn from "./pages/ProductionIn";
import ProductionOut from "./pages/ProductionOut";
import FinishedGoods from "./pages/FinishedGoods";
import Distribution from "./pages/Distribution";
import Reports from "./pages/Reports";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/raw-materials" element={<RawMaterials />} />
        <Route path="/production_In" element={<ProductionIn />} />
        <Route path="/production_Out" element={<ProductionOut />} />
        <Route path="/finished-goods" element={<FinishedGoods />} />
        <Route path="/distribution" element={<Distribution />} />
        <Route path="/reports" element={<Reports />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
