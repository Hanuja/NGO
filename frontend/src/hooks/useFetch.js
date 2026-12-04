import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Load data from a service function with loading / error / empty handling.
 *   const { data, meta, loading, error, reload } = useFetch(() => campaignService.list(params), [params.page]);
 */
export default function useFetch(fn, deps = [], { immediate = true } = {}) {
  const [state, setState] = useState({ data: null, meta: null, loading: immediate, error: null });
  const counter = useRef(0);

  const run = useCallback(async () => {
    const id = ++counter.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const res = await fn();
      if (id === counter.current) setState({ data: res.data, meta: res.meta, loading: false, error: null });
      return res;
    } catch (error) {
      if (id === counter.current) setState({ data: null, meta: null, loading: false, error });
      return null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    if (immediate) run();
  }, [run, immediate]);

  return { ...state, reload: run };
}
