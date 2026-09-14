import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import type { AxiosResponse } from 'axios';
import { getErrorMessage } from './useFetch';

interface PageResult<T> {
  items: T[];
  page: number;
  totalPages: number;
}

export interface PagedListState<T> {
  items: T[];
  loaded: boolean;
  loading: boolean;
  loadingMore: boolean;
  error: string | null;
  hasMore: boolean;
  refetch: () => Promise<void>;
  loadMore: () => Promise<void>;
}

export function usePagedList<T>(
  fetcher: (page: number) => Promise<AxiosResponse<PageResult<T>>>,
  deps: ReadonlyArray<unknown> = [],
): PagedListState<T> {
  const [items, setItems] = useState<T[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generation = useRef(0);
  const fetchingMore = useRef(false);

  const refetch = useCallback(async () => {
    const gen = ++generation.current;
    setLoading(true);
    setError(null);
    try {
      const { data } = await fetcher(1);
      if (gen !== generation.current) return;
      setItems(data.items);
      setPage(data.page);
      setTotalPages(data.totalPages);
      setLoaded(true);
    } catch (e) {
      if (gen === generation.current) setError(getErrorMessage(e));
    } finally {
      if (gen === generation.current) setLoading(false);
    }
  }, deps);

  const loadMore = useCallback(async () => {
    if (fetchingMore.current || loading || page >= totalPages) return;
    const gen = generation.current;
    fetchingMore.current = true;
    setLoadingMore(true);
    try {
      const { data } = await fetcher(page + 1);
      if (gen !== generation.current) return;
      setItems((prev) => [...prev, ...data.items]);
      setPage(data.page);
      setTotalPages(data.totalPages);
    } catch (e) {
      if (gen === generation.current) setError(getErrorMessage(e));
    } finally {
      fetchingMore.current = false;
      setLoadingMore(false);
    }
  }, [page, totalPages, loading, ...deps]);

  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch]),
  );

  return { items, loaded, loading, loadingMore, error, hasMore: page < totalPages, refetch, loadMore };
}
