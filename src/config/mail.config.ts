export const subjectMail = {
  default: 'VISA Link',
  changePassword: 'VISA Link - Change Password',
  forgotPassword: 'VISA Link - Forgot Password',
  verifyMail: 'VISA Link - Verify Email',
  updateStatus: 'VISA Link - Update Status',
  newConsultation: 'VISA Link - New Consultation Request',
  updateConsultation: 'VISA Link - Update Consultation Request',
  newVisaApplication: 'VISA Link - New Visa Application',
  updateVisaApplication: 'VISA Link - Update Visa Application',
  paymentServiceStatus: 'VISA Link - Payment Service Status',
  createPaymentService: 'VISA Link - Create Payment Service',
  updatePaymentService: 'VISA Link - Update Payment Service',
  remindPaymentService: 'VISA Link - Remind Payment Service',
  sendRemind: 'VISA Link - Remind',
  requestApprove: 'VISA Link - Request Approve Agency',
  approveAgency: 'VISA Link - Approve Agency',
  replyRating: 'VISA Link - Reply Rating',
  commentRating: 'VISA Link - Comment Rating',
  createSupporter: 'VISA Link - Welcome to Supporter Team',
} as const;

export const mailContent = {
  newUpdate: 'You have a new update',
  newUpdateToAgency:
    'You have a new consultation request from user {{fullName}}.',
  newUpdateToUser:
    'Thank for your consultation request. We will contact as soon as possible.',
  newUpdateStatus:
    "User's visa application named {{fullName}} has been {{status}}.",
  newVisaApplication:
    'User {{fullName}} has uploaded visa application successfully.',
  paymentServiceStatus:
    '{{fullName}} has paid for a service {{serviceName}} and status is {{status}}.',
  createPaymentService: `{{fullName}} has created a service {{serviceName}} for you and is waiting for your payment. 
    The amount due is {{price}}{{currency}}, and the payment should be completed by {{dueDate}}.`,
  updatePaymentService: `{{fullName}} has updated a service {{serviceName}} for you and is waiting for your payment. 
    The amount due is {{price}}{{currency}}, and the payment should be completed by {{dueDate}}.`,
  remindPaymentServiceOneDayLeft:
    'You have registered for the service {{serviceName}}. Your payment is one day left. Please make the payment as soon as possible.',
  remindPaymentServiceToday:
    'You have registered for the service {{serviceName}}. Your payment is due today. Please make the payment as soon as possible.',
  remindPaymentServiceExpired:
    'You have registered for the service {{serviceName}}. Your service has expired. Please contact the admin if you need assistance with updating your payment.',
  requestApproveAgency: 'Agency {{fullName}} needs to be verified.',
  paymentServiceRejected:
    '{{fullName}} has rejected your payment for service {{serviceName}} and reason is {{rejectReason}}.',
  approveAgency: 'Your information has been verified.',
  replyRating:
    'You have a new reply rating from user: {{fullName}} with content: {{comment}}.',
  commentRating:
    'You have a new comment rating from user: {{fullName}} with content: {{comment}}.',
  createSupporter:
    'Welcome {{fullName}}!<br/><br/>You have been added to the supporter team at {{agencyName}}.<br/><br/>Your login credentials:<br/>Email: {{email}}<br/>Password: {{password}}<br/><br/>Please login to start supporting consultation requests.',
} as const;

export const subjectComplaintMail = {
  newComplaint: 'VISA Link - New Complaint',
  responseComplaint: 'VISA Link - Response Of Your Complaint',
} as const;

export const mailComplaintContent = {
  newComplaint: 'You have a new complaint',
} as const;

export const linksForMail = {
  sendNewComplaint: 'admin/list-complaints',
  updateStatusComplaint: '/',
  responseComplaint: '/',
  requestApproveAgency: 'admin/list-users/detail-user/?userId=',
} as const;

export const formatMailContent = (
  template: string,
  data: Record<string, string>,
): string => {
  return template.replace(/{{(.*?)}}/g, (_, key) => {
    return data[key] || '';
  });
};

export const formatMailStatus = (status: string): string => {
  return status.replace(/_/g, ' ').toLowerCase();
};
