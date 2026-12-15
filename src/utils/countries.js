/** Country options for site forms (CMS `optionsPreset: 'countries'`, ONE forum page). */
// Every country, named in the page language; the forum's three focus countries first.
const COUNTRY_CODES = 'AF AX AL DZ AS AD AO AI AG AR AM AW AU AT AZ BS BH BD BB BY BE BZ BJ BM BT BO BA BW BR IO VG BN BG BF BI KH CM CA CV KY CF TD CL CN CO KM CG CD CK CR CI HR CU CW CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FK FO FJ FI FR GF PF GA GM GE DE GH GI GR GL GD GP GU GT GG GN GW GY HT HN HK HU IS IN ID IR IQ IE IM IL IT JM JP JE JO KZ KE KI XK KW KG LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MH MQ MR MU YT MX FM MD MC MN ME MS MA MZ MM NA NR NP NL NC NZ NI NE NG NU KP MK NO OM PK PW PS PA PG PY PE PH PL PT PR QA RE RO RU RW WS SM ST SA SN RS SC SL SG SX SK SI SB SO ZA KR SS ES LK SD SR SE CH SY TW TJ TZ TH TL TG TO TT TN TR TM TC TV UG UA AE GB US UY UZ VU VA VE VN YE ZM ZW'.split(' ');
const PRIORITY_COUNTRIES = ['TN', 'LY', 'DZ'];

export function buildCountryOptions(locale) {
  let names = null;
  try { names = new Intl.DisplayNames([locale], { type: 'region' }); } catch { names = null; }
  const label = (code) => (names && names.of(code)) || code;
  const rest = COUNTRY_CODES
    .filter((code) => !PRIORITY_COUNTRIES.includes(code))
    .map((code) => ({ value: code, label: label(code) }))
    .sort((a, b) => a.label.localeCompare(b.label, locale));
  return [...PRIORITY_COUNTRIES.map((code) => ({ value: code, label: label(code) })), ...rest];
}
