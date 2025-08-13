/* tiny helpers */
const $ = (s, r=document)=>r.querySelector(s);
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

/* rules: keep simple & transparent */
const cropRules = [
  {ph:[6.0,7.5], textures:['Loamy','Clayey'], crops:['Wheat','Mustard','Chickpea'], regions:['North','Central','West']},
  {ph:[5.5,7.0], textures:['Loamy','Sandy'], crops:['Rice','Tur (Arhar)','Sugarcane'], regions:['East','South','North-East']},
  {ph:[6.0,8.0], textures:['Loamy','Sandy'], crops:['Maize','Cotton','Groundnut','Soybean'], regions:['West','Central','South']},
  {ph:[5.0,6.5], textures:['Sandy','Loamy'], crops:['Tea','Arecanut','Black pepper'], regions:['South','North-East']},
  {ph:[6.0,7.0], textures:['Clayey','Loamy'], crops:['Paddy','Jute'], regions:['East','North-East']},
  {ph:[6.0,7.5], textures:['Loamy'], crops:['Onion','Tomato','Brinjal','Chilli'], regions:['All']}
];

/* nutrient thresholds (rough, illustrative) */
const thresholds = {
  N:{low:280, high:450},
  P:{low:22,  high:45},
  K:{low:200, high:300},
  OM:{low:1.2, ok:2.0},
  EC:{slight:1, moderate:2},
  micron:{Zn:1.0, Fe:4.5, B:0.5}
};

/* scoring (0..100) */
function scoreSoil({ph, ec, n, p, k, om, texture, moisture}){
  let score = 100;

  // pH penalty
  const phIdeal=[6.3,7.4];
  if(ph < phIdeal[0]) score -= clamp((phIdeal[0]-ph)*12, 0, 22);
  if(ph > phIdeal[1]) score -= clamp((ph-phIdeal[1])*12, 0, 22);

  // EC penalty
  if(ec > thresholds.EC.moderate) score -= 18;
  else if(ec > thresholds.EC.slight) score -= 8;

  // OM benefit/penalty
  if(om < thresholds.OM.low) score -= 14;
  else if(om < thresholds.OM.ok) score -= 6;
  else score += 2; // small bonus

  // NPK penalties for being below "low" or above "high" (luxury/salt risk)
  const npk = [
    {val:n, thr:thresholds.N},
    {val:p, thr:thresholds.P},
    {val:k, thr:thresholds.K}
  ];
  npk.forEach(({val,thr})=>{
    if(val < thr.low) score -= 10;
    else if(val < thr.high) score -= 3;
    else score -= 1; // slight
  });

  // texture + moisture sanity
  if(texture==='Sandy' && moisture < 15) score -= 6;
  if(texture==='Clayey' && moisture > 35) score -= 6;

  return clamp(Math.round(score), 0, 100);
}

function scoreBadgeClass(s){
  if(s>=75) return 'good';
  if(s>=50) return 'ok';
  return 'poor';
}

/* analysis + recommendations */
function analyze(input){
  const {region, ph, ec, n, p, k, om, texture, moisture, zn, fe, b,
         drainage, slope, irrigation, prevCrop, issues} = input;

  // Crop matching by simple rules + preference for seasons implied by pH/texture
  const matches = [];
  for(const r of cropRules){
    if(r.regions[0]!=='All' && !r.regions.includes(region)) continue;
    if(!r.textures.includes(texture)) continue;
    if(ph < r.ph[0] || ph > r.ph[1]) continue;
    matches.push(...r.crops);
  }
  const crops = [...new Set(matches)];
  // rank tweaks
  const rank = crop => {
    let s = 0;
    if(/Rice|Paddy/.test(crop) && (texture==='Clayey' || moisture>=25)) s+=2;
    if(/Wheat/.test(crop) && ph>=6.2 && ph<=7.8) s+=2;
    if(/Cotton/.test(crop) && ec<=1.5) s+=1;
    if(/Groundnut|Soybean/.test(crop) && om>=1.2) s+=1;
    return s;
  };
  const topCrops = crops.sort((a,b)=>rank(b)-rank(a)).slice(0,5);

  // Avoid list
  const avoid = [];
  if(ph < 5.5) avoid.push('Pearl millet','Cotton (yellowing risk)');
  if(ph > 8.2) avoid.push('Rice (alkalinity sensitive)','Potato');
  if(ec > 2) avoid.push('Sensitive vegetables (EC high)');
  if(texture === 'Clayey' && moisture > 30) avoid.push('Groundnut (waterlogging)');
  if(drainage==='Poor') avoid.push('Root crops (rot risk)');

  // Fertilizer plan
  const ferts = [];
  const nNeed = n < thresholds.N.low ? 'High' : n < thresholds.N.high ? 'Moderate' : 'Low';
  const pNeed = p < thresholds.P.low ? 'High' : p < thresholds.P.high ? 'Moderate' : 'Low';
  const kNeed = k < thresholds.K.low ? 'High' : k < thresholds.K.high ? 'Moderate' : 'Low';
  if(nNeed!=='Low') ferts.push(`Nitrogen: ${nNeed} → Urea / Neem-coated urea in 2–3 splits; include 10–15% as organic N.`);
  if(pNeed!=='Low') ferts.push(`Phosphorus: ${pNeed} → DAP/SSP as basal; place near root zone to improve uptake.`);
  if(kNeed!=='Low') ferts.push(`Potassium: ${kNeed} → MOP in 2 splits (basal + flowering).`);
  if(om < thresholds.OM.low) ferts.push('Organic matter low → add 5–10 t/ha FYM/compost; consider green manuring (dhaincha/sunhemp).');
  if(ph < 5.5) ferts.push('Apply agricultural lime @ 0.5–1 t/ha (split) and re-test after 6–8 weeks.');
  if(ph > 8.0) ferts.push('Apply gypsum @ 1–2 t/ha and increase organic residues to improve structure.');
  if(zn !== null && zn < thresholds.micron.Zn) ferts.push('Zinc low → 25–50 kg/ha ZnSO₄·7H₂O once in 2–3 years.');
  if(fe !== null && fe < thresholds.micron.Fe) ferts.push('Iron deficiency likely → foliar Fe-EDTA 0.5% sprays (2–3 rounds).');
  if(b !== null && b < thresholds.micron.B) ferts.push('Boron low → 1–2 kg/ha borax; avoid over-application (toxicity risk).');

  // Irrigation & field advice
  const irr = [];
  if(texture==='Sandy') irr.push('Short, frequent irrigation (low water-holding). Prefer drip to reduce losses.');
  if(texture==='Loamy') irr.push('Irrigate every 5–7 days depending on evapotranspiration.');
  if(texture==='Clayey') irr.push('Longer interval but ensure drainage (field channels/raised beds).');
  if(moisture < 15) irr.push('Use mulches (straw/black plastic) to conserve moisture; schedule irrigation earlier in day.');
  if(drainage==='Poor') irr.push('Create surface drains; consider raised beds/ridges.');
  if(irrigation==='Rainfed') irr.push('Harvest rainwater (farm pond), and prioritize drought-tolerant varieties.');
  if(/waterlog/i.test(issues)) irr.push('Avoid flood irrigation; open sub-surface drains if feasible.');
  if(slope==='Steep') irr.push('Adopt contour bunding/terraces to reduce erosion.');

  // Precautions
  const precautions = [];
  if(ph < 6.0) precautions.push('Acidic pH: avoid overuse of ammoniacal fertilizers; prefer liming before sowing.');
  if(ph > 7.8) precautions.push('Alkaline pH: avoid excessive sodic water; incorporate gypsum and organic matter.');
  if(ec > 2) precautions.push('High salinity: plant salt-tolerant crops (barley, cotton); ensure leaching with good-quality water.');
  if(n < thresholds.N.low) precautions.push('Low N: split N applications and use nitrification inhibitors where possible.');
  if(p < thresholds.P.low) precautions.push('Low P: band placement; avoid mixing P with lime in the same operation.');
  if(k < thresholds.K.low) precautions.push('Low K: avoid heavy removal crops without K replenishment; add crop residues.');
  if(om < thresholds.OM.low) precautions.push('Very low organic matter: incorporate cover crops; reduce excessive tillage.');
  if(texture==='Sandy') precautions.push('Sandy soil: reduce fertilizer dose per split, increase frequency to minimize leaching.');
  if(texture==='Clayey') precautions.push('Clayey soil: do not work soil when wet; add compost to improve structure.');
  if(drainage==='Poor') precautions.push('Poor drainage: avoid water-sensitive crops; install field drains before monsoon.');
  if(zn !== null && zn < thresholds.micron.Zn) precautions.push('Zinc deficiency: do leaf analysis mid-season to verify correction.');
  if(fe !== null && fe < thresholds.micron.Fe) precautions.push('Iron deficiency: avoid over-liming; maintain pH near neutral.');
  if(b !== null && b < thresholds.micron.B) precautions.push('Boron is narrow-range: measure carefully; overdose causes toxicity.');

  // Notes
  const notes = [];
  notes.push(`EC ${ec} dS/m – ${ec<=1 ? 'non-saline' : ec<=2 ? 'slight' : 'salinity risk'}.`);
  notes.push(`Organic matter ${om}% – ${om>=thresholds.OM.ok ? 'good' : om>=thresholds.OM.low ? 'fair' : 'poor; improve with residues/compost'}.`);
  if(prevCrop) notes.push(`Previous crop: ${prevCrop}. Consider rotation to break pest/disease cycles.`);
  if(issues) notes.push(`Reported issues: ${issues}.`);
  notes.push(`Site: ${slope} slope, ${drainage.toLowerCase()} drainage; irrigation: ${irrigation}.`);

  const score = scoreSoil(input);
  return {score, crops: topCrops, avoid, ferts, irr, precautions, notes};
}

function updateScoreUI(score){
  const badge = $('#scoreBadge');
  badge.textContent = score;
  badge.classList.remove('good','ok','poor');
  badge.classList.add(scoreBadgeClass(score));
  $('#scoreExplain').textContent = score>=75
    ? 'Healthy soil—minor adjustments recommended.'
    : score>=50 ? 'Moderate—address listed issues to improve.'
    : 'Poor—prioritize amendments and drainage/irrigation fixes.';
  $('#scoreFill').style.width = score + '%';
}

document.addEventListener('DOMContentLoaded', ()=>{
  const form = $('#soilForm');
  if(!form) return;

  form.addEventListener('submit', e=>{
    e.preventDefault();
    const val = id => document.getElementById(id).value;
    const num = id => {
      const v = document.getElementById(id).value.trim();
      return v==='' ? null : parseFloat(v);
    };

    const data = {
      region: val('region'),
      location: val('location').trim(),
      ph: parseFloat(val('ph')),
      ec: parseFloat(val('ec')),
      n: parseFloat(val('n')),
      p: parseFloat(val('p')),
      k: parseFloat(val('k')),
      om: parseFloat(val('om')),
      texture: val('texture'),
      moisture: parseFloat(val('moisture')),
      zn: num('zn'),
      fe: num('fe'),
      b: num('b'),
      drainage: val('drainage'),
      slope: val('slope'),
      irrigation: val('irrigation'),
      prevCrop: val('prevCrop').trim(),
      issues: val('issues').trim()
    };

    const out = analyze(data);

    // render
    updateScoreUI(out.score);
    const li = s=>`<li>${s}</li>`, p=s=>`<p>${s}</p>`;

    $('#soilCrops').innerHTML = out.crops.length
      ? out.crops.map(c=>`<li>🌾 ${c}</li>`).join('')
      : '<li>No strong matches. Adjust pH/OM and retry.</li>';

    $('#soilAvoid').innerHTML = out.avoid.length
      ? out.avoid.map(li).join('')
      : '<li>None significant.</li>';

    $('#soilFerts').innerHTML = out.ferts.map(li).join('');
    $('#soilIrrigation').innerHTML = out.irr.map(li).join('');
    $('#soilPrecautions').innerHTML = out.precautions.length
      ? out.precautions.map(li).join('')
      : '<li>No special precautions beyond standard best practices.</li>';
    $('#soilNotes').innerHTML = out.notes.map(p).join('');

    $('#soilResult').classList.remove('hidden');
    window.scrollTo({top: $('#soilResult').offsetTop - 20, behavior:'smooth'});
  });

  $('#resetSoil')?.addEventListener('click', ()=>{
    form.reset(); $('#soilResult').classList.add('hidden');
    updateScoreUI(0);
  });

  $('#printSoil')?.addEventListener('click', ()=> window.print());
});
