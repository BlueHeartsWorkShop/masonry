const scenes = [
  { name: "Saltwater Cove", sky: "#f0cba7", sun: "#fff2cd", ridge: "#5b8e86", coast: "#1f554f", water: "#91c6b9" },
  { name: "Juniper Ridge", sky: "#e1c6d8", sun: "#ffdfbb", ridge: "#818190", coast: "#465565", water: "#a8a7bd" },
  { name: "Copper Bluffs", sky: "#f3b58f", sun: "#ffebc4", ridge: "#b87565", coast: "#794950", water: "#df9f81" },
  { name: "Glacier Lake", sky: "#b7d9e8", sun: "#eaf4dc", ridge: "#6999ae", coast: "#2c607b", water: "#9bcad5" },
  { name: "Fern Valley", sky: "#c0d7b3", sun: "#fbefb8", ridge: "#7c9c73", coast: "#3c624b", water: "#a8c7a8" },
  { name: "Dusk Point", sky: "#c5badd", sun: "#ffe0cb", ridge: "#85709c", coast: "#51436d", water: "#ada4c8" },
];

export function artwork(index: number, width = 640, height = 480) {
  const scene = scenes[index % scenes.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 640 480" preserveAspectRatio="xMidYMid slice">
    <path fill="${scene.sky}" d="M0 0h640v480H0z"/>
    <circle cx="${150 + (index % 5) * 74}" cy="132" r="58" fill="${scene.sun}"/>
    <path fill="${scene.ridge}" d="M0 276 112 175l48 47 89-89 138 133 74-62 179 83v193H0z"/>
    <path fill="${scene.water}" d="M0 301c137-13 234 17 371 5 108-9 181-11 269-5v179H0z"/>
    <path fill="none" stroke="${scene.sun}" stroke-width="3" opacity=".64" d="M75 332h142m37 0h51m57 23h139m-85 29h109m-391-6h76"/>
    <path fill="${scene.coast}" d="M0 330c118 17 152 65 280 84 124 18 245-24 360-59v125H0z"/>
  </svg>`;
  return {
    name: scene.name,
    alt: `Illustrated mountains and water at ${scene.name}`,
    src: `data:image/svg+xml,${encodeURIComponent(svg)}`,
  };
}
