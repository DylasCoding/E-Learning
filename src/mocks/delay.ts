import { create } from 'zustand';

import { APP_CONFIG } from '@/constants/config';
import { HttpClientError } from '@/services/api';

export type DevScenario = 'normal' | 'slow' | 'empty' | 'error' | 'offline';

interface DevScenarioState {
  scenario: DevScenario;
  setScenario: (scenario: DevScenario) => void;
  resetScenario: () => void;
}

export const useDevScenarioStore = create<DevScenarioState>((set) => ({
  scenario: 'normal',
  setScenario: (scenario) => set({ scenario }),
  resetScenario: () => set({ scenario: 'normal' }),
}));

/**
 * Simulate network latency and optional error/offline scenarios for Mock API handlers.
 */
export async function simulateNetwork(customDelayMs?: number): Promise<void> {
  const { scenario } = useDevScenarioStore.getState();

  const delayMs =
    scenario === 'slow' ? 1400 : (customDelayMs ?? APP_CONFIG.mockDelayMs);

  if (delayMs > 0) {
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }

  if (scenario === 'offline') {
    throw new HttpClientError({
      status: 0,
      code: 'NETWORK_OFFLINE',
      message: 'Không có kết nối mạng. Vui lòng kiểm tra Wi-Fi hoặc 4G.',
    });
  }

  if (scenario === 'error') {
    throw new HttpClientError({
      status: 500,
      code: 'MOCK_SERVER_ERROR',
      message: 'Máy chủ tạm thời gián đoạn. Vui lòng thử lại sau.',
    });
  }
}
