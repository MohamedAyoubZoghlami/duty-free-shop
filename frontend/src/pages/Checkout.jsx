import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useCart } from '@/hooks/useCart';
import { useCurrency } from '@/context/CurrencyContext';
import { useLanguage } from '@/context/LanguageContext';
import { useAuth } from '@/context/AuthContext';
import { reservationsApi, productsApi, flightsApi } from '@/services/api';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  ArrowRight, ArrowLeft, Loader2, CheckCircle2, AlertCircle, Info, UserCircle2,
} from '@/components/icons';

// Same list the backend enforces — keep in sync with reservationController.REQUIRED_PROFILE_FIELDS.
const REQUIRED_PROFILE_FIELDS = ['phone_number', 'passport_number', 'nationality', 'date_of_birth'];
function profileMissingFields(user) {
  if (!user) return REQUIRED_PROFILE_FIELDS;
  return REQUIRED_PROFILE_FIELDS.filter((k) => {
    const v = user[k];
    return v === null || v === undefined || String(v).trim() === '';
  });
}

const today = new Date().toISOString().split('T')[0];
const MAX_BOOKING_DAYS_AHEAD = 10;
const maxBookingDate = (() => {
  const d = new Date();
  d.setDate(d.getDate() + MAX_BOOKING_DAYS_AHEAD);
  return d.toISOString().split('T')[0];
})();

const schema = z.object({
  flightDirection: z.enum(['departure', 'arrival']),
  flightNumber: z.string().min(3, 'Enter a valid flight number (e.g. TU401)').toUpperCase(),
  destination: z.string().min(2, 'Enter destination / origin'),
  departureDate: z.string()
    .refine((d) => d >= today, { message: 'Date must be today or in the future' })
    .refine((d) => d <= maxBookingDate, {
      message: `Flight must depart within the next ${MAX_BOOKING_DAYS_AHEAD} days.`,
    }),
  departureTime: z.string().min(1, 'Enter the flight time'),
  notes: z.string().optional(),
});

const DESTINATIONS = {
  'France': ['Paris CDG', 'Paris ORY', 'Lyon (LYS)', 'Marseille (MRS)', 'Nice (NCE)', 'Bordeaux (BOD)', 'Nantes (NTE)', 'Strasbourg (SXB)', 'Toulouse (TLS)', 'Montpellier (MPL)'],
  'Germany':    ['Francfort (FRA)', 'Munich (MUC)', 'Berlin (BER)', 'Düsseldorf (DUS)', 'Cologne (CGN)', 'Hambourg (HAM)'],
  'Italy':      ['Rome (FCO)', 'Milan (MXP)', 'Milan (BGY)', 'Bologne (BLQ)', 'Turin (TRN)'],
  'UK':         ['Londres LHR', 'Londres LGW', 'Manchester (MAN)'],
  'Benelux / Switzerland': ['Bruxelles (BRU)', 'Genève (GVA)', 'Zurich (ZRH)', 'Amsterdam (AMS)'],
  'Spain / Portugal':      ['Madrid (MAD)', 'Barcelone (BCN)', 'Lisbonne (LIS)'],
  'Turkey':                ['Istanbul (IST)', 'Istanbul (SAW)'],
  'Middle East':           ['Doha (DOH)', 'Dubai (DXB)', 'Abu Dhabi (AUH)', 'Riyad (RUH)', 'Jeddah (JED)', 'Amman (AMM)', 'Beyrouth (BEY)'],
  'North Africa':          ['Casablanca (CMN)', 'Alger (ALG)', 'Tripoli (TIP)', 'Le Caire (CAI)'],
  'Tunisia (domestic)':    ['Djerba (DJE)', 'Sfax (SFA)', 'Monastir (MIR)', 'Tozeur (TOE)'],
  'Other':                 ['Montréal (YUL)', 'Vienne (VIE)', 'Copenhague (CPH)', 'Luxembourg (LUX)'],
};

export default function Checkout() {
  const { format } = useCurrency();
  const { t } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { items, clearCart, total } = useCart();
  const missingFields = profileMissingFields(user);
  const profileIncomplete = missingFields.length > 0;

  const productIds = [...new Set(items.map((i) => i.productId || i.product_id).filter(Boolean))];

  const { data: productsMap = {}, isLoading } = useQuery({
    queryKey: ['cart-products-checkout', productIds],
    queryFn: async () => {
      if (productIds.length === 0) return {};
      const responses = await Promise.all(productIds.map((id) => productsApi.getById(id)));
      const map = {};
      responses.forEach((r) => {
        const p = r.data?.product;
        if (p) map[p.id] = p;
      });
      return map;
    },
    enabled: productIds.length > 0,
  });

  const {
    register, handleSubmit, watch, setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { flightDirection: 'departure' },
  });

  const flightDirection = watch('flightDirection', 'departure');
  const isDeparture = flightDirection === 'departure';
  const watchedFlightNumber = watch('flightNumber');
  const watchedDate = watch('departureDate');

  const [flightCheck, setFlightCheck] = useState({ status: 'idle' });

  const handleFlightBlur = async () => {
    const fn = (watchedFlightNumber || '').trim().toUpperCase();
    const date = watchedDate;
    if (!fn || !date) { setFlightCheck({ status: 'idle' }); return; }
    if (date !== today) { setFlightCheck({ status: 'idle' }); return; }
    setFlightCheck({ status: 'checking' });
    try {
      const { data } = await flightsApi.verify({ flightNumber: fn, direction: flightDirection, date });
      setFlightCheck(data);
    } catch {
      setFlightCheck({ status: 'unavailable' });
    }
  };

  const onSubmit = async (data) => {
    try {
      const payload = {
        items: items.map((i) => ({
          productId: i.productId || i.product_id,
          quantity: i.quantity,
        })),
        flightNumber: data.flightNumber,
        departureDate: data.departureDate,
        departureTime: data.departureTime,
        flightDirection: data.flightDirection,
        destination: data.destination,
        notes: data.notes || undefined,
      };
      const res = await reservationsApi.create(payload);
      const reservationId = res.data?.reservation?.id || res.data?.id;
      clearCart();
      if (reservationId) {
        navigate(`/reservations/${reservationId}/confirmation`);
      } else {
        toast.success('Reservation confirmed');
        navigate('/reservations');
      }
    } catch (err) {
      // Server-side guard fired — push the user to /profile to complete it.
      if (err.response?.data?.code === 'PROFILE_INCOMPLETE') {
        toast.error(err.response.data.error);
        navigate('/profile');
        return;
      }
      const msg = err.response?.data?.error || 'Reservation failed. Please try again.';
      setError('root', { message: msg });
      toast.error(msg);
    }
  };

  if (items.length === 0) {
    return (
      <div className="page-container py-16 text-center">
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">{t('checkout_browseEmpty')}</p>
        <Link to="/products"><Button variant="primary">{t('checkout_browseProducts')}</Button></Link>
      </div>
    );
  }

  // Block reservation until the user's profile has all the identification fields
  // the duty-free counter will need at pickup.
  if (profileIncomplete) {
    const labels = {
      phone_number:    t('profile_phone'),
      passport_number: t('profile_passport'),
      nationality:     t('profile_nationality'),
      date_of_birth:   t('profile_dob'),
    };
    return (
      <div className="page-container py-12 max-w-2xl">
        <div className="mb-6 pb-5 border-b border-gray-200 dark:border-gray-800">
          <h1 className="page-title">{t('checkout_title')}</h1>
          <p className="page-subtitle">{t('checkout_subtitle')}</p>
        </div>
        <div className="card p-6 sm:p-8 text-center">
          <UserCircle2 className="w-12 h-12 text-amber-500 mx-auto mb-3" strokeWidth={1.5} />
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            {t('checkout_profileIncompleteTitle')}
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 max-w-md mx-auto">
            {t('checkout_profileIncompleteBody')}
          </p>
          <ul className="inline-block text-left mt-5 mb-6 space-y-1">
            {missingFields.map((f) => (
              <li key={f} className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                {labels[f] || f}
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2 justify-center">
            <Link to="/profile">
              <Button variant="primary">{t('checkout_completeProfile')} <ArrowRight className="w-3.5 h-3.5" /></Button>
            </Link>
            <Link to="/cart">
              <Button variant="secondary"><ArrowLeft className="w-3.5 h-3.5" /> {t('checkout_backToCart')}</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container py-8 max-w-5xl">
      <div className="mb-6 pb-5 border-b border-gray-200 dark:border-gray-800">
        <h1 className="page-title">{t('checkout_title')}</h1>
        <p className="page-subtitle">{t('checkout_subtitle')}</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="grid md:grid-cols-5 gap-6">
          {/* Left: form */}
          <div className="md:col-span-3 space-y-5">
            {errors.root && (
              <div className="flex gap-2 p-3 rounded-md bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-900/30 text-red-800 dark:text-red-300">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <p className="text-sm">{errors.root.message}</p>
              </div>
            )}

            <div className="card p-5 space-y-5">
              <div>
                <h2 className="section-title">{t('checkout_flightInfo')}</h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  {t('checkout_flightInfoSub')}
                </p>
              </div>

              {/* Direction radio cards */}
              <div>
                <p className="text-[11px] uppercase tracking-wider font-semibold text-gray-500 mb-2">{t('checkout_direction')}</p>
                <div className="grid grid-cols-2 gap-2">
                  <label className={`flex items-center gap-2 border rounded-md px-3 py-2.5 cursor-pointer transition-colors ${
                    isDeparture
                      ? 'border-primary-800 bg-primary-50 dark:bg-primary-900/20'
                      : 'border-gray-300 dark:border-gray-700 hover:border-gray-400'
                  }`}>
                    <input type="radio" value="departure" className="accent-primary-800" {...register('flightDirection')} />
                    <div>
                      <p className="text-sm font-medium text-gray-900 dark:text-white leading-tight">{t('checkout_departure')}</p>
                      <p className="text-[11px] text-gray-500">{t('checkout_outboundFromTun')}</p>
                    </div>
                  </label>
                  <label className={`flex items-center gap-2 border rounded-md px-3 py-2.5 cursor-pointer transition-colors ${
                    !isDeparture
                      ? 'border-primary-800 bg-primary-50 dark:bg-primary-900/20'
                      : 'border-gray-300 dark:border-gray-700 hover:border-gray-400'
                  }`}>
                    <input type="radio" value="arrival" className="accent-primary-800" {...register('flightDirection')} />
                    <div>
                      <p className="text-sm font-medium text-gray-900 dark:text-white leading-tight">{t('checkout_arrival')}</p>
                      <p className="text-[11px] text-gray-500">{t('checkout_inboundToTun')}</p>
                    </div>
                  </label>
                </div>
              </div>

              {/* Destination select */}
              <div>
                <label className="text-[11px] uppercase tracking-wider font-semibold text-gray-500">
                  {isDeparture ? t('checkout_destination') : t('checkout_origin')}
                </label>
                <select className="input-base mt-1" {...register('destination')}>
                  <option value="">{t('checkout_select')}</option>
                  {Object.entries(DESTINATIONS).map(([region, list]) => (
                    <optgroup key={region} label={region}>
                      {list.map((d) => <option key={d} value={d}>{d}</option>)}
                    </optgroup>
                  ))}
                </select>
                {errors.destination && <p className="text-xs text-red-600 mt-1">{errors.destination.message}</p>}
              </div>

              {/* Flight number with live verify */}
              <div>
                <Input
                  label={t('reservation_flightNumber')}
                  placeholder="e.g. TU401"
                  error={errors.flightNumber?.message}
                  helper={t('checkout_flightHelper')}
                  {...register('flightNumber', { onBlur: handleFlightBlur })}
                />
                {flightCheck.status === 'checking' && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs text-gray-500">
                    <Loader2 className="w-3 h-3 animate-spin" /> {t('checkout_checkingOaca')}
                  </p>
                )}
                {flightCheck.status === 'verified' && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" /> {t('checkout_verified')} — {flightCheck.match?.airline?.trim()} · {flightCheck.match?.time} → {flightCheck.match?.direction}
                  </p>
                )}
                {flightCheck.status === 'not_found' && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs text-red-700 dark:text-red-400">
                    <AlertCircle className="w-3.5 h-3.5" /> {t('checkout_notInSchedule')}
                  </p>
                )}
                {flightCheck.status === 'unavailable' && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-400">
                    <Info className="w-3.5 h-3.5" /> {t('checkout_verifyUnavailable')}
                  </p>
                )}
              </div>

              {/* Date + time */}
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label={t('reservation_departureDate')}
                  type="date"
                  min={today}
                  max={maxBookingDate}
                  helper={t('checkout_withinXdays').replace('{n}', MAX_BOOKING_DAYS_AHEAD)}
                  error={errors.departureDate?.message}
                  {...register('departureDate')}
                />
                <Input
                  label={t('checkout_departureTime')}
                  type="time"
                  helper={t('checkout_localTimeTun')}
                  error={errors.departureTime?.message}
                  {...register('departureTime')}
                />
              </div>

              <Input
                label={t('checkout_notesOptional')}
                placeholder={t('checkout_notesPlaceholder')}
                {...register('notes')}
              />
            </div>

            {/* Info box, restrained */}
            <div className="border border-gray-200 dark:border-gray-800 rounded-md p-4 text-sm text-gray-600 dark:text-gray-400">
              <p className="font-medium text-gray-900 dark:text-white mb-1">{t('checkout_howPickupWorks')}</p>
              <ul className="space-y-1 text-xs">
                <li>· {t('checkout_pickup1')}</li>
                <li>· {t('checkout_pickup2')}</li>
                <li>· {t('checkout_pickup3')}</li>
              </ul>
            </div>
          </div>

          {/* Right: summary */}
          <div className="md:col-span-2">
            <div className="card sticky top-20">
              <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-800">
                <h2 className="text-sm font-semibold text-gray-900 dark:text-white">{t('checkout_review')}</h2>
              </div>

              <div className="p-5 space-y-3">
                {isLoading ? (
                  <div className="space-y-2">
                    {items.map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {items.map((item) => {
                      const pid = item.productId || item.product_id;
                      const p = productsMap[pid];
                      if (!p) return null;
                      return (
                        <div key={pid} className="flex justify-between text-sm gap-2">
                          <span className="text-gray-600 dark:text-gray-400 flex-1 truncate">
                            {p.name} <span className="text-gray-400">× {item.quantity}</span>
                          </span>
                          <span className="font-medium text-gray-900 dark:text-gray-100 shrink-0 tabular-nums">
                            {format(p.price * item.quantity)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="border-t border-gray-200 dark:border-gray-800 pt-3 flex justify-between text-sm font-semibold text-gray-900 dark:text-white">
                  <span>{t('cart_total')}</span>
                  <span className="tabular-nums">{format(total)}</span>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="w-full"
                  loading={isSubmitting}
                >
                  {t('checkout_confirm')} <ArrowRight className="w-3.5 h-3.5" />
                </Button>

                <Link to="/cart" className="block">
                  <Button variant="secondary" size="sm" className="w-full">
                    <ArrowLeft className="w-3.5 h-3.5" /> {t('checkout_backToCart')}
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
