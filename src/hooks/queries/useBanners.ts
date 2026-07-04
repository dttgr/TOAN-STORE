import { useQuery } from '@tanstack/react-query';
import { fetchWithTimeout } from '@/lib/http/fetch-with-timeout';

interface Banner {
  id: number;
  title: string;
  description: string;
  image_url: string;
  link_text: string;
  link_url: string;
  position: string;
  is_active: boolean;
}

async function fetchBanners(position?: string, activeOnly: boolean = true): Promise<Banner[]> {
  const params = new URLSearchParams();
  if (position) params.append('position', position);
  if (activeOnly) params.append('activeOnly', 'true');

  const response = await fetchWithTimeout(`/api/banners?${params.toString()}`, {}, 5000);
  if (!response.ok) {
    throw new Error('Failed to fetch banners');
  }
  const data = await response.json();
  if (!data.success) {
    throw new Error(data.message || 'Failed to fetch banners');
  }
  return data.data;
}

export function useBanners(position?: string, activeOnly: boolean = true) {
  return useQuery({
    queryKey: ['banners', position, activeOnly],
    queryFn: () => fetchBanners(position, activeOnly),
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: false,
    refetchOnWindowFocus: false,
  });
}
