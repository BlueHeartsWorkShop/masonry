const studies = [
  { title: ["Ochre dunes", "황토빛 모래 언덕"], height: 248, palette: ["#f3c585", "#b95030", "#743924"] },
  { title: ["Tidal pool", "조수 웅덩이"], height: 340, palette: ["#adcac0", "#387d76", "#194846"] },
  { title: ["Evening ridge", "저녁의 산등성이"], height: 218, palette: ["#e4cfdf", "#93769e", "#514460"] },
  { title: ["Canyon walls", "협곡 절벽"], height: 310, palette: ["#e5b191", "#ab5947", "#793627"] },
  { title: ["Pine valley", "소나무 계곡"], height: 214, palette: ["#ced5ad", "#668158", "#354e3d"] },
  { title: ["Low sun", "낮게 뜬 해"], height: 322, palette: ["#f3d595", "#c78545", "#794126"] },
  { title: ["Blue current", "푸른 물결"], height: 270, palette: ["#adcbd6", "#608ca5", "#2e536d"] },
  { title: ["Rose horizon", "장밋빛 지평선"], height: 220, palette: ["#efc1b7", "#b96d6c", "#713e4d"] },
  { title: ["Moss terraces", "이끼 계단"], height: 330, palette: ["#ded8a5", "#8e9257", "#505e3d"] },
  { title: ["Quiet inlet", "고요한 만"], height: 234, palette: ["#b9cfcb", "#64958d", "#375f64"] },
  { title: ["Amber cliffs", "호박빛 벼랑"], height: 305, palette: ["#efc48c", "#b86e42", "#8d462d"] },
  { title: ["Violet night", "보랏빛 밤"], height: 245, palette: ["#c6c7dd", "#777ca1", "#4a4e72"] },
];

const compositions = [
  `<circle cx="268" cy="83" r="44" fill="var(--moon)"/>
    <path d="M0 157Q108 90 214 154T360 126V365H0Z" fill="var(--mid)"/>
    <path d="M0 214Q122 115 224 192T360 186V365H0Z" fill="var(--deep)"/>
    <path d="M0 230Q121 139 217 204T360 204M0 246Q121 154 217 220T360 220M0 262Q121 170 217 236T360 236" class="lines"/>`,
  `<path d="M-24 177Q73 11 176 100T389 78V365H-24Z" fill="var(--mid)"/>
    <path d="M-24 253Q57 107 171 179T389 138V365H-24Z" fill="var(--deep)"/>
    <ellipse cx="236" cy="233" rx="76" ry="47" fill="var(--mid)" transform="rotate(-18 236 233)"/>
    <ellipse cx="236" cy="233" rx="51" ry="26" fill="var(--sky)" transform="rotate(-18 236 233)"/>
    <path d="M-24 268Q57 124 171 196M287 193Q339 169 389 154M-24 286Q57 141 156 208M303 199Q349 177 389 171" class="lines"/>`,
  `<circle cx="135" cy="80" r="43" fill="var(--moon)"/>
    <path d="M0 152L83 95l56 43 96-88 125 109v205H0Z" fill="var(--mid)"/>
    <path d="M0 190l106-70 106 63 86-54 62 32v203H0Z" fill="var(--deep)"/>
    <path d="m0 202 106-70 106 63 86-54 62 32m-360 41 106-70 106 63 86-54 62 32" class="lines"/>`,
  `<circle cx="177" cy="108" r="60" fill="var(--moon)"/>
    <path d="M0 33l92 59 55 96-26 176H0ZM360 21l-89 81-45 80 22 182h112Z" fill="var(--mid)"/>
    <path d="M0 103l71 62 43 96-17 103H0ZM360 86l-64 74-39 91 29 113h74Z" fill="var(--deep)"/>
    <path d="m0 124 63 58 43 92m-106-128 53 51 47 100M360 111l-56 64-38 94m94-137-46 58-41 102" class="lines"/>`,
  `<circle cx="254" cy="77" r="46" fill="var(--moon)"/>
    <path d="M0 132Q96 68 167 119T360 108V364H0Z" fill="var(--mid)"/>
    <path d="m0 194 38-48 20 24 46-69 49 79 25-41 46 56 57-57 35 27 44-47v246H0Z" fill="var(--deep)"/>
    <path d="M0 208q87-24 169-8t191-21M0 223q87-24 169-8t191-21" class="lines"/>`,
  `<circle cx="180" cy="164" r="106" fill="var(--moon)"/>
    <circle cx="180" cy="164" r="75" fill="none" stroke="var(--mid)" stroke-opacity=".5"/>
    <path d="M0 219Q76 164 176 217T360 212V364H0Z" fill="var(--mid)"/>
    <path d="M0 257Q77 208 180 261T360 244V364H0Z" fill="var(--deep)"/>
    <path d="M0 273Q77 224 180 277T360 260M0 289Q77 240 180 293T360 276M0 305Q77 256 180 309T360 292" class="lines"/>`,
];

export const gallery = studies.map(({ title, height, palette }, index) => {
  const [sky, mid, deep] = palette;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 ${height}">
    <style>svg{--sky:${sky};--mid:${mid};--deep:${deep};--moon:#fff0cc}.lines{fill:none;stroke:#fff0cc;stroke-width:1.4;stroke-opacity:.48}</style>
    <defs><pattern id="grain" width="7" height="9" patternUnits="userSpaceOnUse"><path d="M1 2h1m3 4h1" stroke="#fff" opacity=".17"/></pattern></defs>
    <path d="M0 0h360v${height}H0z" fill="${sky}"/>
    ${compositions[index % compositions.length]}
    <path d="M0 0h360v${height}H0z" fill="url(#grain)"/>
  </svg>`;

  return {
    title: { en: title[0], ko: title[1] },
    width: 360,
    height,
    src: `data:image/svg+xml,${encodeURIComponent(svg)}`,
  };
});

export function makeItems(start: number, count: number) {
  return Array.from({ length: count }, (_, index) => {
    const id = start + index;
    return { id, ...gallery[id % gallery.length] };
  });
}
