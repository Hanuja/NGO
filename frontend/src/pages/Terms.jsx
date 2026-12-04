import LegalPage from '../components/common/LegalPage';

export default function Terms() {
  return (
    <LegalPage
      title="Terms & Conditions"
      updated="27 November 2026"
      sections={[
        { h: 'Using this website', p: ['By using this website you agree to these terms. Content is provided for information about the work of {org} and may change without notice.'] },
        { h: 'Donations', p: ['Donations are voluntary gifts to {org}. A donation is confirmed only when our payment provider verifies the payment; you will then receive an email receipt.', 'Gifts directed to a specific campaign are used for that purpose. If a campaign is fully funded or cannot proceed, gifts are used where the need is greatest in a related programme.'] },
        { h: 'Monthly giving', p: ['Monthly donations renew automatically each month until cancelled. You can cancel at any time by contacting us at {email}.'] },
        { h: 'Refunds', p: ['If you made a donation in error, please contact us within 30 days at {email}. Approved refunds are returned to the original payment method; processing times depend on your card issuer.'] },
        { h: 'Currencies', p: ['You are charged in the currency you select. Your bank may apply its own exchange rates or fees. Totals shown on our website are converted to a reporting currency for display only.'] },
        { h: 'Liability', p: ['We take care to keep information accurate but cannot guarantee it is complete or current. To the extent permitted by law, {org} is not liable for losses arising from use of this website.'] },
        { h: 'Contact', p: ['Questions about these terms can be sent to {email}.'] },
      ]}
    />
  );
}
