import './rail-garments.css';

const garments = [
  {
    fabric: '#a6684c',
    body: 'M49 39 57 33Q72 46 87 33L97 39l22 8 17 34-24 13-11-19 2 57Q72 137 41 132l2-57-11 19L8 81l17-34Z',
    seams: 'M56 36Q72 52 88 36M49 40Q45 53 43 74m52-34q4 13 6 34M14 78l17 10m99-10-17 10M43 127q29 4 58 0',
    details: 'M81 63h12v10l-6 3-6-3Z'
  },
  {
    fabric: '#495854',
    body: 'm44 43 12-10 16 6 16-6 12 10 12 7 22 62-18 11-15-35 3 43q-31 6-64 0l3-43-15 35-18-11 22-62Z',
    seams: 'm56 34-4 15 13-2 7 14 7-14 13 2-4-15M72 60v72M44 44q5 18-1 44m57-44q-5 18 1 44m-87 18 15 7m101-7-15 7m-73 11q31 5 60 0',
    details: 'M51 67h13v16H51Zm29 0h13v16H80ZM51 99l11-3m31 3-11-3M75 70h1m-1 13h1m-1 14h1m-1 14h1'
  },
  {
    fabric: '#817664',
    body: 'M52 41Q49 25 60 19q12-7 24 0 11 6 8 22l15 7 17 17 9 54-18 5-12-41-1 48q-30 6-60 0l-1-48-12 41-18-5 9-54 17-17Z',
    seams: 'M53 40q19-18 38 0L72 55Zm19 15 7 22m-7-22-6 20M40 61l1 22m63-22-1 22M13 112l17 5m101-5-17 5m-72 8q30 6 60 0',
    details: 'M61 95h22l11 17H50Z'
  },
  {
    fabric: '#526776',
    body: 'm45 41 13-8 14 9 14-9 13 8c-4 22 2 33 10 43l-5 47q-32 6-64 0l-5-47c8-10 14-21 10-43Z',
    seams: 'm59 36 13 12 13-12m-13 9v85M47 44c3 21-3 34-9 42m59-42c-3 21 3 34 9 42M41 125q31 6 62 0M50 61h44M46 83h52m-54 22h56',
    details: 'm52 97 13-8m27 8-13-8'
  },
  {
    fabric: '#a7987a',
    body: 'm48 41 13-8q11 9 22 0l13 8 16 8 20 62-19 6-12-37 2 53H41l2-53-12 37-19-6 20-62Z',
    seams: 'M58 35q14 13 28 0M52 40 43 80m49-40 9 40m-85 25 15 5m97-5-15 5M43 126h58',
    details: 'M69 47h6v15h-6m3-11h.1m-.1 6h.1'
  },
];

export function RailGarment({index}) {
  const garment = garments[index % garments.length];
  return (
    <svg className="rail-garment" viewBox="0 0 144 152" aria-hidden="true" style={{'--garment-fabric':garment.fabric}}>
      <path className="rail-garment-hanger" d="M66 4a6 6 0 0 1 12 0c0 4-6 5-6 10v9L29 45h86L72 23" />
      <path className="rail-garment-fabric" d={garment.body} />
      <path className="rail-garment-seams" d={garment.seams} />
      <path className="rail-garment-details" d={garment.details} />
    </svg>
  );
}
