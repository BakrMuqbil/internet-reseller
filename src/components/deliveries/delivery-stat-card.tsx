import Icon, { type IconName } from '@/components/deliveries/delivery-icon';
import { UI_CLASSES } from '@/components/deliveries/styles';

type StatType = 'total' | 'posted' | 'amount';

const STAT_STYLES: Record<StatType, { icon: string; number: string }> = {
  total: { icon: 'bg-blue-50 text-blue-600', number: 'text-slate-900' },
  posted: { icon: 'bg-emerald-50 text-emerald-600', number: 'text-emerald-600' },
  amount: { icon: 'bg-orange-50 text-orange-600', number: 'text-orange-600' },
};

export default function DeliveryStatCard({
  title,
  value,
  type,
}: {
  title: string;
  value: string | number;
  type: StatType;
}) {
  const iconByType: Record<StatType, IconName> = {
    total: 'delivery',
    posted: 'check',
    amount: 'money',
  };

  return (
    <div className={`${UI_CLASSES.card} p-3.5 sm:p-5`}>
      <div className="flex items-center justify-between gap-1">
        <p className="text-[11px] font-semibold text-slate-500 sm:text-sm">
          {title}
        </p>
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${STAT_STYLES[type].icon}`}
        >
          <Icon name={iconByType[type]} />
        </span>
      </div>
      <p
        className={`mt-2 break-words text-xl font-extrabold tabular-nums sm:text-2xl ${STAT_STYLES[type].number}`}
      >
        {value}
      </p>
    </div>
  );
};
