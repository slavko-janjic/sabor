// Text clean-up for titles and proposers. The source publishes everything in lower case.

// People, places and abbreviations that appear in titles, in the inflected forms used there.
const NAMES = `alenu andreju anka antea antolić ana ane baniček barbare barbira baštine:0 beljaka benčić bilavera blažanović
  borisa bosančića bulja dabre dalija dalije damira danijele darija darka davida:0 davidu denisa erlića filipović furija golubića goran gorana grbina
  hrebaka horvat ikić ivan ivana ivane ivanovića ive ivice josipa jovanovića kekin kiepach knežević kordića kreše kristine kričke lackovića ledenka
  lorisa lukanovića majanović marija marijana marije marina marka martina mateja matića mikuš miletića milosa mire mladen mostarca mrak-taritaš mujkić
  nataše nataši nazor orešković ostojića pajalić pavličeka penave peršurića petra peđe piletića piližote plenkoviću predraga radina ranka raspudić
  ribarić ružiću sandre selak selanec stipana sučević tomislava tomislavu tramišak troskota turudića viktorije vladimir vlajčiću vrhovski vuković
  vuletića zurovca zvonimira ćoriću šašlina šime šimića štromara željka željko žigman zelića zlatka
  arabije australije balkan bosne bosni bugarske cetinu corve crne:0 čilea europska:0 gospiću hercegovine hercegovini islanda kirgiske kosova krško lihtenštajna
  makedonije mađarske norveške:0 splitu srbije slovačke:0 slovenije uzbekistana zagreba hrvata hrvate hrvatima
  allianz croatia erste raiffeisen medikol`
  .split(/\s+/).filter(w => w && !w.endsWith(':0'));
const ABBR = { eu: 'EU', ez: 'EZ', eez: 'EEZ', egp: 'EGP', euda: 'EUDA', hanfe: 'HANFE', hep: 'HEP', hine: 'HINE', 'hrt-a': 'HRT-a', 'hrt-u': 'HRT-u',
  'nato-a': 'NATO-a', oess: 'OESS', otc: 'OTC', rao: 'RAO', ing: 'ING', sc: 'sc', 'sdp-a': 'SDP-a', 'seecp-a': 'SEECP-a', ii: 'II', iii: 'III', iv: 'IV',
  'pbz': 'PBZ', gogreen: 'GoGreen' };
const WORDS = new Map([
  ...NAMES.map(w => [w, w.replace(/(^|-)(\p{L})/gu, (_, d, c) => d + c.toUpperCase())]),
  ...Object.entries(ABBR),
]);

// Names of institutions, states and laws whose capital depends on the words around it.
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const start = (words, next = '') => [new RegExp(`(?<![\\p{L}\\d])(${words})(?![\\p{L}])${next}`, 'gu'), m => cap(m)];
const PHRASES = [
  [/(?<!\p{L})(republi(?:ka|ke|ku|kom|ci)) (hrvatsk|slovenij|bugarsk|srbij|sjevern|uzbekistan|kosov|austrij|cip|čile|san)/gu, (_, r, n) => `${cap(r)} ${cap(n)}`],
  [/(?<!\p{L})slovačke republike/gu, 'Slovačke Republike'],
  [/(?<!\p{L})crn(a|e|oj|u|om) gor/gu, 'Crn$1 Gor'],
  [/kirgiske republike/giu, 'Kirgiske Republike'], [/kraljevin(\p{L}+) norvešk/gu, 'Kraljevin$1 Norvešk'], [/saudijske arabije/giu, 'Saudijske Arabije'],
  [/novog zelanda/gu, 'Novog Zelanda'], [/novim zelandom/gu, 'Novim Zelandom'], [/švicarske konfederacije/gu, 'Švicarske Konfederacije'],
  [/kneževine lihtenštajna/giu, 'Kneževine Lihtenštajna'],
  [/sjedinjenih američkih država/gu, 'Sjedinjenih Američkih Država'], [/ujedinjenih naroda/gu, 'Ujedinjenih naroda'],
  start('vlad(?:a|e|i|u|om)', '(?= (?:Republi|Crne|Slovačke|Sjedinjenih|Savezne|Mađarske|mađarske|je|dostavlja|podnosi))'),
  [/vlade (?=Mađarske)/gu, 'Vlade '],
  start('hrvatsk(?:i|a|e|oga|og|ome|om|oj|u)', '(?= (?:sabor|narodn|radiotelevizij|bank|agencij|akademij|regulatorn|zavod|memorijaln|energetsk|poštansk|investicijsk\\p{L}* bank))'),
  start('europsk(?:a|e|i|u|oj|og|oga|om)', '(?= (?:unij|parlament|vijeć|komisij|prostor|bank|sud))'),
  start('vijeć(?:a|e|u) (?:europe)'), [/Vijeć(a|e|u) europe/gu, 'Vijeć$1 Europe'], [/jugoistočnoj (aziji|europi)/gu, (_, w) => `jugoistočnoj ${cap(w)}`],
  start('sredozemlj(?:a|e|u)'), start('jadransk(?:a|e|u|om)', '(?= (?:mor|subregij))'),
  [/zapadni balkan/giu, 'Zapadni Balkan'], [/kosovu|kosovo/gu, m => cap(m)],
  start('domovinsk(?:i|og|oga|om|ome)', '(?= (?:rat|pokret))'),
  start('ustavn(?:i|og|oga|om)', '(?= sud)'), start('vrhovn(?:i|og|oga|om)', '(?= sud)'), start('visok(?:i|og|oga|om)', '(?= (?:kaznen|upravn|trgovačk|prekršajn)\\p{L}* sud)'),
  start('državn(?:i|og|oga|om)', '(?= (?:ured|inspektorat|sudben|izborn|zavod|arhiv))'), start('državnoodvjetničk(?:o|og|oga|om)', '(?= vijeć)'),
  start('mandatno-imunitetn(?:o|og|oga|om)', '(?= povjerenstv)'),
  start('odbor(?:a|u|om)?', '(?= za (?!podjel))'), start('povjerenstv(?:o|a|u|om)', '(?= za (?:fiskaln|odlučivanj|sukob))'),
  start('vijeć(?:e|a|u)', '(?= za (?:medij|vodn|zaštit|građansk|regulacij))'), start('agencij(?:a|e|i|u)', '(?= za )'),
  start('financijsk(?:a|e|oj|u)', '(?= agencij)'), start('središnj(?:i|eg|em)', '(?= (?:registar|državn))'),
  start('ministarstv(?:o|a|u)', '(?= \\p{L}+(?:h|a|ja|stva|va)(?!\\p{L}))'), start('klub(?:a|u)?', '(?= zastupni)'),
  start('programsk(?:o|og|oga|om)', '(?= vijeć\\p{L}* Hrvatsk)'), start('nacionaln(?:o|og|oga|om)', '(?= vijeć\\p{L}* za )'),
  [/socijaldemokratske partije hrvatske/giu, 'Socijaldemokratske partije Hrvatske'], [/možemo!/gu, 'Možemo!'],
  [/za ustav, poslovnik/gu, 'za Ustav, Poslovnik'], start('poslovnik(?:a|u)?', '(?= Hrvatsk)'), start('ustav(?:a|u)?', '(?= Republi)'),
  [/grada zagreba/giu, 'Grada Zagreba'], start('(?:krapinsko-zagorsk|zagrebačk|sisačko-moslavačk|karlovačk)(?:a|e|oj|u)', '(?= županij)'),
  [/zagorske gore/giu, 'Zagorske gore'], [/nuklearne elektrane krško/giu, 'Nuklearne elektrane Krško'], [/organizacij(\p{L}+) za (hranu|europsku)/gu, 'Organizacij$1 za $2'],
  [/opće komisije za ribarstvo/gu, 'Opće komisije za ribarstvo'], [/(?<!\p{L})p\.\s*z\.\s*(e\.?)?\s*(br\.)/giu, (_, e, b) => `P.Z.${e ? 'E.' : ''} ${b}`],
  [/mr\. sc\. /giu, 'mr. sc. '], [/uredb(\p{L}+) \(eu\)/gu, 'Uredb$1 (EU)'], [/direktiv(\p{L}+) (?=\(?\d|\(EU\))/gu, 'Direktiv$1 '],
  // Surnames that are also ordinary words or were missing, matched with the first name.
  [/(?<!\p{L})(Antolić) vupor/gu, '$1 Vupor'], [/(Zlatk\p{L}+) komadin/gu, '$1 Komadin'], [/(Denis\p{L}*) kralj/gu, '$1 Kralj'],
  [/(Tomislav\p{L}*) zadr/gu, '$1 Zadr'], [/(Ivic\p{L}+) puljk/gu, '$1 Puljk'], [/(Marij\p{L}+) blažin/gu, '$1 Blažin'], [/Antea milosa/gu, 'Antea Milosa'],
  // Institutions and companies.
  [/(?<!\p{L})az obveznih/gu, 'AZ obveznih'], [/Allianz zb/gu, 'Allianz ZB'], [/HEP go ?green/giu, 'HEP GoGreen'], [/kiepach go green/giu, 'Kiepach Go Green'],
  [/europsk(\p{L}+) investicijsk(\p{L}+) bank/giu, 'Europsk$1 investicijsk$2 bank'], [/hrvatske šume d\.o\.o\./giu, 'Hrvatske šume d.o.o.'],
  [/financijsk(\p{L}+) Agencij/giu, 'Financijsk$1 agencij'], [/nacionaln(\p{L}+) zaklad/gu, 'Nacionaln$1 zaklad'],
  [/državn(e|a|u|oj) komisij/gu, 'Državn$1 komisij'], [/poliklinik(\p{L}+) Medikol/giu, 'Poliklinik$1 Medikol'],
  [/hrvatsk(\p{L}+) zavod(\p{L}*) za/giu, 'Hrvatsk$1 zavod$2 za'], [/interparlamentarnoj uniji/gu, 'Interparlamentarnoj uniji'],
  [/izaslanstva Hrvatskoga sabora u parlamentarnoj/gu, 'izaslanstva Hrvatskoga sabora u Parlamentarnoj'], [/pet\/ct/giu, 'PET/CT'],
  [/(Hrvatsk\p{L}+(?: (?:regulatorn|energetsk)\p{L}+){0,2}) Agencij/gu, '$1 agencij'],
  [/Europskog parlamenta i vijeća/gu, 'Europskog parlamenta i Vijeća'], [/vlade (Republike Kosova|Kraljevine|Saudijske)/giu, 'Vlade $1'], [/kraljevin(\p{L}+) Saudijsk/giu, 'Kraljevin$1 Saudijsk'],
  [/upravn(\p{L}+) vijeć(\p{L}+) (?=HANFE|HINE|Hrvatsk)/gu, 'Upravn$1 vijeć$2 '], [/(?<!\p{L})i\. (?=tromjese|i III\.)/gu, 'I. '],
  [/(?<!\p{L})republik(\p{L}+) (?=Kosov|Čile|Srbij|Bugarsk|Slovenij|Uzbekistan)/gu, 'Republik$1 '], [/(tržištu|izvozu iz) unije/gu, '$1 Unije'], [/(?<!\p{L})vlade (?=Republike|Crne)/gu, 'Vlade '],
  [/hrvatskoj banci za/gu, 'Hrvatskoj banci za'], [/europskog sveučilišnog instituta/gu, 'Europskog sveučilišnog instituta'], [/vijeća za suradnju u zaljevu/gu, 'Vijeća za suradnju u Zaljevu'],
  [/organizacije za gospodarsku/gu, 'Organizacije za gospodarsku'], [/fonda hrvatskih branitelja/gu, 'Fonda hrvatskih branitelja'],
  [/nadzornog odbora (?=HRT|Hrvatske)/gu, 'Nadzornog odbora '], [/([„"])(nacionaln|godin|dan|tjed)/gu, (_, q, w) => q + cap(w)],
  // Typing errors in the source.
  [/člana obora za/gu, 'člana Odbora za'], [/potpredsjedice/gu, 'potpredsjednice'], [/^izboru člana/giu, 'Izbor člana'],
  [/(\d+) Zastupnik/gu, '$1 zastupnik'], [/mandatno–imunitetn/giu, 'Mandatno-imunitetn'],
  [/(\/)(EU|eu|ez|EZ|eez|EEZ)(?!\p{L})/gu, (_, s, w) => s + w.toUpperCase()],
];

export function properCase(s) {
  let t = String(s ?? '').replace(/\s+/g, ' ').trim();
  t = t.replace(/\p{L}+(?:-\p{L}+)*/gu, w => WORDS.get(w) ?? w);
  for (const [re, to] of PHRASES) t = t.replace(re, to);
  return t.replace(/^([^\p{L}\d]*)(\p{L})/u, (_, a, c) => a + c.toUpperCase());
}

export function cleanTitle(s) {
  return s.replace(/\s+/g, ' ').replace(/zahjtevu/g, 'zahtjevu').trim();
}

// Fill in proposers the fetch step misses ("predlagatelji:", "predlagateljica :", "podnositelj:",
// and committee decisions/reports named in the title itself). Mutates the vote.
export function normalizeProposer(v) {
  if (v.proposer_name) return;
  const m = v.title.match(/\s*[-–]\s*(predlagatelj|podnositelj)(?:ic[ae]|i)?\s*:\s*(.+)$/i);
  if (m) {
    const name = m[2].trim();
    v.title = v.title.slice(0, m.index).trim();
    v.proposer_name = name;
    v.is_report = m[1].toLowerCase() === 'podnositelj';   // a submitted report, not a proposal
    v.proposer_type = /^vlada/i.test(name) ? 'vlada' : /klub/i.test(name) ? 'klub'
      : /^odbor/i.test(name) ? 'radno_tijelo' : /zastupni/i.test(name) ? 'zastupnici' : 'ostalo';
  } else if (/^(prijedlog odluke odbora za izbor, imenovanja i upravne poslove|izboru člana i prestanku mandata)/i.test(v.title)) {
    v.proposer_name = 'odbor za izbor, imenovanja i upravne poslove'; v.proposer_type = 'radno_tijelo';
  } else if (/^izvješć\S+ mandatno[-–]imunitetnog povjerenstva/i.test(v.title)) {
    v.proposer_name = 'mandatno-imunitetno povjerenstvo'; v.proposer_type = 'radno_tijelo';
  }
}
