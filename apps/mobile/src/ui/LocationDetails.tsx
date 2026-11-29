import React from 'react';
import { ActionSheetIOS, Alert, Linking, Platform, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { palette } from '../theme';
import type { Booking } from '../types';
import { AppText, useLocaleValue } from './base';
import { MotionPressable } from './motion';

export type LocationPoint = {
  key: string; title: string; address?: string | null;
  latitude?: number | null; longitude?: number | null;
  accuracyMeters?: number | null; detail?: string | null; accent?: string;
};

const words = (locale: string) => ({
  heading: locale === 'ar' ? 'تفاصيل الموقع' : locale === 'fr' ? 'Détails du lieu' : 'Location details',
  coordinates: locale === 'ar' ? 'الإحداثيات الدقيقة' : locale === 'fr' ? 'Coordonnées exactes' : 'Exact coordinates',
  open: locale === 'ar' ? 'افتح الاتجاهات' : locale === 'fr' ? 'Lancer le trajet' : 'Get directions',
  choose: locale === 'ar' ? 'اختر تطبيق الخرائط' : locale === 'fr' ? 'Choisir une carte' : 'Choose a maps app',
  pins: locale === 'ar' ? 'نقاط' : locale === 'fr' ? 'repères' : 'pins',
  osm: locale === 'ar' ? 'خريطة الويب' : locale === 'fr' ? 'Carte web' : 'OpenStreetMap (web)',
  cancel: locale === 'ar' ? 'إلغاء' : locale === 'fr' ? 'Annuler' : 'Cancel',
  missing: locale === 'ar' ? 'اطلب من العميل تثبيت النقطة على الخريطة لتسهيل الوصول.' : locale === 'fr' ? 'Demandez au client de placer le repère sur la carte.' : 'Ask the customer to pin this exact spot on the map.',
  accuracy: locale === 'ar' ? 'دقة GPS' : locale === 'fr' ? 'Précision GPS' : 'GPS accuracy',
  failed: locale === 'ar' ? 'تعذر فتح تطبيق الخرائط.' : locale === 'fr' ? 'Impossible d’ouvrir l’application de cartes.' : 'Could not open the maps app.',
});

export function bookingLocationPoints(booking: Booking, locale: string): LocationPoint[] {
  const labels = locale === 'ar'
    ? ['موقع الاستلام', 'موقع التسليم']
    : locale === 'fr' ? ['Point de prise en charge', 'Point de livraison'] : ['Pickup location', 'Delivery location'];
  return [
    { key: 'pickup', title: labels[0], address: booking.pickup_address, latitude: booking.pickup_latitude, longitude: booking.pickup_longitude, accent: '#279B84' },
    ...(booking.destination_address || booking.destination_latitude != null || booking.destination_longitude != null
      ? [{ key: 'destination', title: labels[1], address: booking.destination_address, latitude: booking.destination_latitude, longitude: booking.destination_longitude, accent: '#D76B7A' }]
      : []),
  ];
}

function valid(point: LocationPoint) {
  return point.latitude != null && point.longitude != null
    && Number.isFinite(point.latitude) && Number.isFinite(point.longitude)
    && point.latitude >= -90 && point.latitude <= 90
    && point.longitude >= -180 && point.longitude <= 180;
}
const webUrl = (lat: number, lng: number) => `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=18/${lat}/${lng}`;

export async function openLocationInMaps(point: LocationPoint, locale: string) {
  if (!valid(point)) return;
  const lat = point.latitude!, lng = point.longitude!, label = encodeURIComponent(point.title);
  const fallback = webUrl(lat, lng);
  if (Platform.OS === 'android') {
    try { await Linking.openURL(`geo:${lat},${lng}?q=${lat},${lng}(${label})`); }
    catch { await Linking.openURL(fallback).catch(() => undefined); }
    return;
  }
  if (Platform.OS === 'ios') {
    const choices = [
      { name: 'Apple Maps', scheme: 'maps://', url: `maps://?daddr=${lat},${lng}&q=${label}` },
      { name: 'Google Maps', scheme: 'comgooglemaps://', url: `comgooglemaps://?daddr=${lat},${lng}&directionsmode=driving` },
      { name: 'Waze', scheme: 'waze://', url: `waze://?ll=${lat},${lng}&navigate=yes` },
    ];
    const installed: typeof choices = [];
    for (const choice of choices) {
      try { if (await Linking.canOpenURL(choice.scheme)) installed.push(choice); } catch { /* unavailable app */ }
    }
    const text = words(locale);
    if (!installed.length) {
      await Linking.openURL(fallback).catch(() => Alert.alert(text.choose, text.failed));
      return;
    }
    const options = [...installed.map((x) => x.name), text.osm, text.cancel];
    ActionSheetIOS.showActionSheetWithOptions(
      { title: text.choose, options, cancelButtonIndex: options.length - 1, userInterfaceStyle: 'light' },
      (index) => {
        if (index === options.length - 1) return;
        const url = index < installed.length ? installed[index].url : fallback;
        void Linking.openURL(url).catch(() => Alert.alert(text.choose, text.failed));
      },
    );
    return;
  }
  await Linking.openURL(fallback).catch(() => undefined);
}

export function LocationDetails({ points, locale, showMissingPin = false, compact = false }: {
  points: LocationPoint[]; locale: string; showMissingPin?: boolean; compact?: boolean;
}) {
  const { isRtl } = useLocaleValue();
  const text = words(locale);
  const visible = points.filter((p) => Boolean(p.address) || valid(p));
  if (!visible.length) return null;
  return (
    <View style={[styles.wrap, compact && styles.compact]}>
      <View style={[styles.heading, isRtl && styles.reverse]}>
        <View style={styles.headingIcon}><Ionicons name="navigate-outline" size={14} color={palette.jadeDeep} /></View>
        <AppText variant="label" style={{ flex: 1 }}>{text.heading}</AppText>
        <AppText variant="caption" style={styles.count}>{visible.filter(valid).length}/{visible.length} {text.pins}</AppText>
      </View>
      {visible.map((point) => {
        const pinned = valid(point), color = point.accent ?? palette.jadeDeep;
        const coords = pinned ? `${point.latitude!.toFixed(6)}, ${point.longitude!.toFixed(6)}` : '';
        return (
          <View key={point.key} style={[styles.card, { borderLeftColor: color }, isRtl && styles.rtlCard]}>
            <View style={[styles.pointTop, isRtl && styles.reverse]}>
              <View style={[styles.pointIcon, { backgroundColor: color + '16' }]}>
                <Ionicons name={point.key === 'destination' ? 'flag-outline' : point.key === 'provider-live' ? 'car-outline' : 'location-outline'} size={15} color={color} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="label">{point.title}</AppText>
                {point.address ? <AppText variant="caption" tone="muted">{point.address}</AppText> : null}
              </View>
              <AppText variant="caption" style={pinned ? styles.pinned : styles.addressOnly}>
                {pinned ? (locale === 'ar' ? 'مثبت' : locale === 'fr' ? 'ÉPINGLÉ' : 'PINNED') : (locale === 'ar' ? 'عنوان فقط' : locale === 'fr' ? 'ADRESSE SEULE' : 'ADDRESS ONLY')}
              </AppText>
            </View>
            {pinned ? (
              <View style={[styles.coords, isRtl && styles.reverse]}>
                <Ionicons name="locate-outline" size={13} color={palette.muted} />
                <View style={{ flex: 1 }}>
                  <AppText variant="caption" tone="faint">{text.coordinates}</AppText>
                  <AppText variant="caption" selectable style={styles.coordText}>{coords}</AppText>
                </View>
                {point.accuracyMeters != null ? <AppText variant="caption" tone="muted">{text.accuracy} ±{Math.round(point.accuracyMeters)}m</AppText> : null}
              </View>
            ) : showMissingPin ? <AppText variant="caption" tone="amber">{text.missing}</AppText> : null}
            {point.detail ? <AppText variant="caption" tone="muted">{point.detail}</AppText> : null}
            {pinned ? (
              <MotionPressable accessibilityRole="button" onPress={() => void openLocationInMaps(point, locale)} style={styles.open} contentStyle={[styles.openContent, isRtl && styles.reverse]}>
                <Ionicons name="navigate" size={14} color="#FFF" />
                <AppText variant="label" style={{ color: '#FFF', fontSize: 11 }}>{text.open}</AppText>
                <View style={{ flex: 1 }} />
                <Ionicons name="open-outline" size={14} color="#FFF" />
              </MotionPressable>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 12, gap: 8 }, compact: { marginTop: 8, gap: 7 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headingIcon: { width: 26, height: 26, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E9F4F1' },
  count: { color: '#61756F', fontSize: 9, backgroundColor: '#F0F4F2', overflow: 'hidden', borderRadius: 20, paddingHorizontal: 8, paddingVertical: 4 },
  card: { borderRadius: 13, borderWidth: 1, borderColor: 'rgba(40,75,68,0.10)', borderLeftWidth: 3, backgroundColor: '#FBFCFA', padding: 10, gap: 8 },
  rtlCard: { borderLeftWidth: 1, borderRightWidth: 3 },
  pointTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pointIcon: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  pinned: { color: '#207A68', backgroundColor: '#EAF5F0', borderRadius: 20, overflow: 'hidden', paddingHorizontal: 7, paddingVertical: 4, fontSize: 9 },
  addressOnly: { color: '#986B31', backgroundColor: '#F8F1E6', borderRadius: 20, overflow: 'hidden', paddingHorizontal: 7, paddingVertical: 4, fontSize: 9 },
  coords: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: '#F2F5F4', borderRadius: 9, paddingHorizontal: 9, paddingVertical: 7 },
  coordText: { color: '#354B46', fontSize: 11, fontWeight: '700', letterSpacing: 0.25 },
  open: { minHeight: 37, borderRadius: 10, backgroundColor: '#1B7868', paddingHorizontal: 11 },
  openContent: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 7 },
  reverse: { flexDirection: 'row-reverse' },
});
