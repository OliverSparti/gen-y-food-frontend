// block-fnb-checkout-address — checkout Step 2 (shipping address). Decomposed
// per-element atom. Writes name, required recipient phone, address, province
// and postal into `fnbCheckoutStore`. Couriers need the phone on the address.
import { useEffect } from 'react';
import type { ComponentSchema } from '@sparti/site-engine/features/cms/types/schema';
import type { SectionSchema } from '@sparti/site-engine/features/cms/types/sectionSchema';
import type { BrandDesignRow } from '@sparti/site-engine/features/cms/api/pagesApi';
import { getBoolean, getText, getArray, getEntryField, itemsOf } from '@sparti/site-engine/features/cms/themes/master/lib';
import { pickCheckoutFields } from '@sparti/site-engine/features/cms/themes/shared/commerceCheckoutFields';
import { usePageContext } from '@sparti/site-engine/features/cms/themes/master/PageContext';
import { Field, Step, fnbFieldRowClass } from '../sections/fnbCheckoutShared';
import { useFnbCheckoutStore } from '../sections/fnbCheckoutStore';
import { useFnbT, useFnbProvinces } from '../lib/i18n';
import { genYServedProvinces } from '@sparti/site-engine/features/shop/shipping-methods/model/genYShippingRoutes';
import { ProvinceSearchSelect } from '../lib/provinceSearchSelect';
import type { FnbBlockDescriptor } from './_fnbkit';

const DEFAULT_PROVINCES = genYServedProvinces();
const STALE_DEMO = new Set(['เชียงใหม่', 'Chiang Mai', 'ภูเก็ต', 'Phuket']);

function readProvinces(items: ComponentSchema['items'], fallback: string[]): string[] {
  const rows = getArray(items, 'provinces');
  const list = rows
    .map((r) => {
      const flat = typeof (r as { name?: unknown })?.name === 'string' ? (r as { name: string }).name.trim() : '';
      return flat || getEntryField(r, 'name').trim();
    })
    .filter(Boolean);
  if (!list.length || list.some((p) => STALE_DEMO.has(p))) return fallback;
  return list;
}

function BlockFnbCheckoutAddress({ component, brand }: { component: ComponentSchema; brand?: BrandDesignRow | null }) {
  const { brandId: ctxBrandId } = usePageContext();
  const brandId = brand?.id ?? ctxBrandId ?? null;
  const [state, actions] = useFnbCheckoutStore(brandId);
  const items = itemsOf(component);
  const t = useFnbT();
  const localeProvinces = useFnbProvinces();

  const provinces = readProvinces(items, localeProvinces);
  // Seed the store's province with the first option when it is still blank (the
  // store starts empty so it doesn't need to know the vocabulary up front).
  useEffect(() => {
    if (!state.form.province && provinces[0]) actions.setField('province', provinces[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [provinces[0]]);

  const title = getText(items, 'title') || t('checkout.shippingAddress');
  const firstNameLabel = getText(items, 'first_name_label') || t('checkout.firstName');
  const firstNamePlaceholder = getText(items, 'first_name_placeholder') || t('checkout.firstNamePlaceholder');
  const lastNameLabel = getText(items, 'last_name_label') || t('checkout.lastName');
  const lastNamePlaceholder = getText(items, 'last_name_placeholder') || t('checkout.lastName');
  const addressLabel = getText(items, 'address_label') || t('checkout.address');
  const addressPlaceholder = getText(items, 'address_placeholder') || t('checkout.addressPlaceholder');
  const provinceLabel = getText(items, 'province_label') || t('checkout.province');
  const postalLabel = getText(items, 'postal_label') || t('checkout.postal');
  const postalPlaceholder = getText(items, 'postal_placeholder') || '10xxx';
  const phoneLabel = getText(items, 'phone_label') || t('checkout.shippingPhone');
  const phoneHint = getText(items, 'phone_hint') || t('checkout.phoneHint');
  const phonePlaceholder = getText(items, 'phone_placeholder') || '08X-XXX-XXXX';
  const collectShipping = getBoolean(items, 'collect_shipping_address', true);
  if (!collectShipping) return null;

  return (
    <Step n={2} title={title}>
      <div className={fnbFieldRowClass}><Field label={firstNameLabel} placeholder={firstNamePlaceholder} value={state.form.first_name} onChange={(e) => actions.setField('first_name', e.target.value)} /><Field label={lastNameLabel} placeholder={lastNamePlaceholder} value={state.form.last_name} onChange={(e) => actions.setField('last_name', e.target.value)} /></div>
      <Field label={phoneLabel} hint={phoneHint} type="tel" inputMode="tel" autoComplete="tel" placeholder={phonePlaceholder} value={state.form.phone} onChange={(e) => actions.setField('phone', e.target.value)} required />
      <Field label={addressLabel} placeholder={addressPlaceholder} value={state.form.address} onChange={(e) => actions.setField('address', e.target.value)} />
      <div className={fnbFieldRowClass}>
        <label className="block min-w-0"><span className="mb-2 block text-sm font-semibold leading-snug text-foreground">{provinceLabel}</span>
          <ProvinceSearchSelect
            value={state.form.province}
            options={provinces}
            onChange={(next) => actions.setField('province', next)}
            searchPlaceholder={t('checkout.searchProvince')}
            emptyLabel={t('checkout.noProvinceMatch')}
            listLabel={provinceLabel}
            clearLabel={t('checkout.clearProvinceSearch')}
          /></label>
        <Field label={postalLabel} placeholder={postalPlaceholder} value={state.form.postal} onChange={(e) => actions.setField('postal', e.target.value)} />
      </div>
    </Step>
  );
}

const schema: SectionSchema = {
  id: 'block-fnb-checkout-address',
  name: 'Shipping address',
  category: 'Commerce',
  theme: 'gen-y-food',
  description: 'Checkout step 2: name, required recipient phone, address, province and postal code.',
  tags: ['checkout', 'address', 'gen-y-food'],
  fields: [
    { name: 'title', kind: 'text', label: 'Step title', translatable: true, default: 'ที่อยู่จัดส่ง' },
    { name: 'first_name_label', kind: 'text', label: 'First-name label', translatable: true, default: 'ชื่อ' },
    { name: 'first_name_placeholder', kind: 'text', label: 'First-name placeholder', translatable: true, default: 'ชื่อจริง' },
    { name: 'last_name_label', kind: 'text', label: 'Last-name label', translatable: true, default: 'นามสกุล' },
    { name: 'last_name_placeholder', kind: 'text', label: 'Last-name placeholder', translatable: true, default: 'นามสกุล' },
    { name: 'phone_label', kind: 'text', label: 'Phone label', translatable: true, default: 'เบอร์โทรผู้รับ' },
    { name: 'phone_hint', kind: 'text', label: 'Phone hint', translatable: true, default: '(จำเป็นสำหรับการจัดส่ง)' },
    { name: 'phone_placeholder', kind: 'text', label: 'Phone placeholder', translatable: true, default: '08X-XXX-XXXX' },
    { name: 'address_label', kind: 'text', label: 'Address label', translatable: true, default: 'ที่อยู่' },
    { name: 'address_placeholder', kind: 'text', label: 'Address placeholder', translatable: true, default: 'บ้านเลขที่ ถนน ซอย' },
    { name: 'province_label', kind: 'text', label: 'Province label', translatable: true, default: 'จังหวัด' },
    {
      name: 'provinces', kind: 'list', label: 'Provinces (dropdown options)',
      itemSchema: [{ name: 'name', kind: 'text', label: 'Province', translatable: true, default: '' }],
      default: DEFAULT_PROVINCES.map((name) => ({ name })), max: 100,
    },
    { name: 'postal_label', kind: 'text', label: 'Postal-code label', translatable: true, default: 'รหัสไปรษณีย์' },
    { name: 'postal_placeholder', kind: 'text', label: 'Postal-code placeholder', translatable: true, default: '10xxx' },
    ...pickCheckoutFields('collect_shipping_address'),
  ],
};

const descriptor: FnbBlockDescriptor = { id: 'block-fnb-checkout-address', component: BlockFnbCheckoutAddress, schema };
export default descriptor;
