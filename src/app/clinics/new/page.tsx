import { Card } from '@/components/ui/card';
import { AppHeader } from '@/features/identity/app-header';
import { StartClinicForm } from '@/features/identity/start-clinic-form';

export const metadata = { title: 'Start a clinic · OralLynk' };

export default function StartClinicPage() {
  return (
    <div className="bg-bg min-h-dvh">
      <AppHeader />
      <main className="mx-auto max-w-[560px] px-4 py-8">
        <p className="text-text-2 text-[11px] font-bold tracking-[1px] uppercase">
          OralLynk home
        </p>
        <h1 className="text-text mt-1 mb-2 text-[30px] leading-[1.15] font-extrabold">
          Start a clinic
        </h1>
        <p className="text-text-2 mb-6 text-sm">
          You become its Admin and account holder.
        </p>
        <Card>
          <StartClinicForm />
        </Card>
      </main>
    </div>
  );
}
