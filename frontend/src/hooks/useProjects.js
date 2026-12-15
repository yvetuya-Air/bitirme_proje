import { useCallback, useEffect, useState } from 'react';
import { getProjects, apiErrorMessage } from '../services/api';
import { extractProjects } from '../utils/projects';
export function useProjects() {
  const [projects, setProjects] = useState(null);
  const [rawResponse, setRawResponse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const refresh = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const data = await getProjects();
      setRawResponse(data);
      const normalized = extractProjects(data);
      if (normalized === null) setError('Format de réponse inattendu : consultez /docs pour ajuster le mapping.');
      setProjects(normalized);
    } catch (err) {
      setProjects(null);
      setError(apiErrorMessage(err));
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { refresh(); }, [refresh]);
  return { projects, rawResponse, loading, error, refresh };
}
