import { get, post } from './api';

export const orgApprovalService = {
  list: (params) => get('/admin/org-applications', params),
  detail: (id) => get(`/admin/org-applications-view?id=${id}`),
  approve: (id) => post(`/admin/org-applications-approve?id=${id}`, {}),
  reject: (id, reason) => post(`/admin/org-applications-reject?id=${id}`, { reason }),
  releases: (params) => get('/admin/payment-releases', params),
  approveRelease: (id) => post(`/admin/payment-releases-approve?id=${id}`, {}),
  rejectRelease: (id, data) => post(`/admin/payment-releases-reject?id=${id}`, data),
  confirmRefund: (id, confirmationReference, statementVerified) => post(`/admin/payment-releases-refund?id=${id}`, {
    confirmation_reference: confirmationReference,
    statement_verified: statementVerified,
  }),
  demoList: () => get('/admin/demo-donations?action=list'),
  demoApprove: (id) => post(`/admin/demo-donations?action=approve&id=${id}`, {}),
  demoReject: (id, reason) => post(`/admin/demo-donations?action=reject&id=${id}`, { reason }),
};
