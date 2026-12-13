import { Button } from '@/components/ui/button';
import { Lockup } from '@/components/ui/lockup';
import { SignOutButton } from '@/features/auth/sign-out-button';

export function AppHeader() {
  return (
    <header className="border-border sticky top-0 z-10 flex items-center justify-between gap-3 border-b bg-white/85 px-5 py-3.5 backdrop-blur-[14px] dark:bg-black/40">
      <Lockup />
      <div className="flex items-start gap-2">
        {/* No action until the Account page is built. */}
        <Button variant="quiet" wide={false} small>
          Account
        </Button>
        <SignOutButton />
      </div>
    </header>
  );
}
