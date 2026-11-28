import React, { useMemo, useState } from 'react';
import { Alert, Linking, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Locale } from '@wessali/i18n';
import { AppText, GlassCard, Page, SectionHeading, useLocaleValue } from '../ui/base';
import { Field, IconButton } from '../ui/controls';
import { MotionPressable } from '../ui/motion';
import { palette } from '../theme';

type Localized = Record<Locale, string>;
type Category = 'bills' | 'mobile' | 'nearby';
type Entry = {
  id: string;
  category: Category;
  title: Localized;
  description: Localized;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  accent: string;
  url?: string;
  mapQuery?: Localized;
};

const labels: Record<Locale, {
  title: string;
  intro: string;
  search: string;
  bills: string;
  mobile: string;
  nearby: string;
  openOfficial: string;
  findNearby: string;
  safetyTitle: string;
  safetyBody: string;
  empty: string;
  openErrorTitle: string;
  openErrorBody: string;
}> = {
  en: {
    title: 'Daily services',
    intro: 'Quick access to useful Algerian portals and nearby everyday services.',
    search: 'Search bills, operators or local services',
    bills: 'Bills & public utilities',
    mobile: 'Mobile & internet',
    nearby: 'Find nearby',
    openOfficial: 'Open official portal',
    findNearby: 'Find on map',
    safetyTitle: 'Payments stay with the provider',
    safetyBody: 'Payment links open the provider’s own website. Wessali never asks for your card number, PIN or SMS verification code.',
    empty: 'No services match this search.',
    openErrorTitle: 'Could not open this link',
    openErrorBody: 'Check your internet connection and try again.',
  },
  fr: {
    title: 'Services du quotidien',
    intro: 'Accès rapide aux portails algériens utiles et aux services de proximité.',
    search: 'Rechercher une facture, un opérateur ou un service',
    bills: 'Factures et services publics',
    mobile: 'Téléphonie et Internet',
    nearby: 'À proximité',
    openOfficial: 'Ouvrir le portail officiel',
    findNearby: 'Voir sur la carte',
    safetyTitle: 'Le paiement reste chez le fournisseur',
    safetyBody: 'Les liens de paiement ouvrent le site du fournisseur. Wessali ne demande jamais votre numéro de carte, code PIN ou code SMS.',
    empty: 'Aucun service ne correspond à cette recherche.',
    openErrorTitle: 'Impossible d’ouvrir ce lien',
    openErrorBody: 'Vérifiez votre connexion Internet puis réessayez.',
  },
  ar: {
    title: 'خدمات الحياة اليومية',
    intro: 'وصول سريع إلى البوابات الجزائرية المفيدة والخدمات القريبة منك.',
    search: 'ابحث عن فاتورة أو متعامل أو خدمة قريبة',
    bills: 'الفواتير والخدمات العمومية',
    mobile: 'الهاتف والإنترنت',
    nearby: 'خدمات بالقرب منك',
    openOfficial: 'فتح الموقع الرسمي',
    findNearby: 'البحث على الخريطة',
    safetyTitle: 'الدفع يتم لدى الجهة الرسمية',
    safetyBody: 'روابط الدفع تفتح موقع مقدم الخدمة مباشرة. وصلي لا يطلب رقم بطاقتك أو الرقم السري أو رمز التحقق عبر SMS.',
    empty: 'لا توجد خدمات تطابق هذا البحث.',
    openErrorTitle: 'تعذر فتح الرابط',
    openErrorBody: 'تحقق من اتصال الإنترنت ثم أعد المحاولة.',
  },
};

const entries: Entry[] = [
  {
    id: 'algerie-telecom',
    category: 'bills',
    title: { en: 'Algérie Télécom', fr: 'Algérie Télécom', ar: 'اتصالات الجزائر' },
    description: {
      en: 'Pay a landline or internet bill and access Idoom recharge.',
      fr: 'Régler une facture fixe ou Internet et accéder au rechargement Idoom.',
      ar: 'تسديد فاتورة الهاتف الثابت أو الإنترنت وإعادة تعبئة Idoom.',
    },
    icon: 'wifi-outline',
    accent: '#247DB8',
    url: 'https://paiement.algerietelecom.dz/?p=facture_paiement',
  },
  {
    id: 'sonelgaz',
    category: 'bills',
    title: { en: 'Sonelgaz', fr: 'Sonelgaz', ar: 'سونلغاز' },
    description: {
      en: 'Official customer information for electricity and gas bills.',
      fr: 'Espace officiel pour les clients et les factures d’électricité et de gaz.',
      ar: 'فضاء الزبائن الرسمي لفواتير الكهرباء والغاز.',
    },
    icon: 'flash-outline',
    accent: '#D69A36',
    url: 'https://www.sonelgaz.dz/ar/category/espace-clients-ar',
  },
  {
    id: 'ade',
    category: 'bills',
    title: { en: 'Algérienne des Eaux (ADE)', fr: 'Algérienne des Eaux (ADE)', ar: 'الجزائرية للمياه' },
    description: {
      en: 'Official water-bill payment portal; check the bill details before paying.',
      fr: 'Portail officiel de paiement des factures d’eau. Vérifiez les références avant paiement.',
      ar: 'بوابة تسديد فاتورة المياه الرسمية. تحقق من بيانات الفاتورة قبل الدفع.',
    },
    icon: 'water-outline',
    accent: '#249CB6',
    url: 'https://www.ade.dz/e-paiement/index.php?p=4',
  },
  {
    id: 'algerie-poste',
    category: 'bills',
    title: { en: 'Algérie Poste', fr: 'Algérie Poste', ar: 'بريد الجزائر' },
    description: {
      en: 'Official postal portal and information about postal-account services.',
      fr: 'Portail officiel et informations sur les services du compte postal.',
      ar: 'الموقع الرسمي ومعلومات خدمات الحساب البريدي.',
    },
    icon: 'mail-outline',
    accent: '#D19A35',
    url: 'https://www.poste.dz/',
  },
  {
    id: 'djezzy',
    category: 'mobile',
    title: { en: 'Djezzy', fr: 'Djezzy', ar: 'جازي' },
    description: {
      en: 'Official online mobile-credit recharge and line services.',
      fr: 'Rechargement officiel du crédit mobile et services de ligne.',
      ar: 'إعادة تعبئة الرصيد وخدمات الخط عبر الموقع الرسمي.',
    },
    icon: 'cellular-outline',
    accent: '#DA4551',
    url: 'https://www.djezzy.dz/recharge',
  },
  {
    id: 'mobilis',
    category: 'mobile',
    title: { en: 'Mobilis', fr: 'Mobilis', ar: 'موبيليس' },
    description: {
      en: 'Official recharge services and E-rselli information.',
      fr: 'Services officiels de recharge et informations E-rselli.',
      ar: 'خدمات التعبئة الرسمية ومعلومات E-rselli.',
    },
    icon: 'phone-portrait-outline',
    accent: '#2A9B68',
    url: 'https://mobilis.dz/services',
  },
  {
    id: 'ooredoo',
    category: 'mobile',
    title: { en: 'Ooredoo', fr: 'Ooredoo', ar: 'أوريدو' },
    description: {
      en: 'Official line-management services, My Ooredoo and Stormili.',
      fr: 'Services officiels de gestion de ligne, My Ooredoo et Stormili.',
      ar: 'خدمات إدارة الخط وMy Ooredoo وStormili عبر الموقع الرسمي.',
    },
    icon: 'phone-portrait-outline',
    accent: '#B52F83',
    url: 'https://www.ooredoo.dz/fr/particuliers/services',
  },
  {
    id: 'nearby-post',
    category: 'nearby',
    title: { en: 'Post offices', fr: 'Bureaux de poste', ar: 'مكاتب البريد' },
    description: {
      en: 'Search for a nearby Algérie Poste office.',
      fr: 'Trouver un bureau Algérie Poste à proximité.',
      ar: 'ابحث عن مكتب بريد الجزائر بالقرب منك.',
    },
    icon: 'business-outline',
    accent: '#D19A35',
    mapQuery: {
      en: 'Algérie Poste post office near me',
      fr: 'bureau de poste Algérie Poste près de moi',
      ar: 'مكتب بريد الجزائر قريب مني',
    },
  },
  {
    id: 'nearby-atm',
    category: 'nearby',
    title: { en: 'Cash machines (ATM)', fr: 'Distributeurs automatiques', ar: 'موزعات الأموال الآلية' },
    description: {
      en: 'Find nearby ATMs and check availability with the bank.',
      fr: 'Trouver un distributeur proche. Vérifiez sa disponibilité auprès de la banque.',
      ar: 'اعثر على موزع آلي قريب وتحقق من توفره لدى البنك.',
    },
    icon: 'card-outline',
    accent: '#247DB8',
    mapQuery: {
      en: 'ATM cash machine near me',
      fr: 'distributeur automatique de billets près de moi',
      ar: 'موزع آلي للأموال قريب مني',
    },
  },
  {
    id: 'nearby-grocery',
    category: 'nearby',
    title: { en: 'Grocery shops and markets', fr: 'Épiceries et marchés', ar: 'محلات المواد الغذائية والأسواق' },
    description: {
      en: 'Find local grocery shops and neighborhood markets.',
      fr: 'Trouver des épiceries et des marchés de quartier.',
      ar: 'اعثر على محلات المواد الغذائية والأسواق القريبة.',
    },
    icon: 'cart-outline',
    accent: '#26976F',
    mapQuery: {
      en: 'grocery store and local market near me',
      fr: 'épicerie et marché de proximité près de moi',
      ar: 'محل مواد غذائية وسوق قريب مني',
    },
  },
  {
    id: 'nearby-mechanic',
    category: 'nearby',
    title: { en: 'Car repair and tyre shops', fr: 'Garages et vulcanisateurs', ar: 'الميكانيكيون ومحلات العجلات' },
    description: {
      en: 'Search for nearby mechanics and tyre-repair shops.',
      fr: 'Rechercher un mécanicien ou un vulcanisateur à proximité.',
      ar: 'ابحث عن ميكانيكي أو محل إصلاح العجلات بالقرب منك.',
    },
    icon: 'car-sport-outline',
    accent: '#D95768',
    mapQuery: {
      en: 'car mechanic and tyre repair near me',
      fr: 'garage automobile et vulcanisateur près de moi',
      ar: 'ميكانيكي سيارات وإصلاح العجلات قريب مني',
    },
  },
  {
    id: 'nearby-home-repair',
    category: 'nearby',
    title: { en: 'Plumbers and electricians', fr: 'Plombiers et électriciens', ar: 'السباكون والكهربائيون' },
    description: {
      en: 'Find local home-maintenance providers.',
      fr: 'Trouver des artisans pour les réparations à domicile.',
      ar: 'اعثر على حرفيين لإصلاحات المنزل.',
    },
    icon: 'construct-outline',
    accent: '#9B7BCB',
    mapQuery: {
      en: 'plumber and electrician near me',
      fr: 'plombier et électricien près de moi',
      ar: 'سباك وكهربائي قريب مني',
    },
  },
  {
    id: 'nearby-parcels',
    category: 'nearby',
    title: { en: 'Parcel and courier services', fr: 'Envoi de colis et coursiers', ar: 'إرسال الطرود وخدمات التوصيل' },
    description: {
      en: 'Find parcel drop-off points and local courier services.',
      fr: 'Trouver des points de dépôt et des services de livraison de colis.',
      ar: 'اعثر على نقاط إرسال الطرود وخدمات التوصيل المحلية.',
    },
    icon: 'cube-outline',
    accent: '#247DB8',
    mapQuery: {
      en: 'parcel shipping and courier service near me',
      fr: 'envoi de colis et coursier près de moi',
      ar: 'إرسال الطرود وخدمات التوصيل قريب مني',
    },
  },
];

const groups: Category[] = ['bills', 'mobile', 'nearby'];

export function DailyServicesScreen({ locale, onBack }: { locale: Locale; onBack: () => void }) {
  const [search, setSearch] = useState('');
  const { isRtl } = useLocaleValue();
  const copy = labels[locale];
  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return entries;
    return entries.filter((entry) =>
      (entry.title[locale] + ' ' + entry.description[locale]).toLocaleLowerCase().includes(query),
    );
  }, [locale, search]);

  async function openEntry(entry: Entry) {
    const url = entry.url ??
      ('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(entry.mapQuery?.[locale] ?? 'services near me'));
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert(copy.openErrorTitle, copy.openErrorBody);
    }
  }

  return (
    <Page topSpace={8} bottomSpace={26}>
      <View style={[styles.header, isRtl && styles.rowReverse]}>
        <IconButton icon={isRtl ? 'arrow-forward' : 'arrow-back'} label={locale === 'ar' ? 'رجوع' : locale === 'fr' ? 'Retour' : 'Back'} onPress={onBack} />
        <View style={{ flex: 1, gap: 3 }}>
          <AppText variant="h2">{copy.title}</AppText>
          <AppText variant="caption" tone="muted">{copy.intro}</AppText>
        </View>
      </View>

      <Field value={search} onChangeText={setSearch} placeholder={copy.search} icon="search-outline" autoCapitalize="none" />

      {groups.map((group) => {
        const visible = filtered.filter((entry) => entry.category === group);
        if (!visible.length) return null;
        return (
          <View key={group} style={{ gap: 10 }}>
            <SectionHeading title={copy[group]} />
            {visible.map((entry) => (
              <MotionPressable key={entry.id} accessibilityRole="button" accessibilityLabel={entry.title[locale]} onPress={() => void openEntry(entry)}>
                <GlassCard padding={13} radius={18}>
                  <View style={[styles.cardRow, isRtl && styles.rowReverse]}>
                    <View style={[styles.icon, { backgroundColor: entry.accent + '18' }]}>
                      <Ionicons name={entry.icon} size={20} color={entry.accent} />
                    </View>
                    <View style={{ flex: 1, gap: 4 }}>
                      <AppText variant="bodyStrong">{entry.title[locale]}</AppText>
                      <AppText variant="caption" tone="muted">{entry.description[locale]}</AppText>
                      <AppText variant="caption" style={{ color: palette.jadeBright, marginTop: 3 }}>
                        {entry.url ? copy.openOfficial : copy.findNearby}
                      </AppText>
                    </View>
                    <Ionicons name={isRtl ? 'open-outline' : 'arrow-up-right'} size={18} color={palette.jadeBright} />
                  </View>
                </GlassCard>
              </MotionPressable>
            ))}
          </View>
        );
      })}

      {filtered.length === 0 ? (
        <GlassCard padding={18}>
          <AppText variant="caption" tone="muted" align="center">{copy.empty}</AppText>
        </GlassCard>
      ) : null}

      <GlassCard padding={15} radius={18}>
        <View style={[styles.safetyRow, isRtl && styles.rowReverse]}>
          <Ionicons name="shield-checkmark-outline" size={19} color={palette.jade} />
          <View style={{ flex: 1, gap: 5 }}>
            <AppText variant="bodyStrong">{copy.safetyTitle}</AppText>
            <AppText variant="caption" tone="muted">{copy.safetyBody}</AppText>
          </View>
        </View>
      </GlassCard>
    </Page>
  );
}

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  icon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  safetyRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
});
