import { api } from '../../api/client';
import { ENDPOINTS } from '../../api/endpoints';
import type { RadarBlip } from '../../types/domain';

export interface RadarScanResponse {
  center: { locality: string; lat: number; lng: number };
  rangeKm: number;
  signalsCount: number;
  neighborsCount: number;
  blips: RadarBlip[];
}

export const radarRepository = {
  async scan(params: {
    locality: string;
    rangeKm: number;
    category: string;
    includeNeighbors: boolean;
  }): Promise<RadarScanResponse> {
    const res = await api.get<RadarScanResponse>(ENDPOINTS.radar.scan, {
      params: {
        ...params,
        includeNeighbors: String(params.includeNeighbors),
      },
    });
    return res.data;
  },

  async updatePresence(payload: {
    presenceOptIn?: boolean;
    lat?: number;
    lng?: number;
    zone?: string;
  }): Promise<{ presenceOptIn: boolean; zone: string }> {
    const res = await api.post<{ presenceOptIn: boolean; zone: string }>(
      ENDPOINTS.radar.presence,
      payload,
    );
    return res.data;
  },
};
