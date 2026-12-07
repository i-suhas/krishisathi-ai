import { useEffect, useState } from 'react';
import type { CSSProperties, FormEvent } from 'react';
import { ArrowUpRight, CalendarDays, CircleAlert, Clock3, LoaderCircle, RefreshCw, TrendingUp } from 'lucide-react';
import { fetchMarketOptions, fetchMarketPrices } from './api';
import type { Language, MarketOptions, MarketPriceRow, MarketPricesResult } from './api';
import { sourceHref } from './EvidenceList';

const commodities = [
  { value: 'Tomato', en: 'Tomato', kn: 'ಟೊಮೇಟೊ' },
  { value: 'Onion', en: 'Onion', kn: 'ಈರುಳ್ಳಿ' },
  { value: 'Potato', en: 'Potato', kn: 'ಆಲೂಗಡ್ಡೆ' },
  { value: 'Ragi', en: 'Ragi', kn: 'ರಾಗಿ' },
  { value: 'Paddy Common', en: 'Paddy (common)', kn: 'ಭತ್ತ (ಸಾಮಾನ್ಯ)' },
  { value: 'Maize', en: 'Maize', kn: 'ಮೆಕ್ಕೆಜೋಳ' },
  { value: 'Arecanut(Betelnut/Supari)', en: 'Arecanut', kn: 'ಅಡಿಕೆ' },
  { value: 'Groundnut', en: 'Groundnut', kn: 'ಕಡಲೆಕಾಯಿ' },
] as const;

const districts = [
  { value: 'Bagalkot', en: 'Bagalkot', kn: 'ಬಾಗಲಕೋಟೆ' },
  { value: 'Belagavi', en: 'Belagavi', kn: 'ಬೆಳಗಾವಿ' },
  { value: 'Bellary', en: 'Ballari', kn: 'ಬಳ್ಳಾರಿ' },
  { value: 'Bengaluru', en: 'Bengaluru', kn: 'ಬೆಂಗಳೂರು' },
  { value: 'Bengaluru Rural', en: 'Bengaluru Rural', kn: 'ಬೆಂಗಳೂರು ಗ್ರಾಮಾಂತರ' },
  { value: 'Bengaluru South', en: 'Bengaluru South', kn: 'ಬೆಂಗಳೂರು ದಕ್ಷಿಣ' },
  { value: 'Bidar', en: 'Bidar', kn: 'ಬೀದರ್' },
  { value: 'Chamarajanagar', en: 'Chamarajanagar', kn: 'ಚಾಮರಾಜನಗರ' },
  { value: 'Chikkaballapur', en: 'Chikkaballapur', kn: 'ಚಿಕ್ಕಬಳ್ಳಾಪುರ' },
  { value: 'Chikkamagaluru', en: 'Chikkamagaluru', kn: 'ಚಿಕ್ಕಮಗಳೂರು' },
  { value: 'Chitradurga', en: 'Chitradurga', kn: 'ಚಿತ್ರದುರ್ಗ' },
  { value: 'Dakshina Kannada', en: 'Dakshina Kannada', kn: 'ದಕ್ಷಿಣ ಕನ್ನಡ' },
  { value: 'Davangere', en: 'Davanagere', kn: 'ದಾವಣಗೆರೆ' },
  { value: 'Dharwad', en: 'Dharwad', kn: 'ಧಾರವಾಡ' },
  { value: 'Gadag', en: 'Gadag', kn: 'ಗದಗ' },
  { value: 'Hassan', en: 'Hassan', kn: 'ಹಾಸನ' },
  { value: 'Haveri', en: 'Haveri', kn: 'ಹಾವೇರಿ' },
  { value: 'Kalaburagi', en: 'Kalaburagi', kn: 'ಕಲಬುರಗಿ' },
  { value: 'Kodagu', en: 'Kodagu', kn: 'ಕೊಡಗು' },
  { value: 'Kolar', en: 'Kolar', kn: 'ಕೋಲಾರ' },
  { value: 'Koppal', en: 'Koppal', kn: 'ಕೊಪ್ಪಳ' },
  { value: 'Mandya', en: 'Mandya', kn: 'ಮಂಡ್ಯ' },
  { value: 'Mysuru', en: 'Mysuru', kn: 'ಮೈಸೂರು' },
  { value: 'Raichur', en: 'Raichur', kn: 'ರಾಯಚೂರು' },
  { value: 'Ramanagar', en: 'Ramanagara', kn: 'ರಾಮನಗರ' },
  { value: 'Shivamogga', en: 'Shivamogga', kn: 'ಶಿವಮೊಗ್ಗ' },
  { value: 'Tumakuru', en: 'Tumakuru', kn: 'ತುಮಕೂರು' },
  { value: 'Udupi', en: 'Udupi', kn: 'ಉಡುಪಿ' },
  { value: 'Uttara Kannada', en: 'Uttara Kannada', kn: 'ಉತ್ತರ ಕನ್ನಡ' },
  { value: 'Vijayanagara', en: 'Vijayanagara', kn: 'ವಿಜಯನಗರ' },
  { value: 'Vijayapura', en: 'Vijayapura', kn: 'ವಿಜಯಪುರ' },
  { value: 'Yadgir', en: 'Yadgir', kn: 'ಯಾದಗಿರಿ' },
] as const;

const labels = {
  en: {
    title: 'Market prices', intro: 'Compare published mandi prices across Karnataka.',
    commodity: 'Commodity', district: 'District', allDistricts: 'All Karnataka', market: 'Market', allMarkets: 'All markets',
    update: 'Get latest prices', busy: 'Checking market reports…', report: 'Latest matching reports',
    checked: 'Feed checked', date: 'Report date', provider: 'Data source',
    ok: 'Reports available', stale: 'Older reports', empty: 'No matching reports', unavailable: 'Price feed unavailable',
    staleNote: 'The feed returned older reports. Use the report date to check how recent each price is.',
    emptyNote: 'The provider returned no prices for this selection. Try another district or commodity.',
    unavailableNote: 'Current prices could not be retrieved. Try again or visit the data source.',
    offlineNote: 'Could not reach the price service. Try again.',
    marketDistrict: 'Market / District', cropVariety: 'Commodity / Variety', unit: 'Unit',
    min: 'Min', modal: 'Modal', max: 'Max', weighted: 'Weighted modal', prices: 'Published market prices',
    noBounds: 'This report publishes modal prices only.',
  },
  kn: {
    title: 'ಮಾರುಕಟ್ಟೆ ಬೆಲೆಗಳು', intro: 'ಕರ್ನಾಟಕದ ಮಂಡಿಗಳ ಪ್ರಕಟಿತ ಬೆಲೆಗಳನ್ನು ಹೋಲಿಸಿ.',
    commodity: 'ಕೃಷಿ ಉತ್ಪನ್ನ', district: 'ಜಿಲ್ಲೆ', allDistricts: 'ಕರ್ನಾಟಕದ ಎಲ್ಲ ಜಿಲ್ಲೆಗಳು', market: 'ಮಾರುಕಟ್ಟೆ', allMarkets: 'ಎಲ್ಲ ಮಾರುಕಟ್ಟೆಗಳು',
    update: 'ಇತ್ತೀಚಿನ ಬೆಲೆಗಳನ್ನು ಪಡೆಯಿರಿ', busy: 'ಮಾರುಕಟ್ಟೆ ವರದಿಗಳನ್ನು ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ…', report: 'ಇತ್ತೀಚಿನ ಹೊಂದುವ ವರದಿಗಳು',
    checked: 'ಮಾಹಿತಿ ಪರಿಶೀಲಿಸಿದ ಸಮಯ', date: 'ವರದಿ ದಿನಾಂಕ', provider: 'ಮಾಹಿತಿಯ ಮೂಲ',
    ok: 'ವರದಿಗಳು ಲಭ್ಯವಿವೆ', stale: 'ಹಳೆಯ ವರದಿಗಳು', empty: 'ಹೊಂದುವ ವರದಿಗಳು ಲಭ್ಯವಿಲ್ಲ', unavailable: 'ಬೆಲೆ ಮಾಹಿತಿ ಲಭ್ಯವಿಲ್ಲ',
    staleNote: 'ಹಳೆಯ ವರದಿಗಳು ಮಾತ್ರ ಸಿಕ್ಕಿವೆ. ಬೆಲೆ ಎಷ್ಟು ಇತ್ತೀಚಿನದು ಎಂದು ತಿಳಿಯಲು ವರದಿ ದಿನಾಂಕವನ್ನು ನೋಡಿ.',
    emptyNote: 'ಆಯ್ದ ಉತ್ಪನ್ನ ಮತ್ತು ಜಿಲ್ಲೆಗೆ ಬೆಲೆಗಳು ಸಿಗಲಿಲ್ಲ. ಬೇರೆ ಜಿಲ್ಲೆ ಅಥವಾ ಉತ್ಪನ್ನವನ್ನು ಪ್ರಯತ್ನಿಸಿ.',
    unavailableNote: 'ಪ್ರಸ್ತುತ ಬೆಲೆಗಳನ್ನು ಪಡೆಯಲಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ ಅಥವಾ ಮಾಹಿತಿಯ ಮೂಲವನ್ನು ನೋಡಿ.',
    offlineNote: 'ಬೆಲೆ ಸೇವೆಗೆ ಸಂಪರ್ಕಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    marketDistrict: 'ಮಾರುಕಟ್ಟೆ / ಜಿಲ್ಲೆ', cropVariety: 'ಕೃಷಿ ಉತ್ಪನ್ನ / ತಳಿ', unit: 'ಘಟಕ',
    min: 'ಕನಿಷ್ಠ', modal: 'ಸಾಮಾನ್ಯ', max: 'ಗರಿಷ್ಠ', weighted: 'ತೂಕಿತ ಸಾಮಾನ್ಯ ಬೆಲೆ', prices: 'ಪ್ರಕಟಿತ ಮಾರುಕಟ್ಟೆ ಬೆಲೆಗಳು',
    noBounds: 'ಈ ವರದಿಯಲ್ಲಿ ಸಾಮಾನ್ಯ ಬೆಲೆಗಳು ಮಾತ್ರ ಪ್ರಕಟವಾಗುತ್ತವೆ.',
  },
};

type MarketState = { phase: 'loading' | 'error' } | { phase: 'resolved'; data: MarketPricesResult };
const initialQuery = { commodity: 'Tomato', district: '' };

function marketKey(row: MarketPriceRow) {
  return `${row.district} / ${row.market}`;
}

function nameFor(options: ReadonlyArray<{ value: string; en: string; kn: string }>, value: string, language: Language) {
  const normalized = value.trim().toLowerCase();
  return options.find((option) => option.value.toLowerCase() === normalized)?.[language] ?? value;
}

function currencyPrice(value: number | null, currency: string, language: Language) {
  if (value === null || !Number.isFinite(value)) return '—';
  const number = new Intl.NumberFormat(language === 'kn' ? 'kn-IN' : 'en-IN', { maximumFractionDigits: 2 }).format(value);
  return currency === 'INR' ? `₹${number}` : `${currency} ${number}`;
}

function displayedDate(value: string, language: Language, checkTime = false) {
  const date = new Date(checkTime ? value : `${value}T00:00:00Z`);
  if (Number.isNaN(date.valueOf())) return value || '—';
  const formatter = new Intl.DateTimeFormat(language === 'kn' ? 'kn-IN' : 'en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
    ...(checkTime ? { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' } : { timeZone: 'UTC' }),
  });
  return `${formatter.format(date)}${checkTime ? ' IST' : ''}`;
}

function sourceUnit(unit: string, language: Language) {
  if (language === 'kn' && /^(?:₹|rs\.?|inr)?\s*\/?\s*quintal$/i.test(unit.trim())) return 'ಕ್ವಿಂಟಲ್‌ಗೆ';
  if (/^(?:₹|rs\.?|inr)?\s*\/?\s*quintal$/i.test(unit.trim())) return 'per quintal';
  return unit;
}

function PriceTable({ rows, language }: { rows: MarketPriceRow[]; language: Language }) {
  const strings = labels[language];
  const showMin = rows.some((row) => row.min_price !== null);
  const showMax = rows.some((row) => row.max_price !== null);
  const hasVarieties = rows.some((row) => row.variety);
  const allWeighted = rows.every((row) => row.price_type === 'weighted_modal');
  const columns = [
    ...(showMin ? [{ key: 'min_price', label: strings.min, className: 'price-min' } as const] : []),
    { key: 'modal_price', label: allWeighted ? strings.weighted : strings.modal, className: 'price-modal' } as const,
    ...(showMax ? [{ key: 'max_price', label: strings.max, className: 'price-max' } as const] : []),
  ];
  return <>
  <table className="prices-table" role="table" style={{ '--price-columns': columns.length } as CSSProperties}>
    <caption className="sr-only">{strings.prices}</caption>
    <thead role="rowgroup"><tr role="row">
      <th scope="col" role="columnheader">{strings.marketDistrict}</th>
      <th scope="col" role="columnheader">{hasVarieties ? strings.cropVariety : strings.commodity}</th>
      <th scope="col" role="columnheader">{strings.date}</th>
      {columns.map((column) => <th scope="col" role="columnheader" className="price-number" key={column.key}>{column.label}</th>)}
      <th scope="col" role="columnheader">{strings.unit}</th>
    </tr></thead>
    <tbody role="rowgroup">{rows.map((row, index) => <tr role="row" key={`${marketKey(row)}-${row.commodity}-${row.variety}-${row.reported_date}-${index}`}>
      <td role="cell" className="price-location"><strong>{row.market}</strong><span>{nameFor(districts, row.district, language)}</span></td>
      <td role="cell" className="price-commodity"><strong>{nameFor(commodities, row.commodity, language)}</strong>{row.variety && <span>{row.variety}</span>}</td>
      <td role="cell" className="price-date"><span className="price-mobile-label" aria-hidden="true">{strings.date}</span><time dateTime={row.reported_date}>{displayedDate(row.reported_date, language)}</time>{row.is_stale && <small>{strings.stale}</small>}</td>
      {columns.map(({ key, label, className }) => <td role="cell" className={`price-number ${className}`} key={key}><span className="price-mobile-label" aria-hidden="true">{label}</span><strong>{currencyPrice(row[key], row.currency, language)}</strong>{key === 'modal_price' && row.price_type === 'weighted_modal' && !allWeighted && <small>{strings.weighted}</small>}</td>)}
      <td role="cell" className="price-unit">{sourceUnit(row.unit, language)}</td>
    </tr>)}</tbody>
  </table>
  {!showMin && !showMax && <p className="market-table-note">{strings.noBounds}</p>}
  </>;
}

export default function MarketPrices({ language, active }: { language: Language; active: boolean }) {
  const [filters, setFilters] = useState(initialQuery);
  const [query, setQuery] = useState(initialQuery);
  const [market, setMarket] = useState('');
  const [options, setOptions] = useState<MarketOptions>();
  const [state, setState] = useState<MarketState>({ phase: 'loading' });
  const strings = labels[language];
  const data = state.phase === 'resolved' ? state.data : undefined;
  const provider = data?.provider;
  const providerUrl = provider && sourceHref(provider.url);
  const returned = data?.status === 'ok' || data?.status === 'stale' ? data.rows : [];
  const markets = Array.from(new Map(returned.map((row) => [marketKey(row), row])).values());
  const prices = market ? returned.filter((row) => marketKey(row) === market) : returned;
  const noMatches = data?.status === 'empty' || (data?.status === 'ok' && !returned.length);
  const status = noMatches ? 'empty' : data?.status;
  const commodityOptions = Array.from(new Set([
    ...(options?.commodities.length ? options.commodities : commodities.map((option) => option.value)),
    filters.commodity,
  ]));
  const districtOptions = Array.from(new Set([
    ...(options?.districts.length ? options.districts : districts.map((option) => option.value)),
    filters.district,
  ])).filter(Boolean);

  useEffect(() => {
    if (!active || options) return;
    const request = new AbortController();
    fetchMarketOptions(request.signal)
      .then((data) => { if (!request.signal.aborted) setOptions(data); })
      .catch(() => { /* The default options work without the provider directory. */ });
    return () => request.abort();
  }, [active, options]);

  useEffect(() => {
    if (!active) return;
    const request = new AbortController();
    setState({ phase: 'loading' });
    setMarket('');
    fetchMarketPrices(query.commodity, query.district, request.signal)
      .then((data) => { if (!request.signal.aborted) setState({ phase: 'resolved', data }); })
      .catch(() => { if (!request.signal.aborted) setState({ phase: 'error' }); });
    return () => request.abort();
  }, [active, query]);

  function update(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setQuery({ ...filters });
  }

  return <section className="utility-page" aria-labelledby="market-title">
    <div className="utility-heading"><span className="assistant-icon"><TrendingUp size={23} /></span><div><h1 id="market-title">{strings.title}</h1><p>{strings.intro}</p></div></div>
    <form className="market-filters" onSubmit={update}>
      <div className="market-filter">
        <label htmlFor="market-commodity">{strings.commodity}</label>
        <select id="market-commodity" value={filters.commodity} onChange={(event) => setFilters({ ...filters, commodity: event.target.value })}>
          {commodityOptions.map((option) => <option value={option} key={option}>{nameFor(commodities, option, language)}</option>)}
        </select>
      </div>
      <div className="market-filter">
        <label htmlFor="market-district">{strings.district}</label>
        <select id="market-district" value={filters.district} onChange={(event) => setFilters({ ...filters, district: event.target.value })}>
          <option value="">{strings.allDistricts}</option>
          {districtOptions.map((option) => <option value={option} key={option}>{nameFor(districts, option, language)}</option>)}
        </select>
      </div>
      <button type="submit" disabled={state.phase === 'loading'}><RefreshCw size={16} className={state.phase === 'loading' ? 'spinner' : ''} />{strings.update}</button>
    </form>
    <section className="market-result" aria-label={strings.report} aria-busy={state.phase === 'loading'}>
      {state.phase === 'loading' && <div className="market-message" role="status"><LoaderCircle size={18} className="spinner" /><p>{strings.busy}</p></div>}
      {state.phase === 'error' && <div className="market-message" role="status"><CircleAlert size={18} /><div><strong>{strings.unavailable}</strong><p>{strings.offlineNote}</p></div></div>}
      {status && data && <>
        <div className="market-report-header">
          <div>
            <p className={`market-status market-status-${status}`}><span className="market-status-dot" />{strings[status]}</p>
            <h2>{nameFor(commodities, query.commodity, language)} <span>· {query.district ? nameFor(districts, query.district, language) : strings.allDistricts}</span></h2>
          </div>
          <div className="market-provenance">
            {provider && <p><span>{strings.provider}</span>{providerUrl ? <a href={providerUrl} target="_blank" rel="noreferrer">{provider.name} <ArrowUpRight size={13} aria-hidden="true" /></a> : <strong>{provider.name}</strong>}</p>}
            {data.checked_at && <p><Clock3 size={13} aria-hidden="true" /><span>{strings.checked}</span><time dateTime={data.checked_at}>{displayedDate(data.checked_at, language, true)}</time></p>}
          </div>
        </div>
        {status === 'stale' && <div className="market-note" role="status"><CalendarDays size={17} /><p>{strings.staleNote}</p></div>}
        {status === 'empty' && <div className="market-message" role="status"><CircleAlert size={18} /><p>{strings.emptyNote}</p></div>}
        {status === 'unavailable' && <div className="market-message" role="status"><CircleAlert size={18} /><p>{strings.unavailableNote}</p></div>}
        {prices.length > 0 && <>
          {markets.length > 1 && <div className="market-table-controls"><label htmlFor="market-venue">{strings.market}</label>
            <select id="market-venue" value={market} onChange={(event) => setMarket(event.target.value)}>
              <option value="">{strings.allMarkets}</option>
              {markets.map((row) => <option value={marketKey(row)} key={marketKey(row)}>{row.market} · {nameFor(districts, row.district, language)}</option>)}
            </select>
          </div>}
          <PriceTable rows={prices} language={language} />
        </>}
      </>}
    </section>
  </section>;
}
