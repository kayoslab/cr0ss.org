import Link from 'next/link';
import {
  SidebarProvider,
  SidebarInset,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/dashboard/app-sidebar';
import { MobileMarketingNav } from '@/components/dashboard/mobile-marketing-nav';
import { Separator } from '@/components/ui/separator';
import { ThemeToggle } from '@/components/theme-toggle';

const marketingLinks = [
  { href: '/', label: 'Home' },
  { href: '/blog', label: 'Blog' },
  { href: '/portfolio', label: 'Portfolio' },
  { href: '/coffee', label: 'Coffee' },
  { href: '/page/contact', label: 'Contact' },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className='border-rule/80 bg-background/85 sticky top-0 z-30 flex h-16 shrink-0 items-center gap-2 border-b px-4 backdrop-blur-xl md:px-6'>
          <SidebarTrigger className='-ml-1' />
          <Separator orientation='vertical' className='mr-2 h-4' />
          <Link href='/' className='text-foreground text-sm font-semibold'>
            cr0ss.org
          </Link>
          <nav className='ml-6 hidden items-center gap-6 lg:flex'>
            {marketingLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className='text-muted-foreground hover:text-foreground text-sm font-medium transition-colors'
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <div className='ml-auto flex items-center gap-2'>
            <ThemeToggle />
            <MobileMarketingNav links={marketingLinks} />
          </div>
        </header>
        <div className='flex flex-1 flex-col gap-6 p-4 md:p-6'>{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
