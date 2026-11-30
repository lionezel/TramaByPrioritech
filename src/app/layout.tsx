import type { Metadata } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { MaintenanceProvider } from '@/context/MaintenanceContext';
import { Navbar } from '@/components/Navbar';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-jakarta',
});

export const metadata: Metadata = {
  title: 'R5 Textil — Todo sobre tus Máquinas, Aceites, Alertas y QR',
  description:
    'App de gestión de maquinaria textil estilo R5: control de vencimientos de aceite, mantenimiento preventivo, guantera técnica digital y reportes QR por WhatsApp.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={jakarta.variable}>
      <body className="min-h-screen bg-[#F4F6FB] text-[#0F172A] font-sans antialiased selection:bg-[#5B21B6] selection:text-white">
        <MaintenanceProvider>
          <Navbar />
          <main className="pb-20">{children}</main>
        </MaintenanceProvider>
      </body>
    </html>
  );
}
