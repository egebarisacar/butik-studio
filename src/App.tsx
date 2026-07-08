import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthGuard } from "@/components/AuthGuard";
import { Layout } from "@/components/Layout";
import { ReloadPrompt } from "@/components/ReloadPrompt";
import { DashboardPage } from "@/pages/DashboardPage";
import { ProductsPage } from "@/pages/ProductsPage";
import { ProductFormPage } from "@/pages/ProductFormPage";
import { CategoriesPage } from "@/pages/CategoriesPage";
import { FiltersPage } from "@/pages/FiltersPage";
import { SortOptionsPage } from "@/pages/SortOptionsPage";
import { SiteContentPage } from "@/pages/SiteContentPage";
import { DesignPage } from "@/pages/DesignPage";
import { StoreSettingsPage } from "@/pages/StoreSettingsPage";
import { PublishPage } from "@/pages/PublishPage";
import { AnalyticsPage } from "@/pages/AnalyticsPage";

export function App() {
  return (
    <BrowserRouter>
      <AuthGuard>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<DashboardPage />} />
            <Route path="urunler" element={<ProductsPage />} />
            <Route path="urunler/yeni" element={<ProductFormPage />} />
            <Route path="urunler/:id" element={<ProductFormPage />} />
            <Route path="kategoriler" element={<CategoriesPage />} />
            <Route path="filtreler" element={<FiltersPage />} />
            <Route path="siralama" element={<SortOptionsPage />} />
            <Route path="icerik" element={<SiteContentPage />} />
            <Route path="ayarlar" element={<StoreSettingsPage />} />
            {/* /tema eski rotası Tasarım sayfasına yönlenir (ThemePage 10C.1 ile birleşti) */}
            <Route path="tema" element={<Navigate to="/tasarim" replace />} />
            <Route path="tasarim" element={<DesignPage />} />
            <Route path="yayinla" element={<PublishPage />} />
            <Route path="analiz" element={<AnalyticsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </AuthGuard>
      <ReloadPrompt />
    </BrowserRouter>
  );
}
