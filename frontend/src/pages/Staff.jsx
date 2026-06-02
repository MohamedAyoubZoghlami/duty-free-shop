import { useState, useRef, useEffect, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Link, useNavigate } from 'react-router-dom';
import { staffApi, adminApi } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { StatusBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  Camera, Keyboard, Hash, ScanLine, Clock, CheckCircle2, Package, Calendar,
  AlertCircle, Inbox,
} from '@/components/icons';

const STATUS_NEXT = {
  pending:   { label: 'Confirm order',  next: 'confirmed' },
  confirmed: { label: 'Mark packed',    next: 'packed' },
  packed:    { label: 'Mark ready',     next: 'ready' },
  ready:     { label: 'Mark collected', next: 'collected' },
};

function ReservationResult({ result }) {
  return (
    <div className="mt-4 p-4 rounded-md border border-emerald-200 dark:border-emerald-900/40 bg-emerald-50 dark:bg-emerald-900/10">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="font-mono text-sm font-semibold text-gray-900 dark:text-white">#{result.id}</p>
          <p className="text-sm text-gray-700 dark:text-gray-300 mt-0.5">{result.user_name}</p>
          <div className="text-xs text-gray-500 dark:text-gray-400 mt-2 space-y-1">
            <p>
              {result.flight_direction === 'arrival' ? 'Arrival' : 'Departure'} · {result.flight_number || '—'}
            </p>
            <p>{result.flight_direction === 'arrival' ? 'Origin' : 'Destination'}: {result.flight_destination || '—'}</p>
            <p>
              {result.departure_date ? new Date(result.departure_date + 'T00:00:00').toLocaleDateString('fr-FR') : '—'}
              {result.departure_time ? ` · ${result.departure_time.slice(0, 5)}` : ''}
            </p>
          </div>
          <ul className="mt-2 space-y-0.5">
            {(result.items || []).map((item) => (
              <li key={item.id} className="text-xs text-gray-600 dark:text-gray-400">
                {item.product_name || item.name} × {item.quantity}
              </li>
            ))}
          </ul>
        </div>
        <StatusBadge status={result.status} />
      </div>
    </div>
  );
}

function CameraScanner({ onFound }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const rafRef = useRef(null);
  const [active, setActive] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const lookupToken = useCallback(async (token) => {
    setLoading(true);
    try {
      const res = await staffApi.getByQrToken(token);
      setResult(res.data.reservation);
      onFound?.(res.data.reservation);
    } catch {
      toast.error('QR code not found');
    } finally { setLoading(false); }
  }, [onFound]);

  const startCamera = async () => {
    setError(''); setResult(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 640 }, height: { ideal: 480 } },
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setActive(true);
        scanLoop();
      }
    } catch { setError('Camera access denied or not available.'); }
  };

  const stopCamera = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    const stream = videoRef.current?.srcObject;
    stream?.getTracks().forEach((t) => t.stop());
    if (videoRef.current) videoRef.current.srcObject = null;
    setActive(false);
  };

  const scanLoop = () => {
    rafRef.current = requestAnimationFrame(async () => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.readyState !== video.HAVE_ENOUGH_DATA) { scanLoop(); return; }
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      canvas.getContext('2d').drawImage(video, 0, 0);
      const imageData = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
      const { default: jsQR } = await import('jsqr');
      const code = jsQR(imageData.data, imageData.width, imageData.height);
      if (code?.data) {
        stopCamera();
        try {
          const parsed = JSON.parse(code.data);
          if (parsed.token) { await lookupToken(parsed.token); return; }
        } catch { /* not JSON */ }
        await lookupToken(code.data);
        return;
      }
      scanLoop();
    });
  };

  useEffect(() => () => stopCamera(), []);

  return (
    <div>
      <div className="flex gap-2 mb-3">
        {!active ? (
          <Button variant="primary" size="sm" onClick={startCamera} loading={loading}>
            <Camera className="w-3.5 h-3.5" /> Start camera
          </Button>
        ) : (
          <Button variant="secondary" size="sm" onClick={stopCamera}>Stop camera</Button>
        )}
        {result && <Button variant="secondary" size="sm" onClick={() => setResult(null)}>Clear</Button>}
      </div>
      {error && (
        <p className="inline-flex items-center gap-1.5 text-sm text-red-600 dark:text-red-400 mb-2">
          <AlertCircle className="w-3.5 h-3.5" /> {error}
        </p>
      )}
      {active && (
        <div className="relative rounded-md overflow-hidden bg-black max-w-sm border border-gray-200 dark:border-gray-800">
          <video ref={videoRef} className="w-full" muted playsInline />
          <canvas ref={canvasRef} className="hidden" />
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-48 h-48 border-2 border-accent-light rounded opacity-70" />
          </div>
          <p className="absolute bottom-2 left-0 right-0 text-center text-[11px] text-white/80 bg-black/40 py-1">
            Align QR code in the frame
          </p>
        </div>
      )}
      {result && <ReservationResult result={result} />}
    </div>
  );
}

function TokenScanner({ onFound }) {
  const [token, setToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleScan = async (e) => {
    e.preventDefault();
    if (!token.trim()) return;
    setLoading(true); setError(''); setResult(null);
    try {
      const res = await staffApi.getByQrToken(token.trim());
      setResult(res.data.reservation);
      onFound?.(res.data.reservation);
    } catch (err) {
      setError(err.response?.data?.error || 'Reservation not found');
    } finally { setLoading(false); }
  };

  return (
    <div>
      <form onSubmit={handleScan} className="flex gap-2">
        <input
          type="text"
          placeholder="Paste or type QR token…"
          value={token}
          onChange={(e) => setToken(e.target.value)}
          className="input-base flex-1"
          autoFocus
        />
        <Button type="submit" variant="primary" loading={loading}>Lookup</Button>
      </form>
      {error && (
        <p className="inline-flex items-center gap-1.5 text-sm text-red-600 dark:text-red-400 mt-2">
          <AlertCircle className="w-3.5 h-3.5" /> {error}
        </p>
      )}
      {result && <ReservationResult result={result} />}
    </div>
  );
}

function OrderNumberScanner({ onFound }) {
  const [orderId, setOrderId] = useState('');
  const [nameCheck, setNameCheck] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleLookup = async (e) => {
    e.preventDefault();
    const id = orderId.trim().replace(/^#/, '');
    if (!/^\d+$/.test(id)) { setError('Enter a numeric order number, e.g. 42'); return; }
    setLoading(true); setError(''); setResult(null);
    try {
      const res = await staffApi.getById(id);
      setResult(res.data.reservation);
      onFound?.(res.data.reservation);
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data?.message || 'Order not found');
    } finally { setLoading(false); }
  };

  const norm = (s) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const nameMatches = result && nameCheck.trim().length > 0 && norm(nameCheck) === norm(result.user_name);

  return (
    <div>
      <form onSubmit={handleLookup} className="flex gap-2">
        <input
          type="text"
          inputMode="numeric"
          placeholder="Order # (e.g. 42)"
          value={orderId}
          onChange={(e) => setOrderId(e.target.value)}
          className="input-base flex-1"
          autoFocus
        />
        <Button type="submit" variant="primary" loading={loading}>Lookup</Button>
      </form>
      {error && (
        <p className="inline-flex items-center gap-1.5 text-sm text-red-600 dark:text-red-400 mt-2">
          <AlertCircle className="w-3.5 h-3.5" /> {error}
        </p>
      )}

      {result && (
        <>
          <ReservationResult result={result} />
          <div className="mt-3 p-4 rounded-md border border-gray-200 dark:border-gray-800">
            <label className="block text-[11px] uppercase tracking-wider font-semibold text-gray-500 dark:text-gray-400 mb-2">
              Verify passenger name
            </label>
            <div className="flex gap-2 items-center">
              <input
                type="text"
                placeholder="Type the passenger's full name…"
                value={nameCheck}
                onChange={(e) => setNameCheck(e.target.value)}
                className="input-base flex-1"
              />
              {nameCheck.trim().length > 0 && (
                <span
                  className={`text-xs font-semibold px-2.5 py-1 rounded border inline-flex items-center gap-1 whitespace-nowrap ${
                    nameMatches
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-300 dark:border-emerald-900/40'
                      : 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-900/20 dark:text-amber-300 dark:border-amber-900/40'
                  }`}
                >
                  {nameMatches ? <><CheckCircle2 className="w-3 h-3" /> Match</> : <><AlertCircle className="w-3 h-3" /> Mismatch</>}
                </span>
              )}
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
              Booking is under <strong>{result.user_name}</strong>. Confirm the passenger before releasing the order.
            </p>
          </div>
        </>
      )}
    </div>
  );
}

function VerifyPickup({ onFound }) {
  const [tab, setTab] = useState('camera');
  const TABS = [
    { id: 'camera', label: 'Camera',   Icon: Camera },
    { id: 'token',  label: 'QR Token', Icon: Keyboard },
    { id: 'order',  label: 'Order #',  Icon: Hash },
  ];

  return (
    <div className="card p-5 mb-6">
      <h2 className="section-title flex items-center gap-2 mb-3">
        <ScanLine className="w-5 h-5 text-primary-800 dark:text-primary-300" strokeWidth={1.75} />
        Verify pickup
      </h2>
      <div className="flex gap-1 mb-4 border border-gray-200 dark:border-gray-800 rounded-md p-0.5 w-fit">
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-sm font-medium transition-colors ${
              tab === id
                ? 'bg-primary-800 text-white'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>
      {tab === 'camera' && <CameraScanner onFound={onFound} />}
      {tab === 'token'  && <TokenScanner onFound={onFound} />}
      {tab === 'order'  && <OrderNumberScanner onFound={onFound} />}
    </div>
  );
}

export default function StaffDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('pending');

  const { data, isLoading } = useQuery({
    queryKey: ['staff-reservations', statusFilter],
    queryFn: () => staffApi.listReservations({ status: statusFilter, limit: 50 }).then((r) => r.data),
    refetchInterval: 30 * 1000,
  });

  const reservations = data?.reservations || [];

  // Sidebar badges — same endpoint the admin sidebar polls. Shows a count next
  // to every status tab so you can see at a glance where the queue is backed up.
  const { data: countsResp } = useQuery({
    queryKey: ['sidebar-counts'],
    queryFn: () => adminApi.sidebarCounts().then((r) => r.data.counts),
    refetchInterval: 30 * 1000,
    staleTime: 15 * 1000,
  });
  const statusCounts = countsResp?.reservationsByStatus || {};

  const updateMutation = useMutation({
    mutationFn: ({ id, status }) => staffApi.updateStatus(id, status),
    onSuccess: (_, { status }) => {
      toast.success(`Marked as ${status}`);
      queryClient.invalidateQueries({ queryKey: ['staff-reservations'] });
    },
    onError: (err) => toast.error(err.response?.data?.error || 'Update failed'),
  });

  const handleLogout = async () => { await logout(); navigate('/login'); };

  const statusTabs = [
    { value: 'pending',   label: 'Pending',   Icon: Clock },
    { value: 'confirmed', label: 'Confirmed', Icon: CheckCircle2 },
    { value: 'packed',    label: 'Packed',    Icon: Package },
    { value: 'ready',     label: 'Ready',     Icon: ScanLine },
    { value: 'collected', label: 'Collected', Icon: Inbox },
  ];

  return (
    <div className="h-screen bg-gray-50 dark:bg-gray-950 flex overflow-hidden">
      <aside className="w-60 shrink-0 bg-primary-800 text-white flex flex-col h-full">
        {/* Logo strip — click → public site home */}
        <Link to="/" className="px-4 py-5 border-b border-white/10 flex items-center gap-3 group">
          <div className="bg-white rounded-md p-1.5 group-hover:bg-gray-50 transition-colors">
            <img src="/logo.png" alt="" className="h-16 w-auto block" />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold text-white group-hover:text-accent-light transition-colors">Tunis-Carthage</div>
            <div className="text-accent-light text-[10px] font-semibold uppercase tracking-widest mt-0.5">Staff Counter</div>
          </div>
        </Link>

        <nav className="flex-1 p-2 space-y-0.5 overflow-y-auto">
          <p className="text-white/40 text-[10px] font-semibold uppercase tracking-widest px-3 py-2">Reservations</p>
          {statusTabs.map(({ value, label, Icon }) => {
            const count = statusCounts[value] ?? 0;
            // Pending + Ready are the queues that actually need staff action — highlight in gold.
            const needsAction = (value === 'pending' || value === 'ready') && count > 0;
            const badgeCls = needsAction
              ? 'bg-accent text-primary-900'
              : 'bg-white/15 text-white/80';
            return (
              <button
                key={value}
                type="button"
                onClick={() => setStatusFilter(value)}
                title={`${count} ${label.toLowerCase()} reservation${count !== 1 ? 's' : ''}`}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  statusFilter === value
                    ? 'bg-white/10 text-white'
                    : 'text-white/70 hover:text-white hover:bg-white/5'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4" strokeWidth={1.75} />
                  {label}
                </span>
                {count > 0 && (
                  <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded tabular-nums ${badgeCls}`}>
                    {count > 99 ? '99+' : count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="px-3 py-3 border-t border-white/10">
          <div className="flex items-center gap-2 mb-2 px-1">
            <div className="w-8 h-8 rounded-full overflow-hidden bg-white/10 flex items-center justify-center text-xs font-semibold shrink-0">
              {user?.avatar_url ? (
                <img src={user.avatar_url} alt={user.name} className="w-full h-full object-cover" />
              ) : (
                user?.name?.slice(0, 2).toUpperCase() || 'ST'
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium truncate">{user?.name}</p>
              <p className="text-[10px] text-white/50">Staff</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full text-xs py-1.5 rounded bg-red-500/20 hover:bg-red-500/30 text-red-300 hover:text-red-200 transition-colors"
          >
            Logout
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 overflow-auto min-w-0">
        <div className="p-5 sm:p-6 max-w-6xl">
          {statusFilter === 'ready' && <VerifyPickup />}

          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="card p-4">
                  <div className="skeleton h-4 w-1/3 mb-2" />
                  <div className="skeleton h-3 w-1/2" />
                </div>
              ))}
            </div>
          ) : reservations.length === 0 ? (
            <div className="text-center py-16 card">
              <Inbox className="w-10 h-10 text-gray-300 dark:text-gray-700 mx-auto mb-3" strokeWidth={1.25} />
              <p className="text-sm text-gray-500 dark:text-gray-400">No {statusFilter} reservations.</p>
            </div>
          ) : (
            <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
              {reservations.map((r) => {
                const nextAction = STATUS_NEXT[r.status];
                const authToken = localStorage.getItem('accessToken') || localStorage.getItem('token') || '';
                return (
                  <div key={r.id} className="card p-4 flex flex-col">
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div>
                        <p className="font-mono text-sm font-semibold text-gray-900 dark:text-white">#{r.id}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{r.user_name}</p>
                      </div>
                      <StatusBadge status={r.status} />
                    </div>

                    <div className="space-y-1 text-xs text-gray-600 dark:text-gray-400 mb-3">
                      {r.flight_number && (
                        <p>
                          <span className="font-mono">{r.flight_number}</span>
                          {r.flight_destination && <span className="text-gray-400"> → {r.flight_destination}</span>}
                        </p>
                      )}
                      {r.departure_date && (
                        <p className="inline-flex items-center gap-1.5">
                          <Calendar className="w-3 h-3" />
                          {new Date(r.departure_date + 'T00:00:00').toLocaleDateString('fr-FR')}
                          {r.departure_time && <span>· {r.departure_time.slice(0, 5)}</span>}
                        </p>
                      )}
                      {r.pickup_window_start && (
                        <p className="inline-flex items-center gap-1.5">
                          <Clock className="w-3 h-3" />
                          Pickup by {new Date(r.pickup_window_end).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      )}
                    </div>

                    <div className="border-t border-gray-100 dark:border-gray-800 pt-2 mb-3 flex-1">
                      {(r.items || []).map((item) => (
                        <div key={item.id} className="flex justify-between text-xs py-0.5">
                          <span className="text-gray-600 dark:text-gray-400 truncate mr-2">{item.product_name}</span>
                          <span className="text-gray-500 tabular-nums shrink-0">×{item.quantity}</span>
                        </div>
                      ))}
                    </div>

                    <div className="flex gap-1.5 flex-wrap">
                      {nextAction && (
                        <Button
                          variant="primary"
                          size="sm"
                          className="flex-1"
                          loading={updateMutation.isPending && updateMutation.variables?.id === r.id}
                          onClick={() => updateMutation.mutate({ id: r.id, status: nextAction.next })}
                        >
                          {nextAction.label}
                        </Button>
                      )}
                      <a href={`/api/reservations/${r.id}/qr?token=${encodeURIComponent(authToken)}`} target="_blank" rel="noopener noreferrer">
                        <Button variant="secondary" size="sm">QR</Button>
                      </a>
                      <a href={`/api/reservations/${r.id}/receipt?token=${encodeURIComponent(authToken)}`} target="_blank" rel="noopener noreferrer">
                        <Button variant="secondary" size="sm">Receipt</Button>
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
