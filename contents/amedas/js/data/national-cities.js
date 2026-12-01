/**
 * 全国画面の主要都市。天気予報の全国図と同じ密度で、地図の周りにボックスを置く。
 */
import { pointsForPrefecture } from "./observation-points.js";

export const NATIONAL_CITIES = [
  { id: "sapporo", name: "札幌", prefecture: "hokkaido", stationName: "札幌", x: 86, y: 12 },
  { id: "sendai", name: "仙台", prefecture: "miyagi", stationName: "仙台", x: 86, y: 28 },
  { id: "niigata", name: "新潟", prefecture: "niigata", stationName: "新潟", x: 48, y: 36 },
  { id: "kanazawa", name: "金沢", prefecture: "ishikawa", stationName: "金沢", x: 26, y: 30 },
  { id: "tokyo", name: "東京", prefecture: "tokyo", stationName: "東京", x: 86, y: 52 },
  { id: "nagoya", name: "名古屋", prefecture: "aichi", stationName: "名古屋", x: 60, y: 76 },
  { id: "osaka", name: "大阪", prefecture: "osaka", stationName: "大阪", x: 42, y: 76 },
  { id: "hiroshima", name: "広島", prefecture: "hiroshima", stationName: "広島", x: 13, y: 46 },
  { id: "kochi", name: "高知", prefecture: "kochi", stationName: "高知", x: 30, y: 84 },
  { id: "fukuoka", name: "福岡", prefecture: "fukuoka", stationName: "福岡", x: 11, y: 64 },
  { id: "naha", name: "那覇", prefecture: "okinawa", stationName: "那覇", x: 10, y: 22 }
];

export function nationalCityPoint(city, contentId) {
  const list = pointsForPrefecture(city.prefecture, contentId);
  return list.find((item) => item.name === city.stationName)
    || list.find((item) => item.default)
    || list[0]
    || null;
}

export function nationalCityPoints(contentId) {
  return NATIONAL_CITIES.map((city) => {
    const point = nationalCityPoint(city, contentId);
    return point ? { ...point, prefName: city.name, prefSlug: city.prefecture, cityId: city.id } : null;
  }).filter(Boolean);
}
