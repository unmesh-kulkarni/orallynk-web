import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

const comingLater = [
  { name: 'consultantOS', about: 'For consultants and visiting specialists' },
  { name: 'labOS', about: 'For dental labs: orders, cases, delivery' },
];

// Open, Preview and Join waiting list have no action until those products are built.
export function AppsSection() {
  return (
    <div className="grid gap-3.5 sm:grid-cols-2 md:grid-cols-3">
      <Card>
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-text text-[17px] font-extrabold">dentalOS</h3>
          <Badge tone="good">Available</Badge>
        </div>
        <p className="text-text-2 mt-2 text-[13px]">
          Clinic software: patients, chairs, treatment, money
        </p>
        <div className="mt-3">
          <Button wide={false} small>
            Open
          </Button>
        </div>
      </Card>
      {comingLater.map((app) => (
        <Card key={app.name} muted>
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-text-2 text-[17px] font-extrabold">
              {app.name}
            </h3>
            <Badge tone="neutral">Coming later</Badge>
          </div>
          <p className="text-text-3 mt-2 text-[13px]">{app.about}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button variant="quiet" wide={false} small>
              Preview
            </Button>
            <button
              type="button"
              className="text-accent-strong px-1 text-[12px] font-bold"
            >
              Join waiting list
            </button>
          </div>
        </Card>
      ))}
    </div>
  );
}
