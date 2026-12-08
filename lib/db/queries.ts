import { z } from 'zod';
import { sql } from '@/lib/db/client';
import { getCoffees } from '@/lib/contentful/api/coffee';

const ZCoffeeEvent = z.object({
  timeISO: z.string(),
  type: z.string(),
  amount_ml: z.number().int().min(0).nullable().optional(),
});

const ZScatterPoint = z.object({
  date: z.string(),
  sleep_score: z.number().int().min(0).max(100),
  focus_minutes: z.number().int().min(0),
});

const ZScatter = z.array(ZScatterPoint);

// Weekly origins via Contentful IDs on brews
export async function qCoffeeOriginThisWeek() {
  const rows = await sql /*sql*/ `
    select coffee_cf_id, count(*)::int as count
    from coffee_log
    where date >= current_date - interval '6 days'
      and coffee_cf_id is not null
    group by coffee_cf_id
  `;

  interface CoffeeCountRow {
    coffee_cf_id: string;
    count: number;
  }

  const idCounts = new Map<string, number>(
    rows.map((r) => [
      String((r as CoffeeCountRow).coffee_cf_id),
      Number((r as CoffeeCountRow).count),
    ])
  );
  if (idCounts.size === 0) return [] as { name: string; value: number }[];

  const coffees = await getCoffees(Array.from(idCounts.keys()) as [string]);

  // aggregate by country ID (we can resolve to names later)
  const byCountry = new Map<string, number>();

  for (const [cid, n] of Array.from(idCounts.entries())) {
    const coffee = coffees.items.find((c) => c.sys?.id === cid);
    const countryName = coffee?.country?.name ?? 'Unknown';
    byCountry.set(countryName, (byCountry.get(countryName) ?? 0) + n);
  }

  const out = Array.from(byCountry.entries()).map(([name, value]) => ({
    name,
    value,
  }));
  out.sort((a, b) => b.value - a.value);
  return out;
}

// ---- Caffeine Kinetics ----

/** Brew events between [startISO, endISO) with amount_ml. */
export async function qCoffeeEventsForDayWithLookback(
  dayStartISO: string,
  dayEndISO: string,
  lookbackHours: number,
  filterDecaf = true
) {
  const startMs =
    Date.parse(dayStartISO) - Math.max(0, lookbackHours) * 3600_000;
  const lookbackStartISO = new Date(startMs).toISOString();

  const rows = await sql /*sql*/ `
    select time, type, amount_ml, coffee_cf_id::text as coffee_cf_id
    from coffee_log
    where time >= ${lookbackStartISO}::timestamptz
      and time <  ${dayEndISO}::timestamptz
    order by time asc
  `;

  interface CoffeeEventRow {
    time: Date;
    type: string;
    amount_ml: number | null;
    coffee_cf_id: string | null;
  }

  let events = rows.map((r) => {
    const row = r as CoffeeEventRow;
    return {
      timeISO: row.time.toISOString(), // raw UTC
      type: String(row.type),
      amount_ml: row.amount_ml === null ? null : Number(row.amount_ml),
      coffee_cf_id: row.coffee_cf_id ? String(row.coffee_cf_id) : null,
    };
  });

  if (filterDecaf) {
    // Resolve only linked bags (ignore "0" or empty → treated as caffeinated)
    const ids = Array.from(
      new Set(
        events
          .map((e) => e.coffee_cf_id)
          .filter((x): x is string => !!x && x !== '0')
      )
    );

    if (ids.length > 0) {
      // getCoffees(ids) → { items: [{ sys.id, decaffeinated?... }] }
      const { items = [] } = await getCoffees(ids as [string]);
      // Adjust this accessor if your Contentful model stores the flag under fields.decaffeinated
      const decafIds = new Set(
        items
          .filter(
            (c) =>
              c?.decaffeinated === true || c?.fields?.decaffeinated === true
          )
          .map((c) => c?.sys?.id)
          .filter((id): id is string => Boolean(id))
      );

      events = events.filter(
        (e) => !(e.coffee_cf_id && decafIds.has(e.coffee_cf_id))
      );
    }
  }

  // Strip the helper field before returning and validate
  const out = events.map(({ coffee_cf_id: _coffeeCfId, ...rest }) => rest);
  return z.array(ZCoffeeEvent).parse(out);
}

// ---- Focus & Flow ----

export async function qSleepVsFocusScatter(days = 30) {
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  start.setDate(start.getDate() - (days - 1));
  const startStr = start.toISOString().slice(0, 10);

  const rows = await sql /*sql*/ `
    select to_char(date,'YYYY-MM-DD') as date,
           coalesce(sleep_score,0)::int as sleep_score,
           coalesce(focus_minutes,0)::int as focus_minutes
    from days
    where date >= ${startStr}::date
    order by date asc
  `;
  interface ScatterRow {
    date: string;
    sleep_score: number;
    focus_minutes: number;
  }

  return ZScatter.parse(
    rows.map((r) => {
      const row = r as ScatterRow;
      return {
        date: row.date,
        sleep_score: Number(row.sleep_score),
        focus_minutes: Number(row.focus_minutes),
      };
    })
  );
}

export async function qCoffeeInRange(startISO: string, endISO: string) {
  const rows = await sql /*sql*/ `
    select date::date as date, time, type::text as type, coalesce(amount_ml,0)::int as amount_ml
    from coffee_log
    where time >= ${startISO}::timestamptz
      and time <  ${endISO}::timestamptz
    order by time asc
  `;
  interface CoffeeRangeRow {
    date: Date;
    time: Date;
    type: string;
    amount_ml: number;
  }

  return rows.map((r) => {
    const row = r as CoffeeRangeRow;
    return {
      date: row.date as unknown as string,
      time: row.time.toISOString(), // raw UTC
      type: row.type,
      amount_ml: Number(row.amount_ml) || 0,
    };
  });
}
