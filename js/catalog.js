/**
 * 6カテゴリの公開URL契約（凍結）。パス・クエリは各プロジェクトの本番どおり。
 */

export const PREFECTURES = [
  { slug: "japan", name: "全国", region: "japan", regionName: "全国", national: true },
  { slug: "hokkaido", name: "北海道", region: "hokkaido", regionName: "北海道" },
  { slug: "aomori", name: "青森県", region: "tohoku", regionName: "東北" },
  { slug: "iwate", name: "岩手県", region: "tohoku", regionName: "東北" },
  { slug: "miyagi", name: "宮城県", region: "tohoku", regionName: "東北" },
  { slug: "akita", name: "秋田県", region: "tohoku", regionName: "東北" },
  { slug: "yamagata", name: "山形県", region: "tohoku", regionName: "東北" },
  { slug: "fukushima", name: "福島県", region: "tohoku", regionName: "東北" },
  { slug: "ibaraki", name: "茨城県", region: "kanto", regionName: "関東" },
  { slug: "tochigi", name: "栃木県", region: "kanto", regionName: "関東" },
  { slug: "gunma", name: "群馬県", region: "kanto", regionName: "関東" },
  { slug: "saitama", name: "埼玉県", region: "kanto", regionName: "関東" },
  { slug: "chiba", name: "千葉県", region: "kanto", regionName: "関東" },
  { slug: "tokyo", name: "東京都", region: "kanto", regionName: "関東" },
  { slug: "kanagawa", name: "神奈川県", region: "kanto", regionName: "関東" },
  { slug: "niigata", name: "新潟県", region: "hokuriku", regionName: "北陸" },
  { slug: "toyama", name: "富山県", region: "hokuriku", regionName: "北陸" },
  { slug: "ishikawa", name: "石川県", region: "hokuriku", regionName: "北陸" },
  { slug: "fukui", name: "福井県", region: "hokuriku", regionName: "北陸" },
  { slug: "yamanashi", name: "山梨県", region: "koshin", regionName: "甲信" },
  { slug: "nagano", name: "長野県", region: "koshin", regionName: "甲信" },
  { slug: "gifu", name: "岐阜県", region: "tokai", regionName: "東海" },
  { slug: "shizuoka", name: "静岡県", region: "tokai", regionName: "東海" },
  { slug: "aichi", name: "愛知県", region: "tokai", regionName: "東海" },
  { slug: "mie", name: "三重県", region: "tokai", regionName: "東海" },
  { slug: "shiga", name: "滋賀県", region: "kinki", regionName: "近畿" },
  { slug: "kyoto", name: "京都府", region: "kinki", regionName: "近畿" },
  { slug: "osaka", name: "大阪府", region: "kinki", regionName: "近畿" },
  { slug: "hyogo", name: "兵庫県", region: "kinki", regionName: "近畿" },
  { slug: "nara", name: "奈良県", region: "kinki", regionName: "近畿" },
  { slug: "wakayama", name: "和歌山県", region: "kinki", regionName: "近畿" },
  { slug: "tottori", name: "鳥取県", region: "chugoku", regionName: "中国" },
  { slug: "shimane", name: "島根県", region: "chugoku", regionName: "中国" },
  { slug: "okayama", name: "岡山県", region: "chugoku", regionName: "中国" },
  { slug: "hiroshima", name: "広島県", region: "chugoku", regionName: "中国" },
  { slug: "yamaguchi", name: "山口県", region: "chugoku", regionName: "中国" },
  { slug: "tokushima", name: "徳島県", region: "shikoku", regionName: "四国" },
  { slug: "kagawa", name: "香川県", region: "shikoku", regionName: "四国" },
  { slug: "ehime", name: "愛媛県", region: "shikoku", regionName: "四国" },
  { slug: "kochi", name: "高知県", region: "shikoku", regionName: "四国" },
  { slug: "fukuoka", name: "福岡県", region: "kyushu", regionName: "九州" },
  { slug: "saga", name: "佐賀県", region: "kyushu", regionName: "九州" },
  { slug: "nagasaki", name: "長崎県", region: "kyushu", regionName: "九州" },
  { slug: "kumamoto", name: "熊本県", region: "kyushu", regionName: "九州" },
  { slug: "oita", name: "大分県", region: "kyushu", regionName: "九州" },
  { slug: "miyazaki", name: "宮崎県", region: "kyushu", regionName: "九州" },
  { slug: "kagoshima", name: "鹿児島県", region: "kyushu", regionName: "九州" },
  { slug: "okinawa", name: "沖縄県", region: "okinawa", regionName: "沖縄" }
];

export const WEATHER_REGIONS = [
  { slug: "national", name: "全国", region: "japan", regionName: "全国" },
  { slug: "hokkaido", name: "北海道", region: "hokkaido", regionName: "北海道" },
  { slug: "tohoku", name: "東北", region: "tohoku", regionName: "東北" },
  { slug: "kanto", name: "関東", region: "kanto", regionName: "関東" },
  { slug: "chubu", name: "中部", region: "chubu", regionName: "中部" },
  { slug: "kinki", name: "近畿", region: "kinki", regionName: "近畿" },
  { slug: "chugoku", name: "中国", region: "chugoku", regionName: "中国" },
  { slug: "shikoku", name: "四国", region: "shikoku", regionName: "四国" },
  { slug: "kyushu", name: "九州", region: "kyushu", regionName: "九州" },
  { slug: "okinawa", name: "沖縄", region: "okinawa", regionName: "沖縄" }
];

/** 都道府県 slug → WBGT site_id */
export const WBGT_SITE_BY_PREF = {
  hokkaido: "sapporo",
  aomori: "aomori",
  iwate: "morioka",
  miyagi: "sendai",
  akita: "akita",
  yamagata: "yamagata",
  fukushima: "fukushima",
  ibaraki: "mito",
  tochigi: "utsunomiya",
  gunma: "maebashi",
  saitama: "saitama",
  chiba: "chiba",
  tokyo: "tokyo",
  kanagawa: "yokohama",
  niigata: "niigata",
  toyama: "toyama",
  ishikawa: "kanazawa",
  fukui: "fukui",
  yamanashi: "kofu",
  nagano: "nagano",
  gifu: "gifu",
  shizuoka: "shizuoka",
  aichi: "nagoya",
  mie: "tsu",
  shiga: "otsu",
  kyoto: "kyoto",
  osaka: "osaka",
  hyogo: "kobe",
  nara: "nara",
  wakayama: "wakayama",
  tottori: "tottori",
  shimane: "matsue",
  okayama: "okayama",
  hiroshima: "hiroshima",
  yamaguchi: "yamaguchi",
  tokushima: "tokushima",
  kagawa: "takamatsu",
  ehime: "matsuyama",
  kochi: "kochi",
  fukuoka: "fukuoka",
  saga: "saga",
  nagasaki: "nagasaki",
  kumamoto: "kumamoto",
  oita: "oita",
  miyazaki: "miyazaki",
  kagoshima: "kagoshima",
  okinawa: "naha"
};

export const WBGT_SITE_LABEL = {
  sapporo: "札幌市",
  aomori: "青森市",
  morioka: "盛岡市",
  sendai: "仙台市",
  akita: "秋田市",
  yamagata: "山形市",
  fukushima: "福島市",
  mito: "水戸市",
  utsunomiya: "宇都宮市",
  maebashi: "前橋市",
  saitama: "さいたま市",
  chiba: "千葉市",
  tokyo: "東京",
  yokohama: "横浜市",
  niigata: "新潟市",
  toyama: "富山市",
  kanazawa: "金沢市",
  fukui: "福井市",
  kofu: "甲府市",
  nagano: "長野市",
  gifu: "岐阜市",
  shizuoka: "静岡市",
  nagoya: "名古屋市",
  tsu: "津市",
  otsu: "大津市",
  kyoto: "京都市",
  osaka: "大阪市",
  kobe: "神戸市",
  nara: "奈良市",
  wakayama: "和歌山市",
  tottori: "鳥取市",
  matsue: "松江市",
  okayama: "岡山市",
  hiroshima: "広島市",
  yamaguchi: "山口市",
  tokushima: "徳島市",
  takamatsu: "高松市",
  matsuyama: "松山市",
  kochi: "高知市",
  fukuoka: "福岡市",
  saga: "佐賀市",
  nagasaki: "長崎市",
  kumamoto: "熊本市",
  oita: "大分市",
  miyazaki: "宮崎市",
  kagoshima: "鹿児島市",
  naha: "那覇市"
};

const WBGT_QS = "pitch=P3.47&inch=100&fit=0&viewport=0&embed=1&v=132";

export const CATEGORIES = [
  {
    id: "amedas",
    name: "観測情報（アメダス）",
    jma: "気象庁 アメダス",
    folder: "アメダス-コンテンツ2D",
    base: "https://digital-signage-led.github.io/led-amedas-signage/",
    admin: "https://digital-signage-led.github.io/led-amedas-signage/admin.html",
    local: "../アメダス-コンテンツ2D/",
    areaMode: "prefecture_with_japan",
    contents: [
      { id: "amedas_temp", name: "アメダス気温" },
      { id: "amedas_precip", name: "アメダス降水量" },
      { id: "amedas_wind", name: "アメダス風向・風速" }
    ],
    buildUrl(area, content, { local = false, pointId = "", cityId = "" } = {}) {
      const root = local ? this.local : this.base;
      const params = new URLSearchParams({
        prefecture: area,
        content
      });
      if (cityId) params.set("city", cityId);
      if (pointId) params.set("point", pointId);
      return `${root}index.html?${params.toString()}`;
    }
  },
  {
    id: "weather",
    name: "天気予報",
    jma: "気象庁 予報",
    folder: "天気予報-コンテンツ2D",
    base: "https://digital-signage-led.github.io/led-weather-signage/",
    admin: "https://digital-signage-led.github.io/led-weather-signage/",
    local: "../天気予報-コンテンツ2D/",
    areaMode: "weather_region",
    contents: [
      { id: "today_weather", name: "今日の天気" },
      { id: "today_precip", name: "今日の降水確率" },
      { id: "tomorrow_weather", name: "明日の天気" },
      { id: "tomorrow_precip", name: "明日の降水確率" },
      { id: "weekly_weather", name: "週間天気" },
      { id: "weekly_precip", name: "週間降水確率" }
    ],
    buildUrl(area, content, { local = false, orient = "landscape" } = {}) {
      const root = local ? this.local : this.base;
      const params = new URLSearchParams({
        region: area,
        content,
        v: "pref575"
      });
      if (orient === "portrait") params.set("orient", "portrait");
      return `${root}index.html?${params.toString()}`;
    }
  },
  {
    id: "rain",
    name: "雨雲レーダー",
    jma: "気象庁 降水ナウキャスト",
    folder: "雨、レーダー-コンテンツ2D",
    base: "https://digital-signage-led.github.io/led-rain-radar-signage/",
    admin: "https://digital-signage-led.github.io/led-rain-radar-signage/admin.html",
    local: "../雨、レーダー-コンテンツ2D/",
    areaMode: "prefecture_with_japan",
    contents: [{ id: "rain", name: "雨雲レーダー" }],
    buildUrl(area, content, { local = false } = {}) {
      const root = local ? this.local : this.base;
      return `${root}index.html?prefecture=${encodeURIComponent(area)}&content=${encodeURIComponent(content)}`;
    }
  },
  {
    id: "kikikuru",
    name: "キキクル（危険度）",
    jma: "気象庁 キキクル",
    folder: "キキクル-コンテンツ2D",
    base: "https://digital-signage-led.github.io/Cursor/%E3%82%AD%E3%82%AD%E3%82%AF%E3%83%AB-%E3%82%B3%E3%83%B3%E3%83%86%E3%83%B3%E3%83%842D/",
    admin: "https://digital-signage-led.github.io/Cursor/%E3%82%AD%E3%82%AD%E3%82%AF%E3%83%AB-%E3%82%B3%E3%83%B3%E3%83%86%E3%83%B3%E3%83%842D/admin/",
    local: "../キキクル-コンテンツ2D/",
    areaMode: "prefecture_only",
    contents: [{ id: "kikikuru", name: "キキクル" }],
    buildUrl(area, _content, { local = false } = {}) {
      const root = local ? this.local : this.base;
      return `${root}index.html?pref=${encodeURIComponent(area)}`;
    }
  },
  {
    id: "wbgt",
    name: "WBGT（暑さ指数）",
    jma: "環境省 WBGT / 気象庁",
    folder: "wbgt_2D_project",
    base: "https://digital-signage-led.github.io/Cursor/wbgt_2D_project/",
    admin: "https://digital-signage-led.github.io/Cursor/wbgt_2D_project/setup.html",
    local: "../wbgt_2D_project/",
    areaMode: "wbgt_site",
    contents: [{ id: "wbgt", name: "WBGT / 大雨" }],
    buildUrl(area, _content, { local = false } = {}) {
      const root = local ? this.local : this.base;
      const siteId = WBGT_SITE_BY_PREF[area] || "tokyo";
      return `${root}index.html?site_id=${encodeURIComponent(siteId)}&${WBGT_QS}`;
    }
  },
  {
    id: "disaster",
    name: "防災情報",
    jma: "気象庁 警報・台風・ナウキャスト",
    folder: "防災情報-コンテンツ2D",
    base: "https://digital-signage-led.github.io/led-disaster-signage/",
    admin: "https://digital-signage-led.github.io/led-disaster-signage/admin.html",
    local: "../防災情報-コンテンツ2D/",
    areaMode: "disaster",
    contents: [
      { id: "weather_warning", name: "気象警報・注意報" },
      { id: "early_warning", name: "早期注意情報" },
      { id: "typhoon", name: "台風情報" },
      { id: "lightning_nowcast", name: "雷ナウキャスト" },
      { id: "tornado_nowcast", name: "竜巻発生確度ナウキャスト" }
    ],
    buildUrl(area, content, { local = false } = {}) {
      const root = local ? this.local : this.base;
      const pref = content === "typhoon" ? "national" : area === "japan" ? "tokyo" : area;
      return `${root}index.html?prefecture=${encodeURIComponent(pref)}&content=${encodeURIComponent(content)}`;
    }
  }
];

export function getCategory(id) {
  return CATEGORIES.find((item) => item.id === id) || CATEGORIES[0];
}

export function getContent(category, contentId) {
  return category.contents.find((item) => item.id === contentId) || category.contents[0];
}

export function areasFor(category, contentId) {
  if (category.areaMode === "weather_region") return WEATHER_REGIONS;
  if (category.areaMode === "prefecture_only" || category.areaMode === "wbgt_site") {
    return PREFECTURES.filter((item) => !item.national);
  }
  if (category.areaMode === "disaster") {
    if (contentId === "typhoon") {
      return [{ slug: "national", name: "全国", region: "japan", regionName: "全国", national: true }];
    }
    return PREFECTURES.filter((item) => !item.national);
  }
  return PREFECTURES;
}

export function areasByRegion(areas) {
  const order = [];
  const map = new Map();
  for (const area of areas) {
    if (!map.has(area.region)) {
      map.set(area.region, { id: area.region, name: area.regionName, areas: [] });
      order.push(area.region);
    }
    map.get(area.region).areas.push(area);
  }
  return order.map((id) => map.get(id));
}

export function resolveArea(category, contentId, slug) {
  const list = areasFor(category, contentId);
  return list.find((item) => item.slug === slug) || list[0];
}
