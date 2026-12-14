"""Fetch NEPSE prices and write prices.json for the ARTHAVAULT app.
Output: {"last_updated": ISO UTC, "is_open": bool, "source": "nepse", "data": [{symbol,name,ltp,change,percent_change,previous_close}]}
If nothing usable comes back the script exits with an error and leaves the old file untouched."""
import json, sys, datetime

def num(v):
    try:
        f = float(str(v).replace(',', ''))
        return f if f == f else None
    except Exception:
        return None

def pick(d, *keys):
    for k in keys:
        if isinstance(d, dict) and d.get(k) not in (None, ''):
            return d[k]
    return None

def npt_to_utc(s):
    try:
        dt = datetime.datetime.fromisoformat(str(s)[:19])
        return dt - datetime.timedelta(hours=5, minutes=45)
    except Exception:
        return None

from nepse import Nepse
n = Nepse()
try:
    n.setTLSVerification(False)
except Exception:
    pass

rows, errs = [], []
for name in ('getPriceVolume', 'getLiveMarket'):
    fn = getattr(n, name, None)
    if not fn:
        errs.append(name + ': missing'); continue
    try:
        r = fn()
        if isinstance(r, dict):
            r = r.get('content') or r.get('data') or []
        if r:
            rows = r
            print('using', name, 'rows', len(rows), 'keys', sorted(rows[0].keys()) if isinstance(rows[0], dict) else type(rows[0]))
            break
        errs.append(name + ': empty')
    except Exception as e:
        errs.append(name + ': ' + repr(e)[:200])

out, times = [], []
for x in rows:
    if not isinstance(x, dict):
        continue
    sym = str(pick(x, 'symbol', 'stockSymbol') or '').strip().upper()
    ltp = num(pick(x, 'lastTradedPrice', 'ltp', 'closePrice', 'close'))
    if not sym or not ltp or ltp <= 0:
        continue
    prev = num(pick(x, 'previousClose', 'previous_close'))
    pct = num(pick(x, 'percentageChange', 'percent_change', 'perChange'))
    chg = num(pick(x, 'pointChange', 'change'))
    if chg is None and prev:
        chg = round(ltp - prev, 2)
    if pct is None and prev:
        pct = round((ltp - prev) / prev * 100, 2)
    out.append({'symbol': sym, 'name': str(pick(x, 'securityName', 'name', 'companyName') or '')[:80],
                'ltp': ltp, 'change': chg, 'percent_change': pct, 'previous_close': prev})
    t = npt_to_utc(pick(x, 'lastUpdatedDateTime', 'lastUpdated', 'asOf'))
    if t:
        times.append(t)

if len(out) < 50:
    print('NOT ENOUGH DATA', len(out), errs)
    sys.exit(1)

is_open = None
try:
    v = n.isNepseOpen()
    if isinstance(v, dict):
        v = pick(v, 'isOpen', 'is_open')
    if isinstance(v, str):
        v = v.strip().upper() not in ('CLOSED', 'CLOSE', 'FALSE', '0')
    is_open = bool(v) if v is not None else None
except Exception as e:
    print('isNepseOpen failed', repr(e)[:150])

last = max(times) if times else datetime.datetime.utcnow()
doc = {'last_updated': last.strftime('%Y-%m-%dT%H:%M:%SZ'), 'is_open': is_open, 'source': 'nepse', 'data': out}
with open('prices.json', 'w', encoding='utf-8') as f:
    json.dump(doc, f, ensure_ascii=False, separators=(',', ':'))
print('wrote', len(out), 'prices, last_updated', doc['last_updated'], 'is_open', is_open)
          
