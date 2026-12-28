import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from './layouts/AppLayout';
import ExecutiveOverview from './pages/ExecutiveOverview';
import TerritoryExplorer from './pages/TerritoryExplorer';
import RegionalAnalysis from './pages/RegionalAnalysis';
import MarketPenetration from './pages/MarketPenetration';
import GeospatialMap from './pages/GeospatialMap';
import ExpansionOpportunity from './pages/ExpansionOpportunity';
import BusinessInsights from './pages/BusinessInsights';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<ExecutiveOverview />} />
          <Route path="/territories" element={<TerritoryExplorer />} />
          <Route path="/regional-analysis" element={<RegionalAnalysis />} />
          <Route path="/penetration" element={<MarketPenetration />} />
          <Route path="/geospatial-map" element={<GeospatialMap />} />
          <Route path="/expansion" element={<ExpansionOpportunity />} />
          <Route path="/insights" element={<BusinessInsights />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
