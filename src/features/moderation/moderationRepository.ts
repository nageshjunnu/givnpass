import { api } from '../../api/client';
import { ENDPOINTS } from '../../api/endpoints';
import type { AdminDashboard } from '../../types/domain';

export const moderationRepository = {
  async getDashboard(): Promise<AdminDashboard> {
    const res = await api.get<AdminDashboard>(ENDPOINTS.admin.dashboard);
    return res.data;
  },

  async actionReport(reportId: string, decision: 'dismiss' | 'takedown', warnAuthor = false) {
    const res = await api.post(ENDPOINTS.admin.actionReport(reportId), { decision, warnAuthor });
    return res.data;
  },

  async submitGrievance(subject: string, description: string) {
    const res = await api.post(ENDPOINTS.admin.grievances, { subject, description });
    return res.data;
  },
};
