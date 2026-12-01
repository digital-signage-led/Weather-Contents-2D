/**
 * 気象庁市町村（class20）とアメダス地点の橋渡し。
 * 地名UIは市町村、観測値は紐づくアメダス地点を使う。
 */
import { getPoint, pointsForPrefecture } from "./observation-points.js";
import { MUNICIPALITIES, MUNICIPALITY_META } from "./municipalities.js";

export { MUNICIPALITIES, MUNICIPALITY_META };

const GOJUON_ORDER = ["あ", "か", "さ", "た", "な", "は", "ま", "や", "ら", "わ", "他"];

export function municipalitiesForPrefecture(slug) {
  if (slug === "japan") return [];
  return MUNICIPALITIES.filter((item) => item.prefecture === slug);
}

export function getMunicipality(id) {
  return MUNICIPALITIES.find((item) => item.id === String(id || "")) || null;
}

export function municipalitiesByGojuon(slug) {
  const list = municipalitiesForPrefecture(slug);
  const groups = new Map(GOJUON_ORDER.map((key) => [key, []]));
  for (const item of list) {
    const key = groups.has(item.gojuon) ? item.gojuon : "他";
    groups.get(key).push(item);
  }
  return GOJUON_ORDER
    .map((key) => ({ key, label: key === "他" ? "他" : `${key}行`, items: groups.get(key) }))
    .filter((group) => group.items.length);
}

export function defaultMunicipality(slug) {
  const list = municipalitiesForPrefecture(slug);
  if (!list.length) return null;
  const preferred = list.find((item) => /市$/.test(item.name)) || list[0];
  return preferred;
}

export function municipalityForStation(prefectureSlug, stationId) {
  const list = municipalitiesForPrefecture(prefectureSlug);
  return list.find((item) => item.stationId === String(stationId || "")) || null;
}

export function placePointForMunicipality(muni, contentId) {
  if (!muni) return null;
  const station = getPoint(muni.stationId, muni.prefecture, contentId)
    || pointsForPrefecture(muni.prefecture, contentId)[0]
    || null;
  if (!station) return null;
  return {
    ...station,
    placeName: muni.name,
    municipalityId: muni.id,
    municipalityKana: muni.kana
  };
}
