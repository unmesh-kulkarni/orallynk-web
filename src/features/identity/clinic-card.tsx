import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import type { MyClinic } from '@/features/identity/services/clinics';

// Manage and the branch buttons have no action until those screens are built.
export function ClinicCard({ clinic }: { clinic: MyClinic }) {
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-text pt-1 text-[17px] leading-tight font-extrabold">
          {clinic.name}
        </h3>
        <Button variant="quiet" wide={false} small>
          Manage
        </Button>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {clinic.isAdmin ? (
          <Badge tone="accent">Admin</Badge>
        ) : (
          <Badge tone="neutral">Staff</Badge>
        )}
        {clinic.isAccountHolder ? (
          <Badge tone="accent">Account holder</Badge>
        ) : null}
      </div>
      <p className="text-text-2 mt-5 mb-2 text-[11px] font-bold tracking-[1px] uppercase">
        Open dentalOS
      </p>
      <div className="flex flex-wrap gap-2">
        {clinic.branches.map((branch) => (
          <Button key={branch.id} wide={false} small>
            {branch.name}
          </Button>
        ))}
      </div>
    </Card>
  );
}
