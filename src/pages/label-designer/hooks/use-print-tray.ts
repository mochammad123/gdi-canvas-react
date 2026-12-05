import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_PRINT_TRAY_BASE_URL, discoverPrintTray, fetchTrayStatus, type TrayDiscovery, type TrayStatus } from '../../../lib/print-tray-client';

export type PrintTrayState = {
  trayOnline: boolean;
  baseUrl: string;
  status: TrayStatus | null;
  discovery: TrayDiscovery | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
};

export const usePrintTray = (probeOnMount = true): PrintTrayState => {
  const [baseUrl, setBaseUrl] = useState(DEFAULT_PRINT_TRAY_BASE_URL);
  const [status, setStatus] = useState<TrayStatus | null>(null);
  const [discovery, setDiscovery] = useState<TrayDiscovery | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const found = await discoverPrintTray(DEFAULT_PRINT_TRAY_BASE_URL);
      setBaseUrl(found.baseUrl);
      setDiscovery(found);
      const st = await fetchTrayStatus(found.baseUrl);
      setStatus(st);
    } catch (e) {
      setDiscovery(null);
      setStatus(null);
      setError(e instanceof Error ? e.message : 'Print Tray tidak terdeteksi');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (probeOnMount) void refresh();
  }, [probeOnMount, refresh]);

  return {
    trayOnline: !!discovery && discovery.port > 0,
    baseUrl,
    status,
    discovery,
    loading,
    error,
    refresh,
  };
};
