import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthGuard } from "@/components/AuthGuard";
import { Layout } from "@/components/Layout";
import { DashboardPage } from "@/pages/DashboardPage";
import { ProductsPage } from "@/pages/ProductsPage";
import { ProductFormPage } from "@/pages/ProductFormPage";
import { CategoriesPage } from "@/pages/CategoriesPage";
import { FiltersPage } from "@/pages/FiltersPage";
import { SortOptionsPage } from "@/pages/SortOptionsPage";
import { SiteContentPage } from "@/pages/SiteContentPage";
import { ThemePage } from "@/pages/ThemePage";
import { PublishPage } from "@/pages/PublishPage";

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
            <Route path="tasarim" element={<ThemePage />} />
            <Route path="yayinla" element={<PublishPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </AuthGuard>
    </BrowserRouter>
  );
}
