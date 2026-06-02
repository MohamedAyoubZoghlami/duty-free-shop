import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { reservationsApi } from '@/services/api';
import { useCurrency } from '@/context/CurrencyContext';
import { useLanguage } from '@/context/LanguageContext';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  CheckCircle2, ExternalLink, Download, Receipt,
} from '@/components/icons';

const AIRLINES = {
  TU: 'Tunisair', TUX: 'Tunisair Express', AF: 'Air France', TK: 'Turkish Airlines',
  QR: 'Qatar Airways', EK: 'Emirates', MS: 'EgyptAir', AT: 'Royal Air Maroc',
  LH: 'Lufthansa', LX: 'SWISS', AH: 'Air Algérie', BJ: 'Nouvelair',
  FR: 'Ryanair', TO: 'Transavia', LG: 'Luxair', RJ: 'Royal Jordanian',
  SV: 'Saudia', EW: 'Eurowings',
};

function getAirline(flightNumber) {
  if (!flightNumber) return '—';
  const prefix = flightNumber.replace(/[0-9]/g, '').toUpperCase();
  return AIRLINES[prefix] || AIRLINES[flightNumber.slice(0, 2).toUpperCase()] || 'Unknown airline';
}

function FlightBoardRow({ reservation, t }) {
  if (!reservation.flight_number) return null;
  const rawDate = reservation.departure_date;
  const dateStr = rawDate
    ? new Date(rawDate + 'T00:00:00').toLocaleDateString('fr-FR', {
        weekday: 'short', day: '2-digit', month: 'short', year: 'numeric',
      })
    : '—';

  return (
    <div className="rounded-md overflow-hidden border border-gray-200 dark:border-gray-800 mb-6">
      <div className="bg-primary-800 px-4 py-2.5 flex items-center justify-between">
        <span className="text-white text-xs font-semibold tracking-widest uppercase">
          Tunis-Carthage · {t('reservation_departures')}
        </span>
        <span className="text-accent-light text-xs font-mono">TUN</span>
      </div>
      <div className="grid grid-cols-4 text-[10px] font-semibold uppercase tracking-widest text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-900 px-4 py-1.5 border-b border-gray-200 dark:border-gray-800">
        <span>Flight</span><span>Airline</span><span>Departure</span><span>Status</span>
      </div>
      <div className="grid grid-cols-4 items-center px-4 py-3 bg-white dark:bg-gray-900">
        <span className="font-mono font-semibold text-primary-800 dark:text-primary-300 text-sm">{reservation.flight_number}</span>
        <span className="text-sm text-gray-700 dark:text-gray-300 truncate">{getAirline(reservation.flight_number)}</span>
        <span className="text-sm text-gray-600 dark:text-gray-400">{dateStr}</span>
        <span className="badge-confirmed w-fit">{t('reservation_scheduled')}</span>
      </div>
      <div className="bg-gray-50 dark:bg-gray-900 px-4 py-2 flex items-center justify-between border-t border-gray-200 dark:border-gray-800">
        <span className="text-[11px] text-gray-500">TUN · Terminal 1 &amp; 2</span>
        <a
          href="https://www.oaca.nat.tn/web/corporate/vols"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[11px] text-primary-800 dark:text-primary-300 font-medium hover:underline"
        >
          {t('reservation_oaca_status')} <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    </div>
  );
}

export default function QrConfirmation() {
  const { format } = useCurrency();
  const { t } = useLanguage();
  const { id } = useParams();

  const { data: reservation, isLoading, isError } = useQuery({
    queryKey: ['reservation', id],
    queryFn: () => reservationsApi.getById(id).then((r) => r.data.reservation),
    retry: 2,
  });

  if (isLoading) {
    return (
      <div className="page-container py-16 max-w-lg mx-auto text-center">
        <Skeleton className="h-12 w-48 mx-auto mb-4" />
        <Skeleton className="h-64 w-64 mx-auto mb-4" />
        <Skeleton className="h-4 w-full mb-2" />
        <Skeleton className="h-4 w-3/4 mx-auto" />
      </div>
    );
  }

  if (isError || !reservation) {
    return (
      <div className="page-container py-16 text-center">
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">{t('reservation_notFound')}</p>
        <Link to="/reservations"><Button variant="secondary">{t('reservation_myReservations')}</Button></Link>
      </div>
    );
  }

  const token = localStorage.getItem('accessToken') || localStorage.getItem('token') || '';
  const qrUrl = `/api/reservations/${id}/qr?token=${encodeURIComponent(token)}`;

  return (
    <div className="page-container py-10 max-w-3xl mx-auto">
      {/* Success header */}
      <div className="text-center mb-8 pb-6 border-b border-gray-200 dark:border-gray-800">
        <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-3" strokeWidth={1.5} />
        <h1 className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-white mb-1">
          {t('reservation_confirmed')}
        </h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          <span className="font-mono">#{reservation.id}</span> · <StatusBadge status={reservation.status} />
        </p>
      </div>

      <FlightBoardRow reservation={reservation} t={t} />

      <div className="grid sm:grid-cols-2 gap-5">
        {/* QR */}
        <div className="card p-5 text-center">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-white mb-4">{t('reservation_pickupCode')}</h2>
          <div className="bg-white rounded-md p-3 inline-block mb-3 border border-gray-200">
            <img
              src={qrUrl}
              alt="Reservation QR code"
              className="w-44 h-44 object-contain"
              onError={(e) => { e.target.style.display = 'none'; }}
            />
          </div>
          <p className="text-[11px] text-gray-500">{t('reservation_presentAtCounter')}</p>
          <div className="mt-4 flex flex-col gap-2">
            <Button variant="primary" size="sm" onClick={() => window.open(qrUrl, '_blank')}>
              <Download className="w-3.5 h-3.5" /> {t('reservation_download')}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => window.open(`/api/reservations/${id}/receipt?token=${encodeURIComponent(token)}`, '_blank')}
            >
              <Receipt className="w-3.5 h-3.5" /> {t('reservation_receipt')}
            </Button>
          </div>
        </div>

        {/* Details */}
        <div className="card p-5">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-white mb-4">{t('reservation_details')}</h2>

          <dl className="space-y-2.5 text-sm">
            <Row label={t('reservation_direction')} value={reservation.flight_direction === 'arrival' ? t('checkout_arrival') : t('checkout_departure')} />
            <Row label={t('reservation_flight')}    value={<span className="font-mono">{reservation.flight_number || '—'}</span>} />
            <Row label={reservation.flight_direction === 'arrival' ? t('checkout_origin') : t('checkout_destination')}
                 value={reservation.flight_destination || '—'} />
            <Row label={t('reservation_departureDate')} value={
              reservation.departure_date
                ? new Date(reservation.departure_date + 'T00:00:00').toLocaleDateString('fr-FR')
                : '—'
            } />
            <Row label={t('reservation_time')} value={reservation.departure_time ? String(reservation.departure_time).slice(0, 5) : '—'} />
            {reservation.pickup_window_start && (
              <Row label={t('reservation_pickupWindow')} value={
                `${new Date(reservation.pickup_window_start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} – ${new Date(reservation.pickup_window_end).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
              } />
            )}
          </dl>

          {reservation.items && reservation.items.length > 0 && (
            <div className="border-t border-gray-100 dark:border-gray-800 mt-4 pt-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 mb-2">{t('reservation_items')}</p>
              <ul className="space-y-1.5">
                {reservation.items.map((item) => (
                  <li key={item.id} className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">
                      {item.product_name} <span className="text-gray-400">× {item.quantity}</span>
                    </span>
                    <span className="text-gray-900 dark:text-gray-100 tabular-nums">
                      {format(item.quantity * item.unit_price)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="border-t border-gray-100 dark:border-gray-800 mt-3 pt-3 flex justify-between font-semibold text-sm">
                <span className="text-gray-900 dark:text-white">{t('reservation_total')}</span>
                <span className="text-gray-900 dark:text-white tabular-nums">
                  {format(reservation.total_amount
                    ? Number(reservation.total_amount)
                    : reservation.items.reduce((s, i) => s + i.quantity * i.unit_price, 0))}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-3 justify-center">
        <Link to="/reservations"><Button variant="secondary">{t('reservation_allReservations')}</Button></Link>
        <Link to="/products"><Button variant="primary">{t('reservation_continueShopping')}</Button></Link>
      </div>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-gray-500 dark:text-gray-400">{label}</dt>
      <dd className="font-medium text-gray-900 dark:text-white text-right">{value}</dd>
    </div>
  );
}
