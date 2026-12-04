import LegalPage from '../components/common/LegalPage';

export default function PrivacyPolicy() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated="27 November 2026"
      sections={[
        { h: 'Who we are', p: ['{org} is a non-governmental organisation. This policy explains how we collect, use and protect personal information when you visit our website, donate, volunteer or contact us.'] },
        { h: 'Information we collect', p: ['Donation details: your name, email, phone (optional), country, donor type, organisation name, the amount, currency and the cause you support.', 'Volunteer and contact forms: the information you choose to provide. Technical data: IP address and browser type, used for security and fraud prevention.'] },
        { h: 'Payment information', p: ['Card payments are processed on our payment provider’s secure hosted page. {org} never receives, sees or stores your full card number or security code. We receive only a transaction reference, the card brand and the last four digits for receipts.'] },
        { h: 'How we use your information', p: ['To process donations, issue receipts, respond to enquiries, manage volunteer applications, meet legal and accounting obligations, and — only if you subscribe — send updates about our work.'] },
        { h: 'Sharing', p: ['We do not sell personal data. We share it only with service providers who help us operate (payment, email and hosting providers) under appropriate safeguards, or when required by law.'] },
        { h: 'Retention and security', p: ['Donation records are retained as required for financial and legal compliance. Access to personal data is restricted to authorised staff, protected by role-based permissions and recorded in an audit log.'] },
        { h: 'Your rights', p: ['You may request access to, correction of, or deletion of your personal data, and you can unsubscribe from emails at any time. Contact us at {email}.'] },
      ]}
    />
  );
}
