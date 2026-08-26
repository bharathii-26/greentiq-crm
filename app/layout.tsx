import './globals.css';
import { Providers } from '@/components/providers';
export const metadata={title:'Greentiq CRM Dashboard',description:'Advanced customer relationship management dashboard'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en" suppressHydrationWarning><body><Providers>{children}</Providers></body></html>}
