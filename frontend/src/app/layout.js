import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

export const metadata = {
  title: 'Nibashaloy | Direct Rentals & Post-Rental Billing in Bangladesh',
  description:
    'Discover verified rental flats in Dhaka, Khulna, and Chattogram with zero broker fees and transparent hybrid rent + utility invoicing.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col font-sans">
        <AuthProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </AuthProvider>
      </body>
    </html>
  );
}
