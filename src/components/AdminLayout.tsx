import { Outlet } from 'react-router-dom';
import AdminSidebar from './AdminSidebar';
import { useIsMobile } from '@/hooks/use-mobile';

export default function AdminLayout() {
  const isMobile = useIsMobile();

  return (
    <div className="min-h-screen bg-background">
      <AdminSidebar />
      <main className={isMobile ? 'pt-14' : 'pl-60 transition-all duration-300'}>
        <div className={isMobile ? 'p-4' : 'p-8'}>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
