import { X } from 'lucide-react';
import { LAB_NAME } from '@/src/data/catalog';
import { useStore } from '@/src/context/StoreContext';

export default function PolicyModal() {
  const { policyOpen, openPolicy } = useStore();
  if (!policyOpen) return null;

  const content = {
    returns: {
      title: 'Shipping & Returns',
      body: [
        `Every parcel is compounded, sealed, and dispatched from ${LAB_NAME} within 2 business days.`,
        'Standard pan-India delivery arrives in 5 to 8 business days and is complimentary on orders of ₹2,999 or more.',
        'Every full-sized bottle includes a 2 ml trial vial so you can wear the fragrance on skin before breaking the outer seal. Unopened flacons may be returned within 14 days of delivery.',
      ],
    },
    privacy: {
      title: 'Privacy Policy',
      body: [
        'We collect only the contact and delivery information required to fulfill your order and provide receipt updates.',
        'Saved checkout preferences stay locally in your browser unless you clear your browser storage.',
        'Payment credentials are processed securely through encrypted checkout gateways and never stored on our servers.',
        'When address autocomplete is active at checkout, location queries are handled under the Google Privacy Policy (https://policies.google.com/privacy?utm_campaign=gmp_mcp_codeassist_v1_aistudio).',
        'If you choose WhatsApp order confirmation, your WhatsApp number, name, order details, and delivery address are sent to Meta WhatsApp Cloud API to deliver that receipt. The receipt map link uses Google Maps; opening it shares the search address with Google.',
      ],
    },
    terms: {
      title: 'Terms of Service',
      body: [
        'All prices are listed in Indian Rupees (INR) and are inclusive of 18% GST.',
        'Promotional codes apply before final shipping calculation and are verified server-side at checkout.',
        'Cash on Delivery (COD) orders are confirmed immediately; prepaid orders require signature verification before laboratory dispatch.',
        'This storefront integrates Google Maps Platform features for optional address lookup and order receipt maps; use of those features is subject to the Google Maps/Google Earth Additional Terms of Service (https://maps.google.com/help/terms_maps/?utm_campaign=gmp_mcp_codeassist_v1_aistudio).',
      ],
    },
  }[policyOpen];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={content.title}>
      <button
        type="button"
        aria-label="Close policy dialog"
        onClick={() => openPolicy(null)}
        className="fixed inset-0 bg-stone-950/60 backdrop-blur-[2px]"
      />
      <div className="relative z-10 w-full max-w-lg border border-stone-200 bg-white p-8 text-stone-900 shadow-2xl dark:border-stone-800 dark:bg-stone-900 dark:text-stone-100">
        <div className="flex items-start justify-between gap-4">
          <h2 className="font-display text-3xl font-medium">{content.title}</h2>
          <button
            type="button"
            onClick={() => openPolicy(null)}
            aria-label="Close dialog"
            className="text-stone-500 hover:text-stone-950 dark:hover:text-stone-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-5 space-y-3 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
          {content.body.map((para) => (
            <p key={para}>{para}</p>
          ))}
        </div>
        <button
          type="button"
          onClick={() => openPolicy(null)}
          className="mt-7 bg-stone-900 px-6 py-2.5 text-xs font-medium text-stone-50 hover:bg-[#8a6d46] dark:bg-stone-100 dark:text-stone-950"
        >
          Close
        </button>
      </div>
    </div>
  );
}
