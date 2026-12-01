import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { money, Plan, Trip } from '@/lib/api';

export default function BudgetVerdict({ trip, plan }: { trip: Trip; plan: Plan }) {
  const estimate = Object.values(plan.budget_breakdown).reduce((total, value) => total + value, 0);
  const over = !!trip.budget && estimate > trip.budget;
  return (
    <div className={'budget-verdict ' + (over ? 'budget-warning' : '')} role={over ? 'status' : undefined}>
      {over ? <AlertCircle size={20} /> : <CheckCircle2 size={20} />}
      <div>
        <strong>{over ? 'Estimate exceeds your budget cap' : 'Within your planned budget'}</strong>
        <p>
          <span className="mono">{money(estimate)}</span> group estimate ·{' '}
          <span className="mono">{money(estimate / trip.travelers)}</span> per traveler
          {trip.budget ? ` · Cap: ${money(trip.budget)}` : ''}.
          {over
            ? ` Adjust itinerary options or allow ${money(estimate - (trip.budget || 0))} more before booking.`
            : ' Includes reserve contingency; verify live provider pricing.'}
        </p>
      </div>
    </div>
  );
}
