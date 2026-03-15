import { formatPrice } from '@/lib/utils';

export function PriceTag({ value, size = 'md' }: { value: number; size?: 'sm' | 'md' | 'lg' }) {
  const sizes = {
    sm: 'text-sm',
    md: 'text-lg font-semibold',
    lg: 'text-2xl font-bold',
  };

  return (
    <span className={`text-[#4ec9b0] ${sizes[size]}`}>
      {formatPrice(value)}
    </span>
  );
}
