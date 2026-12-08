import { useCallback, useEffect, useRef, useState } from 'react';
import { LabelTemplate } from '../types';
import { agentDraftIdStorageKey } from '../constants';
import { buildAgentCanvasDraftUrl, parseAgentCanvasDraftEnvelope } from '../utils/agent-canvas-draft';
import { sanitizeTemplate } from '../utils/io';

const DEFAULT_POLL_MS = 2000;

export const useAgentCanvasDraft = (channelId: string, onApply: (template: LabelTemplate) => void, pollMs = DEFAULT_POLL_MS) => {
  const onApplyRef = useRef(onApply);
  onApplyRef.current = onApply;

  const draftKey = agentDraftIdStorageKey(channelId);
  const appliedIdRef = useRef(localStorage.getItem(draftKey) ?? '');
  const [lastAgentDraftAt, setLastAgentDraftAt] = useState<string | null>(null);

  const pollOnce = useCallback(async () => {
    if (typeof document !== 'undefined' && document.hidden) return;

    try {
      const response = await fetch(`${buildAgentCanvasDraftUrl(channelId)}?t=${Date.now()}`, {
        cache: 'no-store',
      });
      if (!response.ok) return;

      const envelope = parseAgentCanvasDraftEnvelope(await response.json());
      if (!envelope || envelope.draftId === appliedIdRef.current) return;

      appliedIdRef.current = envelope.draftId;
      localStorage.setItem(draftKey, envelope.draftId);
      onApplyRef.current(sanitizeTemplate(envelope.template));
      setLastAgentDraftAt(envelope.updatedAt || new Date().toISOString());
    } catch {
      // Designer stays usable when agent draft file is missing or fetch fails.
    }
  }, [channelId, draftKey]);

  useEffect(() => {
    appliedIdRef.current = localStorage.getItem(draftKey) ?? '';
    void pollOnce();
    const timer = window.setInterval(() => {
      void pollOnce();
    }, pollMs);

    const onFocus = () => {
      void pollOnce();
    };
    window.addEventListener('focus', onFocus);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [pollMs, pollOnce, draftKey]);

  return { lastAgentDraftAt };
};
